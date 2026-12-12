const mongoose = require('mongoose');

const thenNowSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    thenImage: { type: String, required: true },
    nowImage: { type: String, required: true },
    thenYear: { type: String, default: '', trim: true },
    nowYear: { type: String, default: '', trim: true },
    caption: { type: String, required: true, trim: true },
    institution: { type: String, default: '', trim: true },
    tags: [{ type: String, trim: true }],
    taggedUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    comments: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        text: { type: String, required: true, trim: true },
        createdAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model('ThenNow', thenNowSchema);
