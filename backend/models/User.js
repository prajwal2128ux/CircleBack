const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6 },
    role: {
      type: String,
      enum: ['user', 'community_admin', 'super_admin'],
      default: 'user',
    },
    isActive: { type: Boolean, default: true },
    avatar: { type: String, default: '' },
    banner: { type: String, default: '' },
    headline: { type: String, default: '' },
    bio: { type: String, default: '' },
    institution: { type: String, default: '', trim: true },
    institutionType: {
      type: String,
      enum: ['School', 'College', 'University', 'Workplace', ''],
      default: 'College',
    },
    batchYear: { type: String, default: '', trim: true },
    department: { type: String, default: '', trim: true },
    company: { type: String, default: '', trim: true },
    jobTitle: { type: String, default: '', trim: true },
    location: { type: String, default: '', trim: true },
    city: { type: String, default: '', trim: true },
    country: { type: String, default: '', trim: true },
    latitude: { type: Number, default: null },
    longitude: { type: Number, default: null },
    showOnMap: { type: Boolean, default: true },
    verificationStatus: {
      type: String,
      enum: ['unverified', 'pending', 'verified', 'rejected'],
      default: 'unverified',
    },
    institutionalEmail: { type: String, default: '', trim: true },
    institutionalEmailVerified: { type: Boolean, default: false },
    verifiedAt: { type: Date, default: null },
    skills: [{ type: String, trim: true }],
    education: [
      {
        school: String,
        degree: String,
        field: String,
        startYear: String,
        endYear: String,
      },
    ],
    experience: [
      {
        company: String,
        title: String,
        location: String,
        period: String,
        description: String,
      },
    ],
  },
  { timestamps: true }
);

userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

userSchema.methods.matchPassword = function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
