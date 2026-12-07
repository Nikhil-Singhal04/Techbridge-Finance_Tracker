import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { KeyRound, Mail, AlertCircle, CheckCircle2, ArrowLeft } from 'lucide-react';
import client from '../api/client';
import Spinner from '../components/Spinner';
import { extractApiError } from '../utils/password';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setResult(null);

    if (!email.trim()) {
      setError('Please enter your registered email address.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await client.post('/auth/forgot-password', { email: email.trim() });
      setResult({
        message: res.data?.message,
        emailConfigured: res.data?.data?.emailConfigured,
        devResetUrl: res.data?.data?.devResetUrl || '',
      });
    } catch (err) {
      setError(extractApiError(err, 'Unable to process password reset request.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <div className="auth-logo">
            <KeyRound size={30} />
          </div>
          <h2>Forgot Password</h2>
          <p className="auth-subtitle">
            Enter your email address to receive a password reset link
          </p>
        </div>

        {error && (
          <div className="alert alert-error">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        {result && (
          <div className="alert alert-success" style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <CheckCircle2 size={18} />
              <span>{result.message}</span>
            </div>
            {result.devResetUrl && (
              <a
                href={result.devResetUrl}
                style={{ fontSize: '0.82rem', wordBreak: 'break-all', textDecoration: 'underline' }}
              >
                Development Reset Link (click to open)
              </a>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label htmlFor="forgot-email">Email Address</label>
            <input
              id="forgot-email"
              type="email"
              className="input-field"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isSubmitting}
              required
              autoFocus
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-block"
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <Spinner size="small" text="Sending..." />
            ) : (
              <>
                <Mail size={18} />
                <span>Send Reset Link</span>
              </>
            )}
          </button>

          {isSubmitting && (
            <p style={{ textAlign: 'center', fontSize: '0.8rem', color: '#94a3b8', marginTop: '0.25rem' }}>
              Connecting to cloud server (free tier cold start may take 20–40s)...
            </p>
          )}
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

export default ForgotPassword;
