const express = require('express');
const User = require('../models/User');
const Connection = require('../models/Connection');
const Memory = require('../models/Memory');
const Community = require('../models/Community');
const CommunityPost = require('../models/CommunityPost');
const Opportunity = require('../models/Opportunity');
const Reunion = require('../models/Reunion');
const Trip = require('../models/Trip');
const Volunteer = require('../models/Volunteer');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// GET /api/dashboard/user - Personal dashboard summary
router.get('/user', protect, async (req, res) => {
  try {
    const uid = req.user._id;
    const [connectionsCount, pendingCount, myMemories, joinedCommunities, upcomingReunions, myTrips] =
      await Promise.all([
        Connection.countDocuments({
          $or: [{ requester: uid }, { recipient: uid }],
          status: 'accepted',
        }),
        Connection.countDocuments({ recipient: uid, status: 'pending' }),
        Memory.countDocuments({ author: uid }),
        Community.find({ members: uid }).select('name institution category members').limit(5),
        Reunion.find({ date: { $gte: new Date() } })
          .sort({ date: 1 })
          .limit(4)
          .select('title institution date location rsvps'),
        Trip.find({ participants: uid }).sort({ startDate: 1 }).limit(3).select('title destination startDate participants'),
      ]);

    const recentMemories = await Memory.find()
      .populate('author', 'name avatar institution batchYear')
      .sort({ createdAt: -1 })
      .limit(4);

    const recentJobs = await Opportunity.find({ isOpen: true })
      .populate('postedBy', 'name company')
      .sort({ createdAt: -1 })
      .limit(4);

    res.json({
      stats: {
        connectionsCount,
        pendingCount,
        myMemories,
        communitiesCount: joinedCommunities.length,
      },
      joinedCommunities,
      upcomingReunions,
      myTrips,
      recentMemories,
      recentJobs,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/dashboard/community-admin - Community Admin dashboard
router.get('/community-admin', protect, authorize('community_admin', 'super_admin'), async (req, res) => {
  try {
    const filter = req.user.role === 'super_admin' ? {} : { admin: req.user._id };
    const communities = await Community.find(filter)
      .populate('members', 'name email avatar institution batchYear')
      .populate('admin', 'name email')
      .sort({ createdAt: -1 });

    const communityIds = communities.map((c) => c._id);
    const posts = await CommunityPost.find({ community: { $in: communityIds } })
      .populate('author', 'name avatar')
      .populate('community', 'name')
      .sort({ createdAt: -1 })
      .limit(20);

    const reunions = await Reunion.find(
      req.user.role === 'super_admin' ? {} : { organizer: req.user._id }
    ).sort({ date: 1 });

    const totalMembers = communities.reduce((acc, c) => acc + c.members.length, 0);

    res.json({
      stats: {
        totalCommunities: communities.length,
        totalMembers,
        totalPosts: posts.length,
        totalReunions: reunions.length,
      },
      communities,
      posts,
      reunions,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/dashboard/super-admin - Super Admin platform overview
router.get('/super-admin', protect, authorize('super_admin'), async (req, res) => {
  try {
    const [
      users,
      communities,
      memories,
      opportunities,
      reunions,
      trips,
      volunteers,
      connectionsCount,
    ] = await Promise.all([
      User.find().select('-password').sort({ createdAt: -1 }),
      Community.find().populate('admin', 'name email').sort({ createdAt: -1 }),
      Memory.find().populate('author', 'name email').sort({ createdAt: -1 }).limit(20),
      Opportunity.find().populate('postedBy', 'name company').sort({ createdAt: -1 }).limit(20),
      Reunion.countDocuments(),
      Trip.countDocuments(),
      Volunteer.countDocuments(),
      Connection.countDocuments({ status: 'accepted' }),
    ]);

    res.json({
      stats: {
        totalUsers: users.length,
        activeUsers: users.filter((u) => u.isActive).length,
        totalCommunities: communities.length,
        totalMemories: memories.length,
        totalOpportunities: opportunities.length,
        totalReunions: reunions,
        totalTrips: trips,
        totalVolunteers: volunteers,
        totalConnections: connectionsCount,
      },
      users,
      communities,
      memories,
      opportunities,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/dashboard/super-admin/users/:id/role
router.put('/super-admin/users/:id/role', protect, authorize('super_admin'), async (req, res) => {
  try {
    const { role } = req.body;
    if (!['user', 'community_admin', 'super_admin'].includes(role)) {
      return res.status(400).json({ message: 'Invalid role' });
    }
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role },
      { new: true }
    ).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/dashboard/super-admin/users/:id/toggle-active
router.put('/super-admin/users/:id/toggle-active', protect, authorize('super_admin'), async (req, res) => {
  try {
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ message: 'Cannot suspend yourself' });
    }
    const user = await User.findById(req.params.id).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });
    user.isActive = !user.isActive;
    await user.save();
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/dashboard/super-admin/users/:id
router.delete('/super-admin/users/:id', protect, authorize('super_admin'), async (req, res) => {
  try {
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ message: 'Cannot delete yourself' });
    }
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    await user.deleteOne();
    res.json({ message: 'User deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
