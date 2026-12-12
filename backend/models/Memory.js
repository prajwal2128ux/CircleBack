const mongoose = require('mongoose');

const memorySchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true },
    caption: { type: String, required: true },
    imageUrl: { type: String, default: '' },
    institution: { type: String, default: '', trim: true },
    yearTag: { type: String, default: '', trim: true },
    location: { type: String, default: '', trim: true },
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    comments: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        text: { type: String, required: true },
        createdAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Memory', memorySchema);
