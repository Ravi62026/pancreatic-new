import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import './Auth.css';

const EmailVerification = ({ token, onSuccess }) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [alreadyVerified, setAlreadyVerified] = useState(false);

  const { verifyEmail } = useAuth();

  useEffect(() => {
    const handleVerification = async () => {
      if (!token) {
        setError('Invalid or missing verification token');
        setLoading(false);
        return;
      }

      try {
        const result = await verifyEmail(token);

        if (result.success) {
          setSuccess(result.message);
          // No auto-login - user will manually go to login
        } else {
          setError(result.error);
          if (result.already_verified) {
            setAlreadyVerified(true);
          }
        }
      } catch (err) {
        setError('Verification failed. Please try again.');
      }

      setLoading(false);
    };

    handleVerification();
  }, [token, verifyEmail, onSuccess]);

  if (loading) {
    return (
      <div className="auth-container">
        <div className="auth-card">
          <div className="auth-header">
            <h2>📧 Verifying Email</h2>
            <p>Please wait while we verify your email address...</p>
          </div>
          <div className="loading-spinner-container" style={{ textAlign: 'center', padding: '40px' }}>
            <div className="loading-spinner"></div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="auth-container">
        <div className="auth-card">
          <div className="auth-header">
            <h2>{alreadyVerified ? '✅ Already Verified!' : '❌ Verification Failed'}</h2>
            <p>{alreadyVerified ? 'Your email is already verified' : 'We couldn\'t verify your email address'}</p>
          </div>
          
          <div className={alreadyVerified ? "success-message" : "error-message"}>
            {alreadyVerified ? '✅' : '⚠️'} {error}
          </div>

          <div className="auth-footer">
            <p>{alreadyVerified ? 'You can now log in with your credentials.' : 'The verification link may have expired or been used already.'}</p>
            <button
              type="button"
              className="auth-button"
              onClick={() => {
                // Go to login page
                window.location.href = '/auth';
              }}
              style={{ marginTop: '20px' }}
            >
              {alreadyVerified ? 'Go to Login' : 'Back to Login'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="auth-container">
        <div className="auth-card">
          <div className="auth-header">
            <h2>✅ Email Verified!</h2>
            <p>Your account has been successfully activated</p>
          </div>
          
          <div className="success-message">
            ✅ {success}
            <p>You can now log in with your credentials.</p>
          </div>

          <div className="auth-footer">
            <button
              type="button"
              className="auth-button"
              onClick={() => {
                // Go to login page
                window.location.href = '/auth';
              }}
              style={{ marginTop: '20px', width: '100%' }}
            >
              Go to Login
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
};

export default EmailVerification;