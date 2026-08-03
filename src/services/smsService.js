const twilio = require('twilio');

let client = null;
const getClient = () => {
  if (client) return client;
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  if (!sid || !sid.startsWith('AC') || !token) {
    throw new Error('Twilio is not configured: set a valid TWILIO_ACCOUNT_SID (starts with "AC") and TWILIO_AUTH_TOKEN');
  }
  client = twilio(sid, token);
  return client;
};

const sendSMS = async (to, body) => {
  const message = await getClient().messages.create({
    body,
    from: process.env.TWILIO_PHONE_NUMBER,
    to,
  });
  return message.sid;
};

const sendOTPSMS = async (phone, otp) => {
  return sendSMS(phone, `Your Real Estate Marketplace verification code is: ${otp}. Valid for 10 minutes.`);
};

module.exports = { sendSMS, sendOTPSMS };
