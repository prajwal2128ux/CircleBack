const mongoose = require('mongoose');

const reunionSchema = new mongoose.Schema(
  {
    organizer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true },
    institution: { type: String, required: true, trim: true },
    batchYear: { type: String, default: 'All Batches', trim: true },
    date: { type: Date, required: true },
    time: { type: String, default: '18:00' },
    location: { type: String, required: true, trim: true },
    isVirtual: { type: Boolean, default: false },
    description: { type: String, required: true },
    coverImage: { type: String, default: '' },
    maxAttendees: { type: Number, default: 200 },
    rsvps: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        status: { type: String, enum: ['going', 'interested'], default: 'going' },
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Reunion', reunionSchema);
