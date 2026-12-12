const express = require('express');
const Community = require('../models/Community');
const CommunityPost = require('../models/CommunityPost');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = express.Router();

// GET /api/communities
router.get('/', protect, async (req, res) => {
  try {
    const { q, category } = req.query;
    const filter = {};
    if (q) {
      const regex = new RegExp(q, 'i');
      filter.$or = [{ name: regex }, { institution: regex }, { description: regex }];
    }
    if (category && category !== 'All') filter.category = category;

    const communities = await Community.find(filter)
      .populate('admin', 'name avatar headline')
      .sort({ createdAt: -1 });

    res.json(communities);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/communities
router.post('/', protect, async (req, res) => {
  try {
    const { name, institution, category, batchRange, description, coverImage } = req.body;
    if (!name || !institution || !description) {
      return res.status(400).json({ message: 'Name, institution, and description are required' });
    }

    const community = await Community.create({
      name,
      institution,
      category: category || 'College',
      batchRange: batchRange || 'All Batches',
      description,
      coverImage: coverImage || '',
      admin: req.user._id,
      members: [req.user._id],
    });

    const populated = await Community.findById(community._id).populate('admin', 'name avatar headline');
    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/communities/:id
router.get('/:id', protect, async (req, res) => {
  try {
    const community = await Community.findById(req.params.id)
      .populate('admin', 'name avatar headline institution batchYear')
      .populate('members', 'name avatar headline institution batchYear');
    if (!community) return res.status(404).json({ message: 'Community not found' });

    const posts = await CommunityPost.find({ community: community._id })
      .populate('author', 'name avatar headline batchYear')
      .populate('comments.user', 'name avatar')
      .sort({ createdAt: -1 });

    res.json({ community, posts });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/communities/:id/join
router.put('/:id/join', protect, async (req, res) => {
  try {
    const community = await Community.findById(req.params.id);
    if (!community) return res.status(404).json({ message: 'Community not found' });

    const idx = community.members.findIndex((m) => m.toString() === req.user._id.toString());
    if (idx === -1) {
      community.members.push(req.user._id);
    } else {
      if (community.admin.toString() === req.user._id.toString()) {
        return res.status(400).json({ message: 'Community admin cannot leave their own group' });
      }
      community.members.splice(idx, 1);
    }

    await community.save();
    res.json({ members: community.members, joined: idx === -1 });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/communities/:id - Edit community (admin or super_admin)
router.put('/:id', protect, async (req, res) => {
  try {
    const community = await Community.findById(req.params.id);
    if (!community) return res.status(404).json({ message: 'Community not found' });

    const isAdmin =
      community.admin.toString() === req.user._id.toString() || req.user.role === 'super_admin';
    if (!isAdmin) return res.status(403).json({ message: 'Forbidden' });

    const { name, institution, category, batchRange, description } = req.body;
    if (name) community.name = name;
    if (institution) community.institution = institution;
    if (category) community.category = category;
    if (batchRange) community.batchRange = batchRange;
    if (description) community.description = description;

    await community.save();
    res.json(community);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/communities/:id
router.delete('/:id', protect, async (req, res) => {
  try {
    const community = await Community.findById(req.params.id);
    if (!community) return res.status(404).json({ message: 'Community not found' });

    const isAdmin =
      community.admin.toString() === req.user._id.toString() || req.user.role === 'super_admin';
    if (!isAdmin) return res.status(403).json({ message: 'Forbidden' });

    await CommunityPost.deleteMany({ community: community._id });
    await community.deleteOne();
    res.json({ message: 'Community deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/communities/:id/posts
router.post('/:id/posts', protect, upload.single('imageFile'), async (req, res) => {
  try {
    const community = await Community.findById(req.params.id);
    if (!community) return res.status(404).json({ message: 'Community not found' });

    if (!community.members.some((m) => m.toString() === req.user._id.toString())) {
      return res.status(403).json({ message: 'Join the community to post' });
    }

    const { content, imageUrl } = req.body;
    if (!content || !content.trim()) {
      return res.status(400).json({ message: 'Post content is required' });
    }

    const finalImage = req.file ? `/uploads/${req.file.filename}` : imageUrl || '';
    const post = await CommunityPost.create({
      community: community._id,
      author: req.user._id,
      content: content.trim(),
      imageUrl: finalImage,
    });

    const populated = await CommunityPost.findById(post._id)
      .populate('author', 'name avatar headline batchYear')
      .populate('comments.user', 'name avatar');

    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/communities/posts/:postId/like
router.put('/posts/:postId/like', protect, async (req, res) => {
  try {
    const post = await CommunityPost.findById(req.params.postId);
    if (!post) return res.status(404).json({ message: 'Post not found' });

    const idx = post.likes.findIndex((id) => id.toString() === req.user._id.toString());
    if (idx === -1) post.likes.push(req.user._id);
    else post.likes.splice(idx, 1);

    await post.save();
    res.json({ likes: post.likes });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/communities/posts/:postId/comment
router.post('/posts/:postId/comment', protect, async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) return res.status(400).json({ message: 'Comment required' });

    const post = await CommunityPost.findById(req.params.postId);
    if (!post) return res.status(404).json({ message: 'Post not found' });

    post.comments.push({ user: req.user._id, text: text.trim() });
    await post.save();

    const populated = await CommunityPost.findById(post._id)
      .populate('author', 'name avatar headline batchYear')
      .populate('comments.user', 'name avatar');

    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/communities/posts/:postId
router.delete('/posts/:postId', protect, async (req, res) => {
  try {
    const post = await CommunityPost.findById(req.params.postId);
    if (!post) return res.status(404).json({ message: 'Post not found' });

    const community = await Community.findById(post.community);
    const canDelete =
      post.author.toString() === req.user._id.toString() ||
      (community && community.admin.toString() === req.user._id.toString()) ||
      req.user.role === 'super_admin';

    if (!canDelete) return res.status(403).json({ message: 'Forbidden' });

    await post.deleteOne();
    res.json({ message: 'Post deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/communities/:id/members/:userId - Admin remove member
router.delete('/:id/members/:userId', protect, async (req, res) => {
  try {
    const community = await Community.findById(req.params.id);
    if (!community) return res.status(404).json({ message: 'Community not found' });

    const isAdmin =
      community.admin.toString() === req.user._id.toString() || req.user.role === 'super_admin';
    if (!isAdmin) return res.status(403).json({ message: 'Forbidden' });
    if (req.params.userId === community.admin.toString()) {
      return res.status(400).json({ message: 'Cannot remove the community admin' });
    }

    community.members = community.members.filter((m) => m.toString() !== req.params.userId);
    await community.save();
    res.json({ message: 'Member removed' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
