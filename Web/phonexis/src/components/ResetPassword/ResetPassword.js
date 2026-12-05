import './ResetPassword.css';
import { useRef, useState } from 'react';
import { createRecoveryClient, syncResetPasswordToBackend } from '../../lib/supabaseClient';

export default function ResetPassword({ onNavigate, email }) {
  const recoveryClientRef = useRef(null);
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError(null);

    if (!email) {
      setError('Please request a reset code first.');
      return;
    }

    if (!code.trim()) {
      setError('Enter the code sent to your email');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }

    setLoading(true);

    try {
      // The recovery client keeps its session in memory only, so a page refresh never logs
      // the user in. It is kept across attempts because the code can only be used once.
      if (!recoveryClientRef.current) {
        recoveryClientRef.current = createRecoveryClient();
      }
      const recovery = recoveryClientRef.current;

      // 1. Prove the user owns the email: the code from the reset email opens a recovery session.
      let { data: sessionData } = await recovery.auth.getSession();
      if (!sessionData?.session) {
        const { data: verifyData, error: verifyError } = await recovery.auth.verifyOtp({
          email,
          token: code.trim(),
          type: 'recovery',
        });
        if (verifyError || !verifyData?.session) {
          setError(verifyError?.message || 'Invalid or expired code');
          setLoading(false);
          return;
        }
        sessionData = verifyData;
      }
      const accessToken = sessionData.session.access_token;

      // 2. Set the new password in Supabase. "same_password" means an earlier attempt already
      //    saved it (and only the backend step below failed), so carry on.
      const { error: updateError } = await recovery.auth.updateUser({ password: newPassword });
      if (updateError && updateError.code !== 'same_password') {
        setError(updateError.message || 'Failed to reset password');
        setLoading(false);
        return;
      }

      // 3. Replace the backend's copy too, otherwise the old password would still log in.
      const { error: backendError } = await syncResetPasswordToBackend(accessToken, newPassword);
      if (backendError) {
        setError(backendError.message === 'Backend unavailable'
          ? 'Could not reach the server to finish the reset. Please wait a moment and press Reset again.'
          : backendError.message || 'Failed to reset password');
        setLoading(false);
        return;
      }

      // 4. End the recovery session; the user now logs in with the new password.
      await recovery.auth.signOut({ scope: 'local' });
      recoveryClientRef.current = null;

      setSuccess(true);
      setTimeout(() => {
        onNavigate('login');
      }, 2000);
    } catch (err) {
      setError(err.message || 'Error resetting password');
      setLoading(false);
    }
  };

  return (
    <section className="resetpassword-card" aria-label="Reset password form">
      <div className="resetpassword-badge" aria-hidden="true">
        <span>📖</span>
      </div>

      <div className="resetpassword-copy">
        <h2>Reset Password</h2>
        <p>Create a new password for your account</p>
      </div>

      <div className="resetpassword-info-box">
        <span className="resetpassword-info-icon" aria-hidden="true">ℹ️</span>
        <div>
          <p className="resetpassword-info-label">Resetting password for:</p>
          <p className="resetpassword-info-email">{email || 'your account'}</p>
        </div>
      </div>

      {success ? (
        <div className="resetpassword-success">
          <p>✓ Password reset successfully! Redirecting to login...</p>
        </div>
      ) : (
        <form className="resetpassword-form" onSubmit={handleSubmit}>
          <label className="resetpassword-field">
            <span className="resetpassword-field-label">Reset Code *</span>
            <span className="resetpassword-field-box">
              <span className="resetpassword-field-icon" aria-hidden="true">🔑</span>
              <input
                type="text"
                name="code"
                inputMode="numeric"
                autoComplete="one-time-code"
                aria-label="Reset Code"
                placeholder="Code from your email"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                required
              />
            </span>
          </label>

          <label className="resetpassword-field">
            <span className="resetpassword-field-label">New Password *</span>
            <span className="resetpassword-field-box">
              <span className="resetpassword-field-icon" aria-hidden="true">🔒</span>
              <input
                type="password"
                name="newPassword"
                aria-label="New Password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
            </span>
          </label>

          <label className="resetpassword-field">
            <span className="resetpassword-field-label">Confirm New Password *</span>
            <span className="resetpassword-field-box">
              <span className="resetpassword-field-icon" aria-hidden="true">🔒</span>
              <input
                type="password"
                name="confirmPassword"
                aria-label="Confirm New Password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </span>
          </label>

          {error ? <p className="form-error">{error}</p> : null}

          <button type="submit" className="resetpassword-submit" disabled={loading}>
            {loading ? 'RESETTING...' : 'RESET PASSWORD'}
          </button>

          <button type="button" className="resetpassword-back-link" onClick={() => onNavigate('login')}>
            ← Back to Login
          </button>
        </form>
      )}
    </section>
  );
}
