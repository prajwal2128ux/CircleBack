const mongoose = require('mongoose');

const reunionWallPostSchema = new mongoose.Schema(
  {
    reunion: { type: mongoose.Schema.Types.ObjectId, ref: 'Reunion', required: true },
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    caption: { type: String, default: '', trim: true },
    mediaUrl: { type: String, default: '' },
    mediaType: {
      type: String,
      enum: ['image', 'video', 'text'],
      default: 'text',
    },
    reactions: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        emoji: {
          type: String,
          enum: ['heart', 'celebrate', 'clap', 'laugh'],
          default: 'heart',
        },
      },
    ],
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

module.exports = mongoose.model('ReunionWallPost', reunionWallPostSchema);
