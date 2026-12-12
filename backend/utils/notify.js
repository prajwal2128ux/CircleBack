const Notification = require('../models/Notification');

let ioInstance = null;

const setIO = (io) => {
  ioInstance = io;
};

const createNotification = async ({ recipient, sender, type, title, message, link }) => {
  try {
    if (!recipient || (sender && recipient.toString() === sender.toString())) return null;
    const created = await Notification.create({
      recipient,
      sender: sender || undefined,
      type,
      title,
      message,
      link: link || '',
    });

    if (ioInstance) {
      const populated = await Notification.findById(created._id).populate('sender', 'name avatar');
      ioInstance.to(`user:${recipient.toString()}`).emit('notification:new', populated);
    }

    return created;
  } catch (err) {
    console.error('Notification error:', err.message);
    return null;
  }
};

module.exports = { createNotification, setIO };
