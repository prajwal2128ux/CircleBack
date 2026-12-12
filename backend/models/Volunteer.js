const mongoose = require('mongoose');

const volunteerSchema = new mongoose.Schema(
  {
    organizer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true },
    cause: {
      type: String,
      enum: ['Education', 'Environment', 'Healthcare', 'Community', 'Mentorship', 'Other'],
      default: 'Community',
    },
    organization: { type: String, default: '', trim: true },
    location: { type: String, required: true, trim: true },
    date: { type: Date, required: true },
    spotsNeeded: { type: Number, default: 20 },
    description: { type: String, required: true },
    volunteers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Volunteer', volunteerSchema);
