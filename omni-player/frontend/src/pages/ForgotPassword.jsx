import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import './Auth.css';

function ForgotPassword() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    setError('');
    setSent(true);
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h2 className="auth-title">Forgot password</h2>

        {sent ? (
          <div style={{ textAlign: 'center', color: 'rgba(255,255,255,0.85)', lineHeight: 1.7 }}>
            <p style={{ marginBottom: 12 }}>
              If that e-mail address exists in our database, a reset link has been sent.
            </p>
            <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.5)', marginBottom: 28 }}>
              The link will be available for the following 5 minutes.
            </p>
            <Link to="/login" className="auth-main-btn login-color" style={{
              display: 'block', textDecoration: 'none', padding: '14px', borderRadius: '10px',
              textAlign: 'center', fontWeight: 'bold', fontSize: '16px'
            }}>
              Back to Login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="auth-form">
            <div className="input-group">
              <label>Enter E-mail</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder=""
              />
              {error && <span className="error-text">{error}</span>}
            </div>

            <p className="password-hint" style={{ marginTop: -8 }}>
              We'll send a link to reset your password on the provided e-mail address
              if the address exists in our database.
            </p>

            <button type="submit" className="auth-main-btn login-color">
              Send link
            </button>

            <p className="password-hint" style={{ textAlign: 'center', marginTop: 4 }}>
              The link will be available for the following 5 minutes
            </p>
          </form>
        )}

        <p className="auth-footer" style={{ marginTop: 20 }}>
          <Link to="/login" className="forgot-link">← Back to Login</Link>
        </p>
      </div>
    </div>
  );
}

export default ForgotPassword;
