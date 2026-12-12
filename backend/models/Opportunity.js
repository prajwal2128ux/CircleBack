const mongoose = require('mongoose');

const opportunitySchema = new mongoose.Schema(
  {
    postedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true },
    company: { type: String, required: true, trim: true },
    location: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ['Full-time', 'Internship', 'Part-time', 'Contract', 'Remote'],
      default: 'Full-time',
    },
    salaryRange: { type: String, default: '' },
    description: { type: String, required: true },
    skillsRequired: [{ type: String, trim: true }],
    applyLink: { type: String, default: '' },
    deadline: { type: Date },
    offersReferral: { type: Boolean, default: true },
    companyWebsite: { type: String, default: '', trim: true },
    companySize: { type: String, default: '', trim: true },
    referralNote: { type: String, default: '' },
    applicants: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        note: { type: String, default: '' },
        resumeUrl: { type: String, default: '' },
        status: {
          type: String,
          enum: ['submitted', 'reviewing', 'shortlisted', 'rejected'],
          default: 'submitted',
        },
        appliedAt: { type: Date, default: Date.now },
      },
    ],
    referralRequests: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        message: { type: String, default: '' },
        resumeUrl: { type: String, default: '' },
        portfolioUrl: { type: String, default: '' },
        status: {
          type: String,
          enum: ['pending', 'accepted', 'declined', 'interviewing', 'hired'],
          default: 'pending',
        },
        referrerNote: { type: String, default: '' },
        requestedAt: { type: Date, default: Date.now },
        updatedAt: { type: Date, default: Date.now },
      },
    ],
    isOpen: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Opportunity', opportunitySchema);
