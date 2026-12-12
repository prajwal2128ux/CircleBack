const express = require('express');
const User = require('../models/User');
const Connection = require('../models/Connection');
const Notification = require('../models/Notification');
const { protect } = require('../middleware/auth');
const { createNotification } = require('../utils/notify');

const router = express.Router();

// GET /api/users/map - Global Alumni Map (real MongoDB coordinates + privacy control only)
router.get('/map', protect, async (req, res) => {
  try {
    const { country, city, institution, department, batchYear, q } = req.query;
    const users = await User.find({
      isActive: true,
      showOnMap: { $ne: false },
      latitude: { $ne: null },
      longitude: { $ne: null },
    })
      .select('-password')
      .sort({ updatedAt: -1 })
      .limit(300);

    const connections = await Connection.find({
      $or: [{ requester: req.user._id }, { recipient: req.user._id }],
    });
    const connMap = new Map();
    connections.forEach((c) => {
      const otherId =
        c.requester.toString() === req.user._id.toString()
          ? c.recipient.toString()
          : c.requester.toString();
      connMap.set(otherId, {
        connectionId: c._id,
        status: c.status,
        direction: c.requester.toString() === req.user._id.toString() ? 'outgoing' : 'incoming',
      });
    });

    const enriched = users
      .map((u) => {
        const obj = u.toObject();
        return {
          ...obj,
          resolvedCity: (obj.city || obj.location || '').trim(),
          resolvedCountry: (obj.country || '').trim(),
          isSelf: u._id.toString() === req.user._id.toString(),
          connection: connMap.get(u._id.toString()) || null,
        };
      })
      .filter((u) => typeof u.latitude === 'number' && typeof u.longitude === 'number');

    const countries = [...new Set(enriched.map((u) => u.resolvedCountry).filter(Boolean))].sort();
    const cities = [...new Set(enriched.map((u) => u.resolvedCity).filter(Boolean))].sort();
    const institutions = [...new Set(enriched.map((u) => u.institution).filter(Boolean))].sort();
    const departments = [...new Set(enriched.map((u) => u.department).filter(Boolean))].sort();
    const batchYears = [...new Set(enriched.map((u) => u.batchYear).filter(Boolean))].sort();

    const filtered = enriched.filter((u) => {
      if (country && u.resolvedCountry.toLowerCase() !== country.toLowerCase()) return false;
      if (city && !u.resolvedCity.toLowerCase().includes(city.toLowerCase())) return false;
      if (institution && !(u.institution || '').toLowerCase().includes(institution.toLowerCase())) return false;
      if (department && !(u.department || '').toLowerCase().includes(department.toLowerCase())) return false;
      if (batchYear && !(u.batchYear || '').toLowerCase().includes(batchYear.toLowerCase())) return false;
      if (q) {
        const ql = q.toLowerCase();
        const hay = `${u.name} ${u.resolvedCity} ${u.resolvedCountry} ${u.location} ${u.institution} ${u.department} ${u.company} ${u.jobTitle}`.toLowerCase();
        if (!hay.includes(ql)) return false;
      }
      return true;
    });

    res.json({
      alumni: filtered,
      filters: { countries, cities, institutions, departments, batchYears },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/users - Batch Finder search & filter
router.get('/', protect, async (req, res) => {
  try {
    const { q, institution, batchYear, department, location, company } = req.query;
    const filter = { _id: { $ne: req.user._id }, isActive: true };

    if (q) {
      const regex = new RegExp(q, 'i');
      filter.$or = [
        { name: regex },
        { institution: regex },
        { company: regex },
        { jobTitle: regex },
        { department: regex },
        { location: regex },
      ];
    }
    if (institution) filter.institution = new RegExp(institution, 'i');
    if (batchYear) filter.batchYear = new RegExp(batchYear, 'i');
    if (department) filter.department = new RegExp(department, 'i');
    if (location) filter.location = new RegExp(location, 'i');
    if (company) filter.company = new RegExp(company, 'i');

    const users = await User.find(filter)
      .select('-password')
      .sort({ createdAt: -1 })
      .limit(100);

    const connections = await Connection.find({
      $or: [{ requester: req.user._id }, { recipient: req.user._id }],
    });

    const connMap = new Map();
    connections.forEach((c) => {
      const otherId =
        c.requester.toString() === req.user._id.toString()
          ? c.recipient.toString()
          : c.requester.toString();
      connMap.set(otherId, {
        connectionId: c._id,
        status: c.status,
        direction:
          c.requester.toString() === req.user._id.toString() ? 'outgoing' : 'incoming',
      });
    });

    const result = users.map((u) => ({
      ...u.toObject(),
      connection: connMap.get(u._id.toString()) || null,
    }));

    res.json(result);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/users/:id - Single alumni profile
router.get('/:id', protect, async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });

    const conn = await Connection.findOne({
      $or: [
        { requester: req.user._id, recipient: user._id },
        { requester: user._id, recipient: req.user._id },
      ],
    });

    if (user._id.toString() !== req.user._id.toString()) {
      const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
      const recentView = await Notification.findOne({
        recipient: user._id,
        sender: req.user._id,
        type: 'profile_view',
        createdAt: { $gte: oneHourAgo },
      });
      if (!recentView) {
        await createNotification({
          recipient: user._id,
          sender: req.user._id,
          type: 'profile_view',
          title: 'Profile Viewed',
          message: `${req.user.name} viewed your alumni profile.`,
          link: `/profile/${req.user._id}`,
        });
      }
    }

    res.json({
      ...user.toObject(),
      connection: conn
        ? {
            connectionId: conn._id,
            status: conn.status,
            direction:
              conn.requester.toString() === req.user._id.toString() ? 'outgoing' : 'incoming',
          }
        : null,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
