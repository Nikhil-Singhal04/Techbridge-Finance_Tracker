const { validationResult, body } = require('express-validator');
const AppError = require('../utils/AppError');

/**
 * Middleware to check validation results and format error response
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const firstError = errors.array()[0];
    return next(new AppError(firstError.msg, 400, 'VALIDATION_ERROR'));
  }
  next();
};

/**
 * Shared strong password validator rule builder
 */
const passwordRules = (fieldName = 'password', label = 'Password') => [
  body(fieldName)
    .isLength({ min: 8 })
    .withMessage(`${label} must be at least 8 characters long`)
    .matches(/^(?=.*[A-Za-z])(?=.*\d)/)
    .withMessage(`${label} must contain at least one letter and one number`),
];

/**
 * Validation rules for user registration
 * - name: 2-50 chars
 * - email: valid email format
 * - password: min 8 chars with at least one letter and one number
 */
const registerValidation = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Name must be between 2 and 50 characters'),
  body('email')
    .trim()
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),
  ...passwordRules('password', 'Password'),
  validate,
];

/**
 * Validation rules for user login
 */
const loginValidation = [
  body('email')
    .trim()
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),
  body('password')
    .notEmpty()
    .withMessage('Password is required'),
  validate,
];

/**
 * Validation rules for forgot-password request
 */
const forgotPasswordValidation = [
  body('email')
    .trim()
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),
  validate,
];

/**
 * Validation rules for resetting password via token
 */
const resetPasswordValidation = [
  body('token')
    .trim()
    .notEmpty()
    .withMessage('Reset token is required'),
  ...passwordRules('newPassword', 'New password'),
  validate,
];

/**
 * Validation rules for authenticated password change
 */
const changePasswordValidation = [
  body('currentPassword')
    .notEmpty()
    .withMessage('Current password is required'),
  ...passwordRules('newPassword', 'New password'),
  validate,
];

module.exports = {
  validate,
  registerValidation,
  loginValidation,
  forgotPasswordValidation,
  resetPasswordValidation,
  changePasswordValidation,
};
