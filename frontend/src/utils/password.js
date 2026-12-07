/**
 * Validate password complexity matching backend rules
 */
export const validateStrongPassword = (password, confirmPassword) => {
  if (!password || password.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  if (!/^(?=.*[A-Za-z])(?=.*\d)/.test(password)) {
    return 'Password must contain at least one letter and one number.';
  }
  if (confirmPassword !== undefined && password !== confirmPassword) {
    return 'Passwords do not match.';
  }
  return '';
};

/**
 * Extract a readable message from an Axios error response
 */
export const extractApiError = (err, fallback = 'Something went wrong. Please try again.') => {
  return (
    err?.friendlyMessage ||
    err?.response?.data?.error?.message ||
    err?.message ||
    fallback
  );
};
