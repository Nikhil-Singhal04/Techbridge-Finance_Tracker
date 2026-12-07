const authService = require('../services/auth.service');

/**
 * Handle user registration
 */
const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    const result = await authService.registerUser({ name, email, password });

    res.status(201).json({
      success: true,
      data: {
        token: result.token,
        user: result.user,
      },
      message: 'User registered successfully',
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Handle user login
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const result = await authService.loginUser({ email, password });

    res.status(200).json({
      success: true,
      data: {
        token: result.token,
        user: result.user,
      },
      message: 'Login successful',
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Get current authenticated user
 */
const getMe = async (req, res, next) => {
  try {
    const user = await authService.getCurrentUser(req.user.id);

    res.status(200).json({
      success: true,
      data: {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          created_at: user.created_at,
        },
      },
      message: 'Current user fetched successfully',
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Handle forgot-password request
 */
const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    const origin = req.get('origin') || '';
    const result = await authService.requestPasswordReset({ email, origin });

    res.status(200).json({
      success: true,
      data: result,
      message: result.emailConfigured
        ? 'If an account exists for that email, a password reset link has been sent.'
        : 'Email delivery is not configured on this server. Contact an administrator to generate a reset link.',
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Handle password reset using token
 */
const resetPassword = async (req, res, next) => {
  try {
    const { token, newPassword } = req.body;
    await authService.resetPasswordWithToken({ token, newPassword });

    res.status(200).json({
      success: true,
      message: 'Your password has been reset successfully. You can now sign in.',
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Handle password change for logged-in user
 */
const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    await authService.changeUserPassword({
      userId: req.user.id,
      currentPassword,
      newPassword,
    });

    res.status(200).json({
      success: true,
      message: 'Password updated successfully.',
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  register,
  login,
  getMe,
  forgotPassword,
  resetPassword,
  changePassword,
};
