const mongoose = require('mongoose');

const verificationRequestSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    institution: { type: String, required: true, trim: true },
    batchYear: { type: String, required: true, trim: true },
    department: { type: String, default: '', trim: true },
    rollNumber: { type: String, default: '', trim: true },
    institutionalEmail: { type: String, default: '', trim: true, lowercase: true },
    emailVerificationCode: { type: String, default: '' },
    emailVerified: { type: Boolean, default: false },
    documentNote: { type: String, default: '', trim: true },
    documentUrl: { type: String, default: '' },
    status: {
      type: String,
      enum: ['pending', 'verified', 'rejected'],
      default: 'pending',
    },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    reviewNote: { type: String, default: '', trim: true },
    reviewedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('VerificationRequest', verificationRequestSchema);
