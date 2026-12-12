const express = require('express');
const ThenNow = require('../models/ThenNow');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { createNotification } = require('../utils/notify');

const router = express.Router();

const populatePost = (query) =>
  query
    .populate('author', 'name avatar headline institution batchYear verificationStatus')
    .populate('taggedUsers', 'name avatar institution batchYear')
    .populate('comments.user', 'name avatar');

// GET /api/then-now
router.get('/', protect, async (req, res) => {
  try {
    const { q, tag, institution } = req.query;
    const filter = {};
    if (tag) filter.tags = new RegExp(tag, 'i');
    if (institution) filter.institution = new RegExp(institution, 'i');
    if (q) {
      const regex = new RegExp(q, 'i');
      filter.$or = [{ caption: regex }, { institution: regex }, { tags: regex }];
    }

    const posts = await populatePost(ThenNow.find(filter).sort({ createdAt: -1 }));
    res.json(posts);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/then-now
router.post(
  '/',
  protect,
  upload.fields([
    { name: 'thenImage', maxCount: 1 },
    { name: 'nowImage', maxCount: 1 },
  ]),
  async (req, res) => {
    try {
      const { caption, thenYear, nowYear, institution, tags, taggedUsers, thenImageUrl, nowImageUrl } = req.body;
      const thenFile = req.files?.thenImage?.[0];
      const nowFile = req.files?.nowImage?.[0];

      const thenImage = thenFile ? `/uploads/${thenFile.filename}` : thenImageUrl || '';
      const nowImage = nowFile ? `/uploads/${nowFile.filename}` : nowImageUrl || '';

      if (!caption || !thenImage || !nowImage) {
        return res.status(400).json({ message: 'Caption, Then photo, and Now photo are required' });
      }

      const parsedTags = Array.isArray(tags)
        ? tags
        : String(tags || '')
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean);

      let parsedTaggedUsers = [];
      if (taggedUsers) {
        parsedTaggedUsers = Array.isArray(taggedUsers)
          ? taggedUsers
          : String(taggedUsers).startsWith('[')
            ? JSON.parse(taggedUsers)
            : String(taggedUsers).split(',').map((s) => s.trim()).filter(Boolean);
      }

      const post = await ThenNow.create({
        author: req.user._id,
        thenImage,
        nowImage,
        thenYear: thenYear || '',
        nowYear: nowYear || String(new Date().getFullYear()),
        caption: String(caption).trim(),
        institution: institution || req.user.institution || '',
        tags: parsedTags,
        taggedUsers: parsedTaggedUsers,
      });

      for (const taggedId of parsedTaggedUsers) {
        if (String(taggedId) !== req.user._id.toString()) {
          await createNotification({
            recipient: taggedId,
            sender: req.user._id,
            type: 'then_now_tag',
            title: 'Tagged in Then & Now',
            message: `${req.user.name} tagged you in a Then & Now memory.`,
            link: '/then-and-now',
          });
        }
      }

      const populated = await populatePost(ThenNow.findById(post._id));
      res.status(201).json(populated);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  }
);

// PUT /api/then-now/:id/like
router.put('/:id/like', protect, async (req, res) => {
  try {
    const post = await ThenNow.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found' });

    const idx = post.likes.findIndex((id) => id.toString() === req.user._id.toString());
    if (idx !== -1) {
      post.likes.splice(idx, 1);
    } else {
      post.likes.push(req.user._id);
      if (post.author.toString() !== req.user._id.toString()) {
        await createNotification({
          recipient: post.author,
          sender: req.user._id,
          type: 'then_now_like',
          title: 'Then & Now Liked',
          message: `${req.user.name} liked your Then & Now memory.`,
          link: '/then-and-now',
        });
      }
    }
    await post.save();
    const populated = await populatePost(ThenNow.findById(post._id));
    res.json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/then-now/:id/comment
router.post('/:id/comment', protect, async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || !String(text).trim()) {
      return res.status(400).json({ message: 'Comment text is required' });
    }

    const post = await ThenNow.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found' });

    post.comments.push({ user: req.user._id, text: String(text).trim() });
    await post.save();

    if (post.author.toString() !== req.user._id.toString()) {
      await createNotification({
        recipient: post.author,
        sender: req.user._id,
        type: 'then_now_comment',
        title: 'New Comment on Then & Now',
        message: `${req.user.name} commented on your Then & Now memory.`,
        link: '/then-and-now',
      });
    }

    const populated = await populatePost(ThenNow.findById(post._id));
    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/then-now/:id
router.delete('/:id', protect, async (req, res) => {
  try {
    const post = await ThenNow.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found' });

    const canDelete =
      post.author.toString() === req.user._id.toString() ||
      req.user.role === 'super_admin' ||
      req.user.role === 'community_admin';
    if (!canDelete) return res.status(403).json({ message: 'Forbidden' });

    await post.deleteOne();
    res.json({ message: 'Post deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
