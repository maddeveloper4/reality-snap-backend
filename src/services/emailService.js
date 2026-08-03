const sgMail = require('@sendgrid/mail');

sgMail.setApiKey(process.env.SENDGRID_API_KEY);

const sendEmail = async ({ to, subject, html, text }) => {
  const msg = {
    to,
    from: { email: process.env.SENDGRID_FROM_EMAIL, name: process.env.SENDGRID_FROM_NAME },
    subject,
    html,
    text: text || html.replace(/<[^>]*>/g, ''),
  };

  await sgMail.send(msg);
};

const sendOTPEmail = async (email, otp) => {
  await sendEmail({
    to: email,
    subject: 'Your Verification Code - Real Estate Marketplace',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #1a365d;">Email Verification</h2>
        <p>Your verification code is:</p>
        <div style="background: #f0f4f8; padding: 20px; text-align: center; border-radius: 8px; margin: 20px 0;">
          <span style="font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #2563eb;">${otp}</span>
        </div>
        <p>This code expires in 10 minutes.</p>
        <p style="color: #6b7280; font-size: 12px;">If you didn't request this, please ignore this email.</p>
      </div>
    `,
  });
};

const sendInquiryNotification = async (sellerEmail, buyerName, propertyTitle) => {
  await sendEmail({
    to: sellerEmail,
    subject: `New Inquiry for "${propertyTitle}"`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #1a365d;">New Property Inquiry</h2>
        <p><strong>${buyerName}</strong> has expressed interest in your property: <strong>${propertyTitle}</strong></p>
        <p>Log in to your dashboard to view the inquiry and respond.</p>
        <a href="${process.env.FRONTEND_URL}/dashboard/leads" style="display: inline-block; background: #2563eb; color: white; padding: 12px 24px; border-radius: 6px; text-decoration: none;">View Inquiry</a>
      </div>
    `,
  });
};

const sendWelcomeEmail = async (email, name) => {
  await sendEmail({
    to: email,
    subject: 'Welcome to Real Estate Marketplace!',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #1a365d;">Welcome, ${name}!</h2>
        <p>Thank you for joining Real Estate Marketplace. Start exploring properties, connecting with agents, and finding your dream home.</p>
        <a href="${process.env.FRONTEND_URL}" style="display: inline-block; background: #2563eb; color: white; padding: 12px 24px; border-radius: 6px; text-decoration: none;">Explore Properties</a>
      </div>
    `,
  });
};

const sendListingExpiryReminder = async (email, propertyTitle, expiryDate) => {
  await sendEmail({
    to: email,
    subject: `Listing Expiring Soon: "${propertyTitle}"`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #1a365d;">Listing Expiry Reminder</h2>
        <p>Your property listing "<strong>${propertyTitle}</strong>" will expire on <strong>${new Date(expiryDate).toLocaleDateString()}</strong>.</p>
        <p>Renew or upgrade your listing to keep it visible.</p>
        <a href="${process.env.FRONTEND_URL}/dashboard/listings" style="display: inline-block; background: #2563eb; color: white; padding: 12px 24px; border-radius: 6px; text-decoration: none;">Manage Listings</a>
      </div>
    `,
  });
};

module.exports = {
  sendEmail,
  sendOTPEmail,
  sendInquiryNotification,
  sendWelcomeEmail,
  sendListingExpiryReminder,
};
