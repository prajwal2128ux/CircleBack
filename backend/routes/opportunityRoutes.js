const express = require('express');
const Opportunity = require('../models/Opportunity');
const { protect } = require('../middleware/auth');
const { createNotification } = require('../utils/notify');

const router = express.Router();

// GET /api/opportunities
router.get('/', protect, async (req, res) => {
  try {
    const { q, type, location, referralOnly } = req.query;
    const filter = {};
    if (q) {
      const regex = new RegExp(q, 'i');
      filter.$or = [{ title: regex }, { company: regex }, { description: regex }];
    }
    if (type && type !== 'All') filter.type = type;
    if (location) filter.location = new RegExp(location, 'i');
    if (referralOnly === 'true') filter.offersReferral = { $ne: false };

    const jobs = await Opportunity.find(filter)
      .populate('postedBy', 'name avatar headline company institution verificationStatus')
      .populate('applicants.user', 'name email avatar headline institution batchYear verificationStatus')
      .populate('referralRequests.user', 'name email avatar headline institution batchYear verificationStatus')
      .sort({ createdAt: -1 });

    res.json(jobs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/opportunities
router.post('/', protect, async (req, res) => {
  try {
    const {
      title,
      company,
      location,
      type,
      salaryRange,
      description,
      skillsRequired,
      applyLink,
      deadline,
      offersReferral,
      companyWebsite,
      companySize,
      referralNote,
    } = req.body;
    if (!title || !company || !location || !description) {
      return res.status(400).json({ message: 'Title, company, location, and description are required' });
    }

    const job = await Opportunity.create({
      postedBy: req.user._id,
      title,
      company,
      location,
      type: type || 'Full-time',
      salaryRange: salaryRange || '',
      description,
      skillsRequired: Array.isArray(skillsRequired)
        ? skillsRequired
        : String(skillsRequired || '')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
      applyLink: applyLink || '',
      deadline: deadline || undefined,
      offersReferral: offersReferral !== undefined ? Boolean(offersReferral) : true,
      companyWebsite: companyWebsite || '',
      companySize: companySize || '',
      referralNote: referralNote || '',
    });

    const populated = await Opportunity.findById(job._id).populate(
      'postedBy',
      'name avatar headline company institution verificationStatus'
    );
    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/opportunities/:id/apply
router.post('/:id/apply', protect, async (req, res) => {
  try {
    const job = await Opportunity.findById(req.params.id);
    if (!job) return res.status(404).json({ message: 'Opportunity not found' });
    if (!job.isOpen) return res.status(400).json({ message: 'This opportunity is closed' });

    const already = job.applicants.some((a) => a.user.toString() === req.user._id.toString());
    if (already) return res.status(400).json({ message: 'You have already applied' });

    job.applicants.push({
      user: req.user._id,
      note: req.body.note || '',
      resumeUrl: req.body.resumeUrl || '',
    });
    await job.save();

    await createNotification({
      recipient: job.postedBy,
      sender: req.user._id,
      type: 'opportunity_apply',
      title: 'New Job Application',
      message: `${req.user.name} applied for ${job.title} at ${job.company}.`,
      link: '/opportunities',
    });

    const populated = await Opportunity.findById(job._id)
      .populate('postedBy', 'name avatar headline company institution')
      .populate('applicants.user', 'name email avatar headline institution batchYear');

    res.json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/opportunities/:id/toggle
router.put('/:id/toggle', protect, async (req, res) => {
  try {
    const job = await Opportunity.findById(req.params.id);
    if (!job) return res.status(404).json({ message: 'Opportunity not found' });

    if (job.postedBy.toString() !== req.user._id.toString() && req.user.role !== 'super_admin') {
      return res.status(403).json({ message: 'Forbidden' });
    }
    job.isOpen = !job.isOpen;
    await job.save();
    res.json({ isOpen: job.isOpen });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/opportunities/:id/referral - Request an alumni referral
router.post('/:id/referral', protect, async (req, res) => {
  try {
    const job = await Opportunity.findById(req.params.id);
    if (!job) return res.status(404).json({ message: 'Opportunity not found' });
    if (!job.isOpen) return res.status(400).json({ message: 'This opportunity is closed' });
    if (!job.offersReferral) return res.status(400).json({ message: 'Referrals are not enabled for this role' });

    const already = job.referralRequests.some((r) => r.user.toString() === req.user._id.toString());
    if (already) return res.status(400).json({ message: 'You have already requested a referral' });

    job.referralRequests.push({
      user: req.user._id,
      message: String(req.body.message || '').trim(),
      resumeUrl: String(req.body.resumeUrl || '').trim(),
      portfolioUrl: String(req.body.portfolioUrl || '').trim(),
    });
    await job.save();

    await createNotification({
      recipient: job.postedBy,
      sender: req.user._id,
      type: 'referral_request',
      title: 'New Referral Request',
      message: `${req.user.name} requested a referral for ${job.title} at ${job.company}.`,
      link: '/opportunities',
    });

    const populated = await Opportunity.findById(job._id)
      .populate('postedBy', 'name avatar headline company institution verificationStatus')
      .populate('applicants.user', 'name email avatar headline institution batchYear verificationStatus')
      .populate('referralRequests.user', 'name email avatar headline institution batchYear verificationStatus');

    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/opportunities/:id/referral/:reqId - Accept, decline, or update referral status
router.put('/:id/referral/:reqId', protect, async (req, res) => {
  try {
    const { status, referrerNote } = req.body;
    if (!['pending', 'accepted', 'declined', 'interviewing', 'hired'].includes(status)) {
      return res.status(400).json({ message: 'Invalid referral status' });
    }

    const job = await Opportunity.findById(req.params.id);
    if (!job) return res.status(404).json({ message: 'Opportunity not found' });
    if (job.postedBy.toString() !== req.user._id.toString() && req.user.role !== 'super_admin') {
      return res.status(403).json({ message: 'Only the poster can update referral requests' });
    }

    const reqItem = job.referralRequests.id(req.params.reqId);
    if (!reqItem) return res.status(404).json({ message: 'Referral request not found' });

    reqItem.status = status;
    if (referrerNote !== undefined) reqItem.referrerNote = String(referrerNote).trim();
    reqItem.updatedAt = new Date();
    await job.save();

    await createNotification({
      recipient: reqItem.user,
      sender: req.user._id,
      type: 'referral_update',
      title: `Referral ${status}`,
      message: `${req.user.name} updated your referral for ${job.title} at ${job.company} to "${status}".`,
      link: '/opportunities',
    });

    const populated = await Opportunity.findById(job._id)
      .populate('postedBy', 'name avatar headline company institution verificationStatus')
      .populate('applicants.user', 'name email avatar headline institution batchYear verificationStatus')
      .populate('referralRequests.user', 'name email avatar headline institution batchYear verificationStatus');

    res.json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/opportunities/:id
router.delete('/:id', protect, async (req, res) => {
  try {
    const job = await Opportunity.findById(req.params.id);
    if (!job) return res.status(404).json({ message: 'Opportunity not found' });

    if (job.postedBy.toString() !== req.user._id.toString() && req.user.role !== 'super_admin') {
      return res.status(403).json({ message: 'Forbidden' });
    }
    await job.deleteOne();
    res.json({ message: 'Opportunity deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
