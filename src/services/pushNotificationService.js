const { admin } = require('../config/firebase');

const sendPushNotification = async (fcmToken, title, body, data = {}) => {
  const message = {
    notification: { title, body },
    data: Object.fromEntries(Object.entries(data).map(([k, v]) => [k, String(v)])),
    token: fcmToken,
  };

  const response = await admin.messaging().send(message);
  return response;
};

const sendPushToMultiple = async (fcmTokens, title, body, data = {}) => {
  if (!fcmTokens.length) return;
  const message = {
    notification: { title, body },
    data: Object.fromEntries(Object.entries(data).map(([k, v]) => [k, String(v)])),
    tokens: fcmTokens,
  };

  const response = await admin.messaging().sendEachForMulticast(message);
  return response;
};

module.exports = { sendPushNotification, sendPushToMultiple };
