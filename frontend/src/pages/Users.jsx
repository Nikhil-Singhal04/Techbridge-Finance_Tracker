import React, { useState, useEffect } from 'react';
import client from '../api/client';
import { KeyRound, AlertCircle, CheckCircle2, Copy, Check } from 'lucide-react';
import Spinner from '../components/Spinner';
import { extractApiError } from '../utils/password';

const Users = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [generatingId, setGeneratingId] = useState(null);
  const [resetLinkInfo, setResetLinkInfo] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const res = await client.get('/users');
        if (res.data.success) {
          setUsers(res.data.data);
        }
      } catch (err) {
        setError(extractApiError(err, 'Failed to fetch users'));
      } finally {
        setLoading(false);
      }
    };
    fetchUsers();
  }, []);

  const handleGenerateResetLink = async (targetUser) => {
    setError('');
    setResetLinkInfo(null);
    setCopied(false);
    setGeneratingId(targetUser.id);

    try {
      const res = await client.post(`/users/${targetUser.id}/reset-link`);
      if (res.data.success) {
        setResetLinkInfo({
          email: targetUser.email,
          resetUrl: res.data.data.resetUrl,
          expiresInMinutes: res.data.data.expiresInMinutes,
        });
      }
    } catch (err) {
      setError(extractApiError(err, 'Failed to generate reset link'));
    } finally {
      setGeneratingId(null);
    }
  };

  const handleCopyLink = async () => {
    if (!resetLinkInfo?.resetUrl) return;
    try {
      await navigator.clipboard.writeText(resetLinkInfo.resetUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">User Management</h1>
          <p className="page-subtitle">Admin-only portal for role assignments, accounts, and password recovery.</p>
        </div>
      </div>

      {resetLinkInfo && (
        <div className="alert alert-success" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '0.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600 }}>
            <CheckCircle2 size={18} />
            <span>
              One-time reset link generated for {resetLinkInfo.email} (valid {resetLinkInfo.expiresInMinutes} mins):
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', width: '100%', flexWrap: 'wrap' }}>
            <code style={{ fontSize: '0.8rem', wordBreak: 'break-all', flex: 1 }}>
              {resetLinkInfo.resetUrl}
            </code>
            <button type="button" className="btn btn-outline btn-sm" onClick={handleCopyLink}>
              {copied ? <Check size={14} /> : <Copy size={14} />}
              <span>{copied ? 'Copied' : 'Copy Link'}</span>
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <Spinner text="Loading users..." />
      ) : error ? (
        <div className="alert alert-error">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      ) : (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">System Users ({users.length})</h3>
          </div>
          <div className="card-body table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Created At</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>#{u.id}</td>
                    <td><strong>{u.name}</strong></td>
                    <td>{u.email}</td>
                    <td>
                      <span className={`badge badge-${u.role}`}>{u.role}</span>
                    </td>
                    <td>{new Date(u.created_at).toLocaleDateString()}</td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => handleGenerateResetLink(u)}
                        disabled={generatingId === u.id}
                      >
                        <KeyRound size={14} />
                        <span>{generatingId === u.id ? 'Generating...' : 'Reset Link'}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default Users;
