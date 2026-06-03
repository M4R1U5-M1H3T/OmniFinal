import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCookieTracking } from '../hooks/useCookieTracking';
import { useAuth } from '../context/AuthContext';
import { API_BASE_URL } from '../config';
import { apiFetch } from '../utils/api';
import './Auth.css';

function Login() {
  const navigate    = useNavigate();
  const { login }   = useAuth();
  const { getPreference } = useCookieTracking();
  const [credentials, setCredentials] = useState('');
  const [password, setPassword]       = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [keepSignedIn, setKeepSignedIn] = useState(false);
  const [error,    setError]   = useState('');
  const [loading,  setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!credentials || !password) {
      setError('Please fill in both fields.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const res  = await apiFetch('/api/auth/login', {
        method:  'POST',
        body:    JSON.stringify({ email: credentials, password }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Invalid email or password.');
      } else {
        login(data); // store user in AuthContext + sessionStorage
        navigate(getPreference('last_page_before_home', '/library'));
      }
    } catch {
      setError('Cannot reach the server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h2 className="auth-title">Welcome Back</h2>

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="input-group">
            <label>E-mail | Username</label>
            <input
              type="text"
              value={credentials}
              onChange={(e) => setCredentials(e.target.value)}
              placeholder=""
            />
          </div>

          <div className="input-group">
            <label>Password</label>
            <div className="password-wrapper">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                className="show-btn"
                onClick={() => setShowPassword(v => !v)}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>

          {error && <span className="error-text">{error}</span>}

          <div className="auth-options">
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={keepSignedIn}
                onChange={e => setKeepSignedIn(e.target.checked)}
              />
              <span>Keep me signed in</span>
            </label>
            <Link to="/forgot-password" className="forgot-link">Forgot password?</Link>
          </div>

          <button type="submit" className="auth-main-btn login-color" disabled={loading}>
            {loading ? 'Logging in…' : 'Log in'}
          </button>

          <p className="auth-footer signup-inline">
            Don't have an account? <Link to="/signup">Sign up now!</Link>
          </p>
        </form>

        <div className="auth-divider"><span>or</span></div>

        <button className="google-btn">
          Connect via Google
          <span className="google-icon">
            <svg width="20" height="20" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
          </span>
        </button>
      </div>
    </div>
  );
}

export default Login;
