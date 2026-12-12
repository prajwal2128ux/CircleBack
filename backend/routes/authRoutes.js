const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = express.Router();

const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });

const sanitizeUser = (user) => {
  const obj = user.toObject ? user.toObject() : { ...user };
  delete obj.password;
  return obj;
};

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      institution,
      institutionType,
      batchYear,
      department,
      company,
      jobTitle,
      location,
      role,
    } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(409).json({ message: 'Email is already registered' });
    }

    // Allow user or community_admin registration; super_admin only via seed or super_admin promotion
    const allowedRole = role === 'community_admin' ? 'community_admin' : 'user';

    const user = await User.create({
      name,
      email,
      password,
      role: allowedRole,
      institution: institution || '',
      institutionType: institutionType || 'College',
      batchYear: batchYear || '',
      department: department || '',
      company: company || '',
      jobTitle: jobTitle || '',
      location: location || '',
      headline: jobTitle && company ? `${jobTitle} at ${company}` : institution ? `Alumni of ${institution}` : '',
    });

    res.status(201).json({
      token: generateToken(user._id),
      user: sanitizeUser(user),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    if (!user.isActive) {
      return res.status(403).json({ message: 'Your account is suspended. Contact Super Admin.' });
    }

    res.json({
      token: generateToken(user._id),
      user: sanitizeUser(user),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/auth/me
router.get('/me', protect, async (req, res) => {
  res.json(req.user);
});

// PUT /api/auth/profile
router.put(
  '/profile',
  protect,
  upload.fields([
    { name: 'avatarFile', maxCount: 1 },
    { name: 'bannerFile', maxCount: 1 },
  ]),
  async (req, res) => {
    try {
      const user = await User.findById(req.user._id);
      if (!user) return res.status(404).json({ message: 'User not found' });

      const fields = [
        'name',
        'headline',
        'bio',
        'institution',
        'institutionType',
        'batchYear',
        'department',
        'company',
        'jobTitle',
        'location',
        'city',
        'country',
        'avatar',
        'banner',
      ];
      fields.forEach((f) => {
        if (req.body[f] !== undefined) user[f] = req.body[f];
      });
      if (req.body.removeAvatar === 'true' || req.body.removeAvatar === true) {
        user.avatar = '';
      }
      if (req.body.removeBanner === 'true' || req.body.removeBanner === true) {
        user.banner = '';
      }

      if (req.files?.avatarFile?.[0]) {
        user.avatar = `/uploads/${req.files.avatarFile[0].filename}`;
      }
      if (req.files?.bannerFile?.[0]) {
        user.banner = `/uploads/${req.files.bannerFile[0].filename}`;
      }
    if (req.body.latitude !== undefined) {
      if (req.body.latitude === '' || req.body.latitude === null || req.body.latitude === 'null') {
        user.latitude = null;
      } else {
        const lat = Number(req.body.latitude);
        if (!Number.isNaN(lat)) user.latitude = lat;
      }
    }
    if (req.body.longitude !== undefined) {
      if (req.body.longitude === '' || req.body.longitude === null || req.body.longitude === 'null') {
        user.longitude = null;
      } else {
        const lng = Number(req.body.longitude);
        if (!Number.isNaN(lng)) user.longitude = lng;
      }
    }
    if (req.body.showOnMap !== undefined) {
      user.showOnMap = req.body.showOnMap === true || req.body.showOnMap === 'true';
    }

    if (req.body.skills !== undefined) {
      user.skills = Array.isArray(req.body.skills)
        ? req.body.skills
        : String(req.body.skills)
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
    }
    if (req.body.education !== undefined) {
      user.education =
        typeof req.body.education === 'string'
          ? JSON.parse(req.body.education)
          : req.body.education;
    }
    if (req.body.experience !== undefined) {
      user.experience =
        typeof req.body.experience === 'string'
          ? JSON.parse(req.body.experience)
          : req.body.experience;
    }

    await user.save();
    res.json(sanitizeUser(user));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/auth/password
router.put('/password', protect, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword || newPassword.length < 6) {
      return res.status(400).json({ message: 'Valid current and new password (min 6 chars) required' });
    }
    const user = await User.findById(req.user._id);
    if (!(await user.matchPassword(currentPassword))) {
      return res.status(400).json({ message: 'Current password is incorrect' });
    }
    user.password = newPassword;
    await user.save();
    res.json({ message: 'Password updated successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
