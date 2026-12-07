const nodemailer = require('nodemailer');
const config = require('../config');

/**
 * Check whether SMTP credentials are configured
 */
const isSmtpConfigured = () => {
  return Boolean(config.smtp.host && config.smtp.user && config.smtp.pass);
};

/**
 * Build frontend password reset URL matching the current deployment origin
 */
const buildResetUrl = (rawToken, requestOrigin = '') => {
  let baseUrl = config.clientUrl || 'http://localhost:5173';

  if (requestOrigin && (requestOrigin.includes('github.io') || requestOrigin.includes('localhost'))) {
    baseUrl = requestOrigin;
  }

  baseUrl = baseUrl.replace(/\/$/, '');

  // GitHub Pages serves this project under the repository subpath
  if (baseUrl.includes('nikhil-singhal04.github.io') && !baseUrl.includes('/Techbridge-Finance_Tracker')) {
    baseUrl = `${baseUrl}/Techbridge-Finance_Tracker`;
  }

  return `${baseUrl}/reset-password?token=${encodeURIComponent(rawToken)}`;
};

/**
 * Send password reset email via configured SMTP transport
 */
const sendPasswordResetEmail = async ({ to, name, resetUrl }) => {
  if (!isSmtpConfigured()) {
    return false;
  }

  const transporter = nodemailer.createTransport({
    host: config.smtp.host,
    port: config.smtp.port,
    secure: config.smtp.secure,
    auth: {
      user: config.smtp.user,
      pass: config.smtp.pass,
    },
  });

  await transporter.sendMail({
    from: config.smtp.from,
    to,
    subject: 'Reset your Personal Finance Tracker password',
    text: `Hi ${name},\n\nWe received a request to reset your Personal Finance Tracker password.\n\nUse this link within 15 minutes to set a new password:\n${resetUrl}\n\nIf you did not request this, you can safely ignore this email.`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; color: #0f172a;">
        <h2>Reset Your Password</h2>
        <p>Hi ${name},</p>
        <p>We received a request to reset your <strong>Personal Finance Tracker</strong> password.</p>
        <p style="margin: 24px 0;">
          <a href="${resetUrl}" style="background-color: #2563eb; color: #ffffff; padding: 12px 20px; border-radius: 6px; text-decoration: none; font-weight: 600;">
            Reset Password
          </a>
        </p>
        <p style="font-size: 13px; color: #475569;">This link expires in 15 minutes. If you did not request a password reset, you can safely ignore this email.</p>
      </div>
    `,
  });

  return true;
};

module.exports = {
  isSmtpConfigured,
  buildResetUrl,
  sendPasswordResetEmail,
};
