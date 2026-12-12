const express = require('express');
const Connection = require('../models/Connection');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const { createNotification } = require('../utils/notify');

const router = express.Router();

// GET /api/connections - Get accepted connections, incoming & outgoing requests
router.get('/', protect, async (req, res) => {
  try {
    const all = await Connection.find({
      $or: [{ requester: req.user._id }, { recipient: req.user._id }],
    })
      .populate('requester', '-password')
      .populate('recipient', '-password')
      .sort({ updatedAt: -1 });

    const accepted = [];
    const incoming = [];
    const outgoing = [];

    all.forEach((c) => {
      const isRequester = c.requester._id.toString() === req.user._id.toString();
      if (c.status === 'accepted') {
        accepted.push({
          connectionId: c._id,
          user: isRequester ? c.recipient : c.requester,
          connectedAt: c.updatedAt,
        });
      } else if (c.status === 'pending') {
        if (isRequester) {
          outgoing.push({ connectionId: c._id, user: c.recipient, note: c.note, createdAt: c.createdAt });
        } else {
          incoming.push({ connectionId: c._id, user: c.requester, note: c.note, createdAt: c.createdAt });
        }
      }
    });

    res.json({ accepted, incoming, outgoing });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/connections/request/:userId
router.post('/request/:userId', protect, async (req, res) => {
  try {
    const targetId = req.params.userId;
    if (targetId === req.user._id.toString()) {
      return res.status(400).json({ message: 'Cannot connect with yourself' });
    }
    const target = await User.findById(targetId);
    if (!target) return res.status(404).json({ message: 'User not found' });

    const existing = await Connection.findOne({
      $or: [
        { requester: req.user._id, recipient: targetId },
        { requester: targetId, recipient: req.user._id },
      ],
    });

    if (existing) {
      if (existing.status === 'declined') {
        existing.requester = req.user._id;
        existing.recipient = targetId;
        existing.status = 'pending';
        existing.note = req.body.note || '';
        await existing.save();
      } else {
        return res.status(400).json({ message: `Connection already ${existing.status}` });
      }
    } else {
      await Connection.create({
        requester: req.user._id,
        recipient: targetId,
        note: req.body.note || '',
      });
    }

    await createNotification({
      recipient: targetId,
      sender: req.user._id,
      type: 'friend_request',
      title: 'New Connection Request',
      message: `${req.user.name} wants to reconnect with you on CircleBack.`,
      link: '/connections',
    });

    res.status(201).json({ message: 'Connection request sent' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/connections/:id/accept
router.put('/:id/accept', protect, async (req, res) => {
  try {
    const conn = await Connection.findById(req.params.id);
    if (!conn) return res.status(404).json({ message: 'Request not found' });
    if (conn.recipient.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to accept this request' });
    }

    conn.status = 'accepted';
    await conn.save();

    await createNotification({
      recipient: conn.requester,
      sender: req.user._id,
      type: 'friend_accepted',
      title: 'Connection Accepted',
      message: `${req.user.name} accepted your connection request.`,
      link: '/connections',
    });

    res.json({ message: 'Connection accepted', connection: conn });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/connections/:id/decline
router.put('/:id/decline', protect, async (req, res) => {
  try {
    const conn = await Connection.findById(req.params.id);
    if (!conn) return res.status(404).json({ message: 'Request not found' });
    if (conn.recipient.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to decline this request' });
    }
    conn.status = 'declined';
    await conn.save();
    res.json({ message: 'Connection request declined' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/connections/:id - Cancel outgoing request or remove connection
router.delete('/:id', protect, async (req, res) => {
  try {
    const conn = await Connection.findById(req.params.id);
    if (!conn) return res.status(404).json({ message: 'Connection not found' });
    const isParty =
      conn.requester.toString() === req.user._id.toString() ||
      conn.recipient.toString() === req.user._id.toString();
    if (!isParty) return res.status(403).json({ message: 'Forbidden' });

    await conn.deleteOne();
    res.json({ message: 'Connection removed' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
