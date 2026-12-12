const mongoose = require('mongoose');

const tripSchema = new mongoose.Schema(
  {
    organizer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true },
    destination: { type: String, required: true, trim: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    budgetEstimate: { type: String, default: '' },
    maxTravelers: { type: Number, default: 12 },
    description: { type: String, required: true },
    coverImage: { type: String, default: '' },
    itinerary: [
      {
        day: String,
        activity: String,
      },
    ],
    participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    discussions: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        text: { type: String, required: true },
        createdAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Trip', tripSchema);
