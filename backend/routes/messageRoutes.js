const express = require('express');
const Message = require('../models/Message');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const { createNotification } = require('../utils/notify');

const router = express.Router();

// GET /api/messages/conversations - List all conversation partners with last message & unread count
router.get('/conversations', protect, async (req, res) => {
  try {
    const myId = req.user._id.toString();
    const msgs = await Message.find({
      $or: [{ sender: req.user._id }, { recipient: req.user._id }],
    })
      .populate('sender', 'name avatar headline institution batchYear')
      .populate('recipient', 'name avatar headline institution batchYear')
      .sort({ createdAt: -1 });

    const convMap = new Map();
    msgs.forEach((m) => {
      const isSender = m.sender._id.toString() === myId;
      const partner = isSender ? m.recipient : m.sender;
      if (!partner) return;
      const pId = partner._id.toString();

      if (!convMap.has(pId)) {
        convMap.set(pId, {
          user: partner,
          lastMessage: m.text,
          lastAt: m.createdAt,
          unreadCount: !isSender && !m.read ? 1 : 0,
        });
      } else if (!isSender && !m.read) {
        convMap.get(pId).unreadCount += 1;
      }
    });

    res.json(Array.from(convMap.values()));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/messages/:userId - Get chat history with a user and mark as read
router.get('/:userId', protect, async (req, res) => {
  try {
    const partnerId = req.params.userId;
    await Message.updateMany(
      { sender: partnerId, recipient: req.user._id, read: false },
      { $set: { read: true } }
    );

    const messages = await Message.find({
      $or: [
        { sender: req.user._id, recipient: partnerId },
        { sender: partnerId, recipient: req.user._id },
      ],
    }).sort({ createdAt: 1 });

    res.json(messages);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/messages/:userId - Send a message
router.post('/:userId', protect, async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ message: 'Message text is required' });
    }
    const partner = await User.findById(req.params.userId);
    if (!partner) return res.status(404).json({ message: 'Recipient not found' });

    const message = await Message.create({
      sender: req.user._id,
      recipient: partner._id,
      text: text.trim(),
    });

    await createNotification({
      recipient: partner._id,
      sender: req.user._id,
      type: 'message',
      title: 'New Message',
      message: `${req.user.name}: ${text.trim().slice(0, 60)}`,
      link: `/messages?user=${req.user._id}`,
    });

    res.status(201).json(message);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
