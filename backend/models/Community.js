const mongoose = require('mongoose');

const communitySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    institution: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['School', 'College', 'University', 'Workplace', 'Interest'],
      default: 'College',
    },
    batchRange: { type: String, default: 'All Batches' },
    description: { type: String, required: true },
    coverImage: { type: String, default: '' },
    admin: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    members: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    isApproved: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Community', communitySchema);
