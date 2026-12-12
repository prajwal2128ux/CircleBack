const express = require('express');
const VerificationRequest = require('../models/VerificationRequest');
const User = require('../models/User');
const { protect, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { createNotification } = require('../utils/notify');

const router = express.Router();

// GET /api/verification/me - Current user's verification status and latest request
router.get('/me', protect, async (req, res) => {
  try {
    const latestRequest = await VerificationRequest.findOne({ user: req.user._id })
      .populate('reviewedBy', 'name role')
      .sort({ createdAt: -1 });

    res.json({
      verificationStatus: req.user.verificationStatus || 'unverified',
      institutionalEmail: req.user.institutionalEmail || '',
      institutionalEmailVerified: Boolean(req.user.institutionalEmailVerified),
      verifiedAt: req.user.verifiedAt || null,
      latestRequest: latestRequest
        ? {
            ...latestRequest.toObject(),
            // Hide raw code once verified; expose demoCode only while unverified for local testing
            demoCode: !latestRequest.emailVerified ? latestRequest.emailVerificationCode : undefined,
            emailVerificationCode: undefined,
          }
        : null,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/verification/submit - Submit alumni details for verification
router.post('/submit', protect, upload.single('document'), async (req, res) => {
  try {
    const { institution, batchYear, department, rollNumber, institutionalEmail, documentNote } = req.body;
    if (!institution || !batchYear) {
      return res.status(400).json({ message: 'Institution and batch year are required' });
    }

    const code = institutionalEmail ? String(Math.floor(100000 + Math.random() * 900000)) : '';
    const request = await VerificationRequest.create({
      user: req.user._id,
      institution: String(institution).trim(),
      batchYear: String(batchYear).trim(),
      department: String(department || '').trim(),
      rollNumber: String(rollNumber || '').trim(),
      institutionalEmail: String(institutionalEmail || '').trim().toLowerCase(),
      emailVerificationCode: code,
      emailVerified: false,
      documentNote: String(documentNote || '').trim(),
      documentUrl: req.file ? `/uploads/${req.file.filename}` : '',
      status: 'pending',
    });

    await User.findByIdAndUpdate(req.user._id, {
      verificationStatus: 'pending',
      institutionalEmail: request.institutionalEmail,
      institutionalEmailVerified: false,
    });

    const admins = await User.find({ role: { $in: ['community_admin', 'super_admin'] }, isActive: true }).select('_id');
    for (const admin of admins) {
      await createNotification({
        recipient: admin._id,
        sender: req.user._id,
        type: 'verification_submitted',
        title: 'New Alumni Verification Request',
        message: `${req.user.name} submitted verification for ${request.institution} (${request.batchYear}).`,
        link: '/super-admin',
      });
    }

    res.status(201).json({
      request: {
        ...request.toObject(),
        demoCode: code || undefined,
        emailVerificationCode: undefined,
      },
      verificationStatus: 'pending',
      message: institutionalEmail
        ? 'Verification submitted. Enter the 6-digit institutional email code to verify your email.'
        : 'Verification submitted for admin review.',
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/verification/verify-email - Verify 6-digit institutional email code
router.post('/verify-email', protect, async (req, res) => {
  try {
    const { code } = req.body;
    if (!code) return res.status(400).json({ message: 'Verification code is required' });

    const request = await VerificationRequest.findOne({ user: req.user._id }).sort({ createdAt: -1 });
    if (!request || !request.institutionalEmail) {
      return res.status(404).json({ message: 'No institutional email verification pending' });
    }
    if (request.emailVerificationCode !== String(code).trim()) {
      return res.status(400).json({ message: 'Invalid verification code' });
    }

    request.emailVerified = true;
    await request.save();

    await User.findByIdAndUpdate(req.user._id, {
      institutionalEmail: request.institutionalEmail,
      institutionalEmailVerified: true,
    });

    res.json({ message: 'Institutional email verified successfully', emailVerified: true });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/verification/requests - Admin list of verification requests
router.get('/requests', protect, authorize('community_admin', 'super_admin'), async (req, res) => {
  try {
    const { status } = req.query;
    const filter = status && status !== 'all' ? { status } : {};
    const requests = await VerificationRequest.find(filter)
      .select('-emailVerificationCode')
      .populate('user', 'name email avatar institution batchYear department verificationStatus')
      .populate('reviewedBy', 'name role')
      .sort({ createdAt: -1 });

    res.json(requests);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/verification/requests/:id/review - Admin approve or reject
router.put(
  '/requests/:id/review',
  protect,
  authorize('community_admin', 'super_admin'),
  async (req, res) => {
    try {
      const { status, reviewNote } = req.body;
      if (!['verified', 'rejected'].includes(status)) {
        return res.status(400).json({ message: 'Status must be verified or rejected' });
      }

      const request = await VerificationRequest.findById(req.params.id);
      if (!request) return res.status(404).json({ message: 'Verification request not found' });

      request.status = status;
      request.reviewedBy = req.user._id;
      request.reviewNote = String(reviewNote || '').trim();
      request.reviewedAt = new Date();
      await request.save();

      await User.findByIdAndUpdate(request.user, {
        verificationStatus: status,
        verifiedAt: status === 'verified' ? new Date() : null,
      });

      await createNotification({
        recipient: request.user,
        sender: req.user._id,
        type: 'verification_review',
        title: status === 'verified' ? 'Alumni Profile Verified' : 'Verification Rejected',
        message:
          status === 'verified'
            ? `Your alumni status at ${request.institution} has been verified.`
            : `Your verification request was rejected.${request.reviewNote ? ` Note: ${request.reviewNote}` : ''}`,
        link: '/verification',
      });

      const populated = await VerificationRequest.findById(request._id)
        .select('-emailVerificationCode')
        .populate('user', 'name email avatar institution batchYear department verificationStatus')
        .populate('reviewedBy', 'name role');

      res.json(populated);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  }
);

module.exports = router;
