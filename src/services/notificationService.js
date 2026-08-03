const Notification = require('../models/Notification');
const User = require('../models/User');
const { sendEmail } = require('./emailService');
const { sendSMS } = require('./smsService');
const { sendWhatsAppText } = require('./whatsappService');
const { sendPushNotification } = require('./pushNotificationService');

const createNotification = async (userId, { title, message, type, channel = 'in_app', data = {} }, io) => {
  const notification = await Notification.create({
    user: userId,
    title,
    message,
    type,
    channel,
    data,
    deliveryStatus: 'sent',
  });

  if (io) {
    io.to(userId.toString()).emit('notification', notification);
  }

  return notification;
};

const sendMultiChannelNotification = async (userId, { title, message, type, data = {} }, io) => {
  const user = await User.findById(userId);
  if (!user) return;

  await createNotification(userId, { title, message, type, channel: 'in_app', data }, io);

  const prefs = user.preferences?.notifications || {};

  if (prefs.email && user.email) {
    try {
      await sendEmail({
        to: user.email,
        subject: title,
        html: `<div style="font-family: Arial, sans-serif;"><h3>${title}</h3><p>${message}</p></div>`,
      });
    } catch (err) {
      console.error('Email notification failed:', err.message);
    }
  }

  if (prefs.sms && user.phone) {
    try {
      await sendSMS(user.phone, `${title}: ${message}`);
    } catch (err) {
      console.error('SMS notification failed:', err.message);
    }
  }

  if (prefs.whatsapp && user.phone) {
    try {
      await sendWhatsAppText(user.phone, `*${title}*\n${message}`);
    } catch (err) {
      console.error('WhatsApp notification failed:', err.message);
    }
  }

  if (prefs.push && user.fcmTokens?.length) {
    try {
      for (const token of user.fcmTokens) {
        await sendPushNotification(token, title, message, data);
      }
    } catch (err) {
      console.error('Push notification failed:', err.message);
    }
  }
};

module.exports = { createNotification, sendMultiChannelNotification };
