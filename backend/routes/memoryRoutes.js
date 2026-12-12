const express = require('express');
const Memory = require('../models/Memory');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { createNotification } = require('../utils/notify');

const router = express.Router();

// GET /api/memories
router.get('/', protect, async (req, res) => {
  try {
    const { institution, yearTag, q } = req.query;
    const filter = {};
    if (institution) filter.institution = new RegExp(institution, 'i');
    if (yearTag) filter.yearTag = new RegExp(yearTag, 'i');
    if (q) {
      const regex = new RegExp(q, 'i');
      filter.$or = [{ title: regex }, { caption: regex }, { institution: regex }];
    }

    const memories = await Memory.find(filter)
      .populate('author', 'name avatar institution batchYear headline')
      .populate('comments.user', 'name avatar')
      .sort({ createdAt: -1 });

    res.json(memories);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/memories
router.post('/', protect, upload.single('imageFile'), async (req, res) => {
  try {
    const { title, caption, imageUrl, institution, yearTag, location } = req.body;
    if (!title || !caption) {
      return res.status(400).json({ message: 'Title and caption are required' });
    }

    const finalImage = req.file ? `/uploads/${req.file.filename}` : imageUrl || '';

    const memory = await Memory.create({
      author: req.user._id,
      title,
      caption,
      imageUrl: finalImage,
      institution: institution || req.user.institution || '',
      yearTag: yearTag || req.user.batchYear || '',
      location: location || '',
    });

    const populated = await Memory.findById(memory._id)
      .populate('author', 'name avatar institution batchYear headline')
      .populate('comments.user', 'name avatar');

    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/memories/:id/like
router.put('/:id/like', protect, async (req, res) => {
  try {
    const memory = await Memory.findById(req.params.id);
    if (!memory) return res.status(404).json({ message: 'Memory not found' });

    const idx = memory.likes.findIndex((id) => id.toString() === req.user._id.toString());
    if (idx === -1) {
      memory.likes.push(req.user._id);
      await createNotification({
        recipient: memory.author,
        sender: req.user._id,
        type: 'memory_like',
        title: 'Memory Liked',
        message: `${req.user.name} liked your memory "${memory.title}".`,
        link: '/memories',
      });
    } else {
      memory.likes.splice(idx, 1);
    }

    await memory.save();
    res.json({ likes: memory.likes });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/memories/:id/comment
router.post('/:id/comment', protect, async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ message: 'Comment text is required' });
    }

    const memory = await Memory.findById(req.params.id);
    if (!memory) return res.status(404).json({ message: 'Memory not found' });

    memory.comments.push({ user: req.user._id, text: text.trim() });
    await memory.save();

    await createNotification({
      recipient: memory.author,
      sender: req.user._id,
      type: 'memory_comment',
      title: 'New Comment on Memory',
      message: `${req.user.name} commented on "${memory.title}".`,
      link: '/memories',
    });

    const populated = await Memory.findById(memory._id)
      .populate('author', 'name avatar institution batchYear headline')
      .populate('comments.user', 'name avatar');

    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/memories/:id
router.delete('/:id', protect, async (req, res) => {
  try {
    const memory = await Memory.findById(req.params.id);
    if (!memory) return res.status(404).json({ message: 'Memory not found' });

    const isOwner = memory.author.toString() === req.user._id.toString();
    const isSuper = req.user.role === 'super_admin';
    if (!isOwner && !isSuper) {
      return res.status(403).json({ message: 'Not authorized to delete this memory' });
    }

    await memory.deleteOne();
    res.json({ message: 'Memory deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
