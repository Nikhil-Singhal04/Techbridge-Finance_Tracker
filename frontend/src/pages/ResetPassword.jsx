import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ShieldCheck, Lock, AlertCircle, CheckCircle2, ArrowLeft } from 'lucide-react';
import client from '../api/client';
import Spinner from '../components/Spinner';
import { validateStrongPassword, extractApiError } from '../utils/password';

const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const initialToken = searchParams.get('token') || '';

  const [token, setToken] = useState(initialToken);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!token.trim()) {
      setError('Reset token is missing. Please open the full reset link.');
      return;
    }

    const validationError = validateStrongPassword(newPassword, confirmPassword);
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await client.post('/auth/reset-password', {
        token: token.trim(),
        newPassword,
      });
      setSuccessMsg(
        res.data?.message || 'Your password has been reset successfully. You can now sign in.'
      );
      setTimeout(() => navigate('/login', { replace: true }), 2000);
    } catch (err) {
      setError(extractApiError(err, 'Failed to reset password. The link may have expired.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <div className="auth-logo">
            <ShieldCheck size={30} />
          </div>
          <h2>Reset Password</h2>
          <p className="auth-subtitle">Choose a strong new password for your account</p>
        </div>

        {error && (
          <div className="alert alert-error">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="alert alert-success">
            <CheckCircle2 size={18} />
            <span>{successMsg} Redirecting to login...</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form">
          {!initialToken && (
            <div className="form-group">
              <label htmlFor="reset-token">Reset Token</label>
              <input
                id="reset-token"
                type="text"
                className="input-field"
                placeholder="Paste your reset token"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                disabled={isSubmitting || Boolean(successMsg)}
                required
              />
            </div>
          )}

          <div className="form-group">
            <label htmlFor="new-password">New Password (min 8 chars, letter + number)</label>
            <input
              id="new-password"
              type="password"
              className="input-field"
              placeholder="••••••••"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              disabled={isSubmitting || Boolean(successMsg)}
              required
              autoFocus={Boolean(initialToken)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="confirm-new-password">Confirm New Password</label>
            <input
              id="confirm-new-password"
              type="password"
              className="input-field"
              placeholder="••••••••"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              disabled={isSubmitting || Boolean(successMsg)}
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-block"
            disabled={isSubmitting || Boolean(successMsg)}
          >
            {isSubmitting ? (
              <Spinner size="small" text="Updating..." />
            ) : (
              <>
                <Lock size={18} />
                <span>Update Password</span>
              </>
            )}
          </button>
        </form>

        <div className="auth-footer">
          <Link to="/login" className="auth-link" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
            <ArrowLeft size={15} />
            <span>Back to Sign In</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ResetPassword;
