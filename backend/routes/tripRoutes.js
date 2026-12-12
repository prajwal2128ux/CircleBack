const express = require('express');
const Trip = require('../models/Trip');
const { protect } = require('../middleware/auth');
const { createNotification } = require('../utils/notify');

const router = express.Router();

// GET /api/trips
router.get('/', protect, async (req, res) => {
  try {
    const { q } = req.query;
    const filter = q
      ? { $or: [{ title: new RegExp(q, 'i') }, { destination: new RegExp(q, 'i') }] }
      : {};

    const trips = await Trip.find(filter)
      .populate('organizer', 'name avatar headline')
      .populate('participants', 'name avatar institution batchYear')
      .populate('discussions.user', 'name avatar')
      .sort({ startDate: 1 });

    res.json(trips);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/trips
router.post('/', protect, async (req, res) => {
  try {
    const { title, destination, startDate, endDate, budgetEstimate, maxTravelers, description, itinerary } =
      req.body;
    if (!title || !destination || !startDate || !endDate || !description) {
      return res.status(400).json({ message: 'Title, destination, dates, and description are required' });
    }

    const trip = await Trip.create({
      organizer: req.user._id,
      title,
      destination,
      startDate,
      endDate,
      budgetEstimate: budgetEstimate || '',
      maxTravelers: Number(maxTravelers) || 12,
      description,
      itinerary: Array.isArray(itinerary) ? itinerary : [],
      participants: [req.user._id],
    });

    const populated = await Trip.findById(trip._id)
      .populate('organizer', 'name avatar headline')
      .populate('participants', 'name avatar institution batchYear')
      .populate('discussions.user', 'name avatar');

    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/trips/:id/join
router.put('/:id/join', protect, async (req, res) => {
  try {
    const trip = await Trip.findById(req.params.id);
    if (!trip) return res.status(404).json({ message: 'Trip not found' });

    const idx = trip.participants.findIndex((p) => p.toString() === req.user._id.toString());
    if (idx === -1) {
      if (trip.participants.length >= trip.maxTravelers) {
        return res.status(400).json({ message: 'Trip is already full' });
      }
      trip.participants.push(req.user._id);
      await createNotification({
        recipient: trip.organizer,
        sender: req.user._id,
        type: 'trip_join',
        title: 'New Trip Traveler',
        message: `${req.user.name} joined your trip "${trip.title}".`,
        link: '/trips',
      });
    } else {
      if (trip.organizer.toString() === req.user._id.toString()) {
        return res.status(400).json({ message: 'Organizer cannot leave their own trip' });
      }
      trip.participants.splice(idx, 1);
    }

    await trip.save();
    const populated = await Trip.findById(trip._id)
      .populate('organizer', 'name avatar headline')
      .populate('participants', 'name avatar institution batchYear')
      .populate('discussions.user', 'name avatar');

    res.json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/trips/:id/discuss
router.post('/:id/discuss', protect, async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) return res.status(400).json({ message: 'Comment required' });

    const trip = await Trip.findById(req.params.id);
    if (!trip) return res.status(404).json({ message: 'Trip not found' });

    trip.discussions.push({ user: req.user._id, text: text.trim() });
    await trip.save();

    const populated = await Trip.findById(trip._id)
      .populate('organizer', 'name avatar headline')
      .populate('participants', 'name avatar institution batchYear')
      .populate('discussions.user', 'name avatar');

    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/trips/:id
router.delete('/:id', protect, async (req, res) => {
  try {
    const trip = await Trip.findById(req.params.id);
    if (!trip) return res.status(404).json({ message: 'Trip not found' });

    if (trip.organizer.toString() !== req.user._id.toString() && req.user.role !== 'super_admin') {
      return res.status(403).json({ message: 'Forbidden' });
    }
    await trip.deleteOne();
    res.json({ message: 'Trip deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
