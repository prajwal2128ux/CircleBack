const mongoose = require('mongoose');

const mentorProfileSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    expertise: [{ type: String, trim: true }],
    industries: [{ type: String, trim: true }],
    yearsExperience: { type: Number, default: 2, min: 0 },
    availability: {
      type: String,
      enum: ['Weekly', 'Bi-weekly', 'Monthly', 'Open'],
      default: 'Bi-weekly',
    },
    bio: { type: String, required: true, trim: true },
    maxMentees: { type: Number, default: 5, min: 1 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('MentorProfile', mentorProfileSchema);
