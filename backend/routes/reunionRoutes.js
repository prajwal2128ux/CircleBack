const express = require('express');
const Reunion = require('../models/Reunion');
const ReunionWallPost = require('../models/ReunionWallPost');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { createNotification } = require('../utils/notify');

const router = express.Router();

// GET /api/reunions
router.get('/', protect, async (req, res) => {
  try {
    const { q, institution } = req.query;
    const filter = {};
    if (q) {
      const regex = new RegExp(q, 'i');
      filter.$or = [{ title: regex }, { institution: regex }, { location: regex }];
    }
    if (institution) filter.institution = new RegExp(institution, 'i');

    const reunions = await Reunion.find(filter)
      .populate('organizer', 'name avatar headline institution batchYear')
      .populate('rsvps.user', 'name avatar batchYear')
      .sort({ date: 1 });

    res.json(reunions);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/reunions
router.post('/', protect, async (req, res) => {
  try {
    const { title, institution, batchYear, date, time, location, isVirtual, description, maxAttendees } =
      req.body;
    if (!title || !institution || !date || !location || !description) {
      return res.status(400).json({ message: 'Title, institution, date, location, and description required' });
    }

    const reunion = await Reunion.create({
      organizer: req.user._id,
      title,
      institution,
      batchYear: batchYear || 'All Batches',
      date,
      time: time || '18:00',
      location,
      isVirtual: Boolean(isVirtual),
      description,
      maxAttendees: Number(maxAttendees) || 200,
      rsvps: [{ user: req.user._id, status: 'going' }],
    });

    const populated = await Reunion.findById(reunion._id)
      .populate('organizer', 'name avatar headline institution batchYear')
      .populate('rsvps.user', 'name avatar batchYear');

    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/reunions/:id/rsvp
router.put('/:id/rsvp', protect, async (req, res) => {
  try {
    const { status } = req.body; // 'going', 'interested', or 'none'
    const reunion = await Reunion.findById(req.params.id);
    if (!reunion) return res.status(404).json({ message: 'Reunion not found' });

    const existingIdx = reunion.rsvps.findIndex(
      (r) => r.user.toString() === req.user._id.toString()
    );

    if (status === 'none') {
      if (existingIdx !== -1) reunion.rsvps.splice(existingIdx, 1);
    } else {
      const validStatus = status === 'interested' ? 'interested' : 'going';
      if (existingIdx !== -1) {
        reunion.rsvps[existingIdx].status = validStatus;
      } else {
        reunion.rsvps.push({ user: req.user._id, status: validStatus });
        await createNotification({
          recipient: reunion.organizer,
          sender: req.user._id,
          type: 'reunion_rsvp',
          title: 'New Reunion RSVP',
          message: `${req.user.name} marked "${validStatus}" for ${reunion.title}.`,
          link: '/reunions',
        });
      }
    }

    await reunion.save();
    const populated = await Reunion.findById(reunion._id)
      .populate('organizer', 'name avatar headline institution batchYear')
      .populate('rsvps.user', 'name avatar batchYear');

    res.json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/reunions/:id
router.delete('/:id', protect, async (req, res) => {
  try {
    const reunion = await Reunion.findById(req.params.id);
    if (!reunion) return res.status(404).json({ message: 'Reunion not found' });

    const canDelete =
      reunion.organizer.toString() === req.user._id.toString() ||
      req.user.role === 'super_admin' ||
      req.user.role === 'community_admin';
    if (!canDelete) return res.status(403).json({ message: 'Forbidden' });

    await reunion.deleteOne();
    res.json({ message: 'Reunion deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/reunions/:id - Single reunion with attendee list
router.get('/:id', protect, async (req, res) => {
  try {
    const reunion = await Reunion.findById(req.params.id)
      .populate('organizer', 'name avatar headline institution batchYear verificationStatus')
      .populate('rsvps.user', 'name avatar headline institution batchYear verificationStatus');
    if (!reunion) return res.status(404).json({ message: 'Reunion not found' });
    res.json(reunion);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

const populateWallPost = (query) =>
  query
    .populate('author', 'name avatar headline institution batchYear verificationStatus')
    .populate('comments.user', 'name avatar');

// GET /api/reunions/:id/wall - Digital Reunion Wall posts
router.get('/:id/wall', protect, async (req, res) => {
  try {
    const posts = await populateWallPost(
      ReunionWallPost.find({ reunion: req.params.id }).sort({ createdAt: -1 })
    );
    res.json(posts);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/reunions/:id/wall - Upload photo/video/caption to reunion wall
router.post('/:id/wall', protect, upload.media.single('media'), async (req, res) => {
  try {
    const reunion = await Reunion.findById(req.params.id);
    if (!reunion) return res.status(404).json({ message: 'Reunion not found' });

    const caption = String(req.body.caption || '').trim();
    const mediaUrl = req.file ? `/uploads/${req.file.filename}` : String(req.body.mediaUrl || '').trim();
    if (!caption && !mediaUrl) {
      return res.status(400).json({ message: 'Please provide a caption or media file' });
    }

    let mediaType = 'text';
    if (mediaUrl) {
      const lower = mediaUrl.toLowerCase();
      mediaType = /\.(mp4|webm|mov|m4v)$/.test(lower) ? 'video' : 'image';
    }

    const post = await ReunionWallPost.create({
      reunion: reunion._id,
      author: req.user._id,
      caption,
      mediaUrl,
      mediaType,
    });

    const populated = await populateWallPost(ReunionWallPost.findById(post._id));
    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/reunions/:id/wall/:postId/react - Toggle emoji reaction
router.put('/:id/wall/:postId/react', protect, async (req, res) => {
  try {
    const emoji = ['heart', 'celebrate', 'clap', 'laugh'].includes(req.body.emoji)
      ? req.body.emoji
      : 'heart';
    const post = await ReunionWallPost.findById(req.params.postId);
    if (!post) return res.status(404).json({ message: 'Wall post not found' });

    const idx = post.reactions.findIndex(
      (r) => r.user.toString() === req.user._id.toString() && r.emoji === emoji
    );
    if (idx !== -1) {
      post.reactions.splice(idx, 1);
    } else {
      post.reactions.push({ user: req.user._id, emoji });
    }
    await post.save();
    const populated = await populateWallPost(ReunionWallPost.findById(post._id));
    res.json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/reunions/:id/wall/:postId/comment - Comment on wall post
router.post('/:id/wall/:postId/comment', protect, async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || !String(text).trim()) {
      return res.status(400).json({ message: 'Comment text is required' });
    }
    const post = await ReunionWallPost.findById(req.params.postId);
    if (!post) return res.status(404).json({ message: 'Wall post not found' });

    post.comments.push({ user: req.user._id, text: String(text).trim() });
    await post.save();
    const populated = await populateWallPost(ReunionWallPost.findById(post._id));
    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/reunions/:id/wall/:postId
router.delete('/:id/wall/:postId', protect, async (req, res) => {
  try {
    const post = await ReunionWallPost.findById(req.params.postId);
    if (!post) return res.status(404).json({ message: 'Wall post not found' });

    const canDelete =
      post.author.toString() === req.user._id.toString() ||
      req.user.role === 'super_admin' ||
      req.user.role === 'community_admin';
    if (!canDelete) return res.status(403).json({ message: 'Forbidden' });

    await post.deleteOne();
    res.json({ message: 'Wall post deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
