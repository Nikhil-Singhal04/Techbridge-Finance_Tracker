const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { query } = require('../db/pool');
const config = require('../config');
const AppError = require('../utils/AppError');
const { isSmtpConfigured, buildResetUrl, sendPasswordResetEmail } = require('../utils/email');

/**
 * Generate signed JWT token containing id, email, and role
 */
const signToken = (user) => {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role,
    },
    config.jwt.secret,
    {
      expiresIn: config.jwt.expiresIn,
    }
  );
};

/**
 * Register a new user
 * Explicitly forces role to 'user' regardless of request payload
 */
const registerUser = async ({ name, email, password }) => {
  // Check if user already exists
  const existing = await query('SELECT id FROM users WHERE email = $1', [email]);
  if (existing.rows.length > 0) {
    throw new AppError('Email address is already registered.', 409, 'DUPLICATE_RESOURCE');
  }

  // Hash password with bcrypt (cost factor 10)
  const passwordHash = await bcrypt.hash(password, 10);

  // Insert user with default 'user' role
  const result = await query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, $2, $3, 'user')
     RETURNING id, name, email, role, created_at`,
    [name, email, passwordHash]
  );

  const newUser = result.rows[0];
  const token = signToken(newUser);

  return {
    user: newUser,
    token,
  };
};

/**
 * Login user
 * Prevents account enumeration by returning generic 'Invalid credentials'
 */
const loginUser = async ({ email, password }) => {
  const result = await query(
    'SELECT id, name, email, password_hash, role, created_at FROM users WHERE email = $1',
    [email]
  );

  if (result.rows.length === 0) {
    throw new AppError('Invalid credentials.', 401, 'INVALID_CREDENTIALS');
  }

  const user = result.rows[0];

  const isMatch = await bcrypt.compare(password, user.password_hash);
  if (!isMatch) {
    throw new AppError('Invalid credentials.', 401, 'INVALID_CREDENTIALS');
  }

  const token = signToken(user);

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
};

/**
 * Get current user profile by user id
 */
const getCurrentUser = async (userId) => {
  const result = await query(
    'SELECT id, name, email, role, created_at FROM users WHERE id = $1',
    [userId]
  );

  if (result.rows.length === 0) {
    throw new AppError('User not found.', 404, 'NOT_FOUND');
  }

  return result.rows[0];
};

/**
 * Create a single-use password reset token (15-minute expiry)
 * Stores only the SHA-256 hash in PostgreSQL
 */
const createPasswordResetToken = async (userId) => {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

  await query('DELETE FROM password_reset_tokens WHERE user_id = $1 OR expires_at <= NOW()', [
    userId,
  ]);
  await query(
    `INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
     VALUES ($1, $2, $3)`,
    [userId, tokenHash, expiresAt]
  );

  return rawToken;
};

/**
 * Request a password reset email / link for an account
 * Returns generic success metadata to prevent email enumeration
 */
const requestPasswordReset = async ({ email, origin }) => {
  const emailConfigured = isSmtpConfigured();
  const result = await query('SELECT id, name, email FROM users WHERE email = $1', [email]);

  if (result.rows.length === 0) {
    return { emailConfigured };
  }

  const user = result.rows[0];
  const rawToken = await createPasswordResetToken(user.id);
  const resetUrl = buildResetUrl(rawToken, origin);

  if (emailConfigured) {
    await sendPasswordResetEmail({
      to: user.email,
      name: user.name,
      resetUrl,
    });
  } else if (config.env !== 'production') {
    console.log(`[Password Reset] Dev reset link for ${user.email}: ${resetUrl}`);
  }

  return {
    emailConfigured,
    ...(config.env === 'development' ? { devResetUrl: resetUrl } : {}),
  };
};

/**
 * Reset password using a valid one-time reset token
 */
const resetPasswordWithToken = async ({ token, newPassword }) => {
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

  const result = await query(
    `SELECT user_id
     FROM password_reset_tokens
     WHERE token_hash = $1 AND expires_at > NOW()`,
    [tokenHash]
  );

  if (result.rows.length === 0) {
    throw new AppError('Invalid or expired password reset link.', 400, 'INVALID_RESET_TOKEN');
  }

  const { user_id: userId } = result.rows[0];
  const passwordHash = await bcrypt.hash(newPassword, 10);

  await query('UPDATE users SET password_hash = $1 WHERE id = $2', [passwordHash, userId]);
  await query('DELETE FROM password_reset_tokens WHERE user_id = $1', [userId]);

  return true;
};

/**
 * Change password for an authenticated user after verifying current password
 */
const changeUserPassword = async ({ userId, currentPassword, newPassword }) => {
  const result = await query('SELECT id, password_hash FROM users WHERE id = $1', [userId]);

  if (result.rows.length === 0) {
    throw new AppError('User not found.', 404, 'NOT_FOUND');
  }

  const user = result.rows[0];
  const isMatch = await bcrypt.compare(currentPassword, user.password_hash);
  if (!isMatch) {
    throw new AppError('Current password is incorrect.', 401, 'INVALID_CREDENTIALS');
  }

  if (currentPassword === newPassword) {
    throw new AppError(
      'New password must be different from your current password.',
      400,
      'VALIDATION_ERROR'
    );
  }

  const passwordHash = await bcrypt.hash(newPassword, 10);
  await query('UPDATE users SET password_hash = $1 WHERE id = $2', [passwordHash, userId]);
  await query('DELETE FROM password_reset_tokens WHERE user_id = $1', [userId]);

  return true;
};

module.exports = {
  registerUser,
  loginUser,
  getCurrentUser,
  signToken,
  createPasswordResetToken,
  requestPasswordReset,
  resetPasswordWithToken,
  changeUserPassword,
};
