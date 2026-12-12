const express = require('express');
const MentorProfile = require('../models/MentorProfile');
const MentorshipRequest = require('../models/MentorshipRequest');
const { protect } = require('../middleware/auth');
const { createNotification } = require('../utils/notify');

const router = express.Router();

// GET /api/mentorship/mentors - Discover mentors
router.get('/mentors', protect, async (req, res) => {
  try {
    const { q, skill, availability, institution } = req.query;
    const profiles = await MentorProfile.find({ isActive: true })
      .populate('user', 'name avatar headline company jobTitle institution batchYear department location verificationStatus')
      .sort({ createdAt: -1 });

    const myRequests = await MentorshipRequest.find({ mentee: req.user._id });
    const reqMap = new Map(myRequests.map((r) => [r.mentor.toString(), r]));

    const myProfile = profiles.find((p) => p.user && p.user._id.toString() === req.user._id.toString()) || null;

    const filtered = profiles
      .filter((p) => p.user)
      .filter((p) => {
        if (availability && availability !== 'All' && p.availability !== availability) return false;
        if (skill) {
          const sl = skill.toLowerCase();
          const hasSkill = p.expertise.some((s) => s.toLowerCase().includes(sl));
          if (!hasSkill) return false;
        }
        if (institution) {
          if (!(p.user.institution || '').toLowerCase().includes(institution.toLowerCase())) return false;
        }
        if (q) {
          const ql = q.toLowerCase();
          const hay = `${p.user.name} ${p.user.company} ${p.user.jobTitle} ${p.user.institution} ${p.bio} ${p.expertise.join(' ')} ${p.industries.join(' ')}`.toLowerCase();
          if (!hay.includes(ql)) return false;
        }
        return true;
      })
      .map((p) => ({
        ...p.toObject(),
        myRequest: reqMap.get(p.user._id.toString()) || null,
      }));

    res.json({ mentors: filtered, myProfile });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/mentorship/register - Register or update mentor profile
router.post('/register', protect, async (req, res) => {
  try {
    const { expertise, industries, yearsExperience, availability, bio, maxMentees, isActive } = req.body;
    if (!bio || !String(bio).trim()) {
      return res.status(400).json({ message: 'Mentorship bio is required' });
    }

    const parseList = (v) =>
      Array.isArray(v)
        ? v.map((s) => String(s).trim()).filter(Boolean)
        : String(v || '')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);

    const profile = await MentorProfile.findOneAndUpdate(
      { user: req.user._id },
      {
        user: req.user._id,
        expertise: parseList(expertise),
        industries: parseList(industries),
        yearsExperience: Number(yearsExperience) || 0,
        availability: availability || 'Bi-weekly',
        bio: String(bio).trim(),
        maxMentees: Number(maxMentees) || 5,
        isActive: isActive !== undefined ? Boolean(isActive) : true,
      },
      { new: true, upsert: true }
    ).populate('user', 'name avatar headline company jobTitle institution batchYear department location verificationStatus');

    res.status(201).json(profile);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/mentorship/register - Deactivate mentor profile
router.delete('/register', protect, async (req, res) => {
  try {
    await MentorProfile.findOneAndUpdate({ user: req.user._id }, { isActive: false });
    res.json({ message: 'Mentor profile paused' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/mentorship/request/:mentorUserId - Send mentorship request
router.post('/request/:mentorUserId', protect, async (req, res) => {
  try {
    const { topic, message, goals } = req.body;
    const mentorId = req.params.mentorUserId;

    if (mentorId === req.user._id.toString()) {
      return res.status(400).json({ message: 'You cannot request mentorship from yourself' });
    }
    if (!topic || !message) {
      return res.status(400).json({ message: 'Topic and message are required' });
    }

    const mentorProfile = await MentorProfile.findOne({ user: mentorId, isActive: true });
    if (!mentorProfile) {
      return res.status(404).json({ message: 'Active mentor profile not found' });
    }

    const existing = await MentorshipRequest.findOne({
      mentor: mentorId,
      mentee: req.user._id,
      status: { $in: ['pending', 'approved'] },
    });
    if (existing) {
      return res.status(400).json({ message: `You already have a ${existing.status} mentorship request with this mentor` });
    }

    const request = await MentorshipRequest.create({
      mentor: mentorId,
      mentee: req.user._id,
      topic: String(topic).trim(),
      message: String(message).trim(),
      goals: String(goals || '').trim(),
    });

    await createNotification({
      recipient: mentorId,
      sender: req.user._id,
      type: 'mentorship_request',
      title: 'New Mentorship Request',
      message: `${req.user.name} requested mentorship on "${request.topic}".`,
      link: '/mentorship',
    });

    const populated = await MentorshipRequest.findById(request._id)
      .populate('mentor', 'name avatar headline company institution verificationStatus')
      .populate('mentee', 'name avatar headline institution batchYear verificationStatus');

    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/mentorship/requests - Incoming (as mentor) and outgoing (as mentee)
router.get('/requests', protect, async (req, res) => {
  try {
    const [incoming, outgoing] = await Promise.all([
      MentorshipRequest.find({ mentor: req.user._id })
        .populate('mentor', 'name avatar headline company institution verificationStatus')
        .populate('mentee', 'name avatar headline institution batchYear department verificationStatus')
        .populate('messages.sender', 'name avatar')
        .sort({ updatedAt: -1 }),
      MentorshipRequest.find({ mentee: req.user._id })
        .populate('mentor', 'name avatar headline company institution verificationStatus')
        .populate('mentee', 'name avatar headline institution batchYear department verificationStatus')
        .populate('messages.sender', 'name avatar')
        .sort({ updatedAt: -1 }),
    ]);

    res.json({ incoming, outgoing });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/mentorship/requests/:id/respond - Approve or decline
router.put('/requests/:id/respond', protect, async (req, res) => {
  try {
    const { status } = req.body;
    if (!['approved', 'declined', 'completed'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const request = await MentorshipRequest.findById(req.params.id);
    if (!request) return res.status(404).json({ message: 'Mentorship request not found' });
    if (request.mentor.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only the mentor can respond to this request' });
    }

    request.status = status;
    await request.save();

    await createNotification({
      recipient: request.mentee,
      sender: req.user._id,
      type: 'mentorship_update',
      title: `Mentorship Request ${status === 'approved' ? 'Approved' : status === 'declined' ? 'Declined' : 'Completed'}`,
      message: `${req.user.name} ${status} your mentorship request for "${request.topic}".`,
      link: '/mentorship',
    });

    const populated = await MentorshipRequest.findById(request._id)
      .populate('mentor', 'name avatar headline company institution verificationStatus')
      .populate('mentee', 'name avatar headline institution batchYear department verificationStatus')
      .populate('messages.sender', 'name avatar');

    res.json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/mentorship/requests/:id/messages - Communicate after approval
router.post('/requests/:id/messages', protect, async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || !String(text).trim()) {
      return res.status(400).json({ message: 'Message text is required' });
    }

    const request = await MentorshipRequest.findById(req.params.id);
    if (!request) return res.status(404).json({ message: 'Mentorship request not found' });

    const isParticipant =
      request.mentor.toString() === req.user._id.toString() ||
      request.mentee.toString() === req.user._id.toString();
    if (!isParticipant) return res.status(403).json({ message: 'Forbidden' });
    if (request.status !== 'approved') {
      return res.status(400).json({ message: 'Mentorship must be approved before messaging' });
    }

    request.messages.push({ sender: req.user._id, text: String(text).trim() });
    await request.save();

    const recipient =
      request.mentor.toString() === req.user._id.toString() ? request.mentee : request.mentor;
    await createNotification({
      recipient,
      sender: req.user._id,
      type: 'mentorship_message',
      title: 'New Mentorship Message',
      message: `${req.user.name} sent a message on "${request.topic}".`,
      link: '/mentorship',
    });

    const populated = await MentorshipRequest.findById(request._id)
      .populate('mentor', 'name avatar headline company institution verificationStatus')
      .populate('mentee', 'name avatar headline institution batchYear department verificationStatus')
      .populate('messages.sender', 'name avatar');

    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
