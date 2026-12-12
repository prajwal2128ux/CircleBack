const express = require('express');
const Volunteer = require('../models/Volunteer');
const { protect } = require('../middleware/auth');
const { createNotification } = require('../utils/notify');

const router = express.Router();

// GET /api/volunteers
router.get('/', protect, async (req, res) => {
  try {
    const { cause, q } = req.query;
    const filter = {};
    if (cause && cause !== 'All') filter.cause = cause;
    if (q) {
      const regex = new RegExp(q, 'i');
      filter.$or = [{ title: regex }, { organization: regex }, { location: regex }];
    }

    const drives = await Volunteer.find(filter)
      .populate('organizer', 'name avatar headline')
      .populate('volunteers', 'name avatar institution batchYear')
      .sort({ date: 1 });

    res.json(drives);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/volunteers
router.post('/', protect, async (req, res) => {
  try {
    const { title, cause, organization, location, date, spotsNeeded, description } = req.body;
    if (!title || !location || !date || !description) {
      return res.status(400).json({ message: 'Title, location, date, and description are required' });
    }

    const drive = await Volunteer.create({
      organizer: req.user._id,
      title,
      cause: cause || 'Community',
      organization: organization || '',
      location,
      date,
      spotsNeeded: Number(spotsNeeded) || 20,
      description,
      volunteers: [req.user._id],
    });

    const populated = await Volunteer.findById(drive._id)
      .populate('organizer', 'name avatar headline')
      .populate('volunteers', 'name avatar institution batchYear');

    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/volunteers/:id/join
router.put('/:id/join', protect, async (req, res) => {
  try {
    const drive = await Volunteer.findById(req.params.id);
    if (!drive) return res.status(404).json({ message: 'Volunteer drive not found' });

    const idx = drive.volunteers.findIndex((v) => v.toString() === req.user._id.toString());
    if (idx === -1) {
      drive.volunteers.push(req.user._id);
      await createNotification({
        recipient: drive.organizer,
        sender: req.user._id,
        type: 'volunteer_join',
        title: 'New Volunteer Signed Up',
        message: `${req.user.name} signed up for "${drive.title}".`,
        link: '/volunteer',
      });
    } else {
      drive.volunteers.splice(idx, 1);
    }

    await drive.save();
    const populated = await Volunteer.findById(drive._id)
      .populate('organizer', 'name avatar headline')
      .populate('volunteers', 'name avatar institution batchYear');

    res.json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/volunteers/:id
router.delete('/:id', protect, async (req, res) => {
  try {
    const drive = await Volunteer.findById(req.params.id);
    if (!drive) return res.status(404).json({ message: 'Volunteer drive not found' });

    if (drive.organizer.toString() !== req.user._id.toString() && req.user.role !== 'super_admin') {
      return res.status(403).json({ message: 'Forbidden' });
    }
    await drive.deleteOne();
    res.json({ message: 'Volunteer drive deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
