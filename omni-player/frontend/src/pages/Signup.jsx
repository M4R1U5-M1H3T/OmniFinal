import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { API_BASE_URL } from '../config';
import { apiFetch } from '../utils/api';
import './Auth.css';

function Signup() {
  const navigate  = useNavigate();
  const { login } = useAuth();
  const [username,         setUsername]         = useState('');
  const [email,            setEmail]            = useState('');
  const [password,         setPassword]         = useState('');
  const [confirmPassword,  setConfirmPassword]  = useState('');
  const [showPassword,     setShowPassword]     = useState(false);
  const [showConfirm,      setShowConfirm]      = useState(false);
  const [errors,           setErrors]           = useState({});
  const [serverError,      setServerError]      = useState('');
  const [loading,          setLoading]          = useState(false);

  const validateForm = () => {
    const e = {};
    if (!username.trim())        e.username = 'Username is required.';
    if (!email.includes('@'))    e.email    = 'Please enter a valid email address.';
    if (password.length < 8)                         e.password = 'Password must be at least 8 characters.';
    else if (!/[A-Z]/.test(password))                e.password = 'Must contain an uppercase letter.';
    else if (!/[a-z]/.test(password))                e.password = 'Must contain a lowercase letter.';
    else if (!/[0-9]/.test(password))                e.password = 'Must contain a number.';
    else if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) e.password = 'Must contain a special character.';
    if (password !== confirmPassword) e.confirmPassword = 'Passwords should match.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validateForm()) return;

    setLoading(true);
    try {
      const res  = await apiFetch('/api/auth/register', {
        method:  'POST',
        body:    JSON.stringify({ username: username.trim(), email, password }),
      });
      const data = await res.json();

      if (!res.ok) {
        setServerError(data.error || 'Registration failed.');
      } else {
        login(data); // auto-login after signup
        navigate('/library');
      }
    } catch {
      setServerError('Cannot reach the server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h2 className="auth-title">Create Account</h2>

        {serverError && <span className="error-text" style={{ marginBottom: '10px', display: 'block' }}>{serverError}</span>}

        <form onSubmit={handleSubmit} className="auth-form" noValidate>
          <div className="input-group">
            <label>Username</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. johndoe"
            />
            {errors.username && <span className="error-text">{errors.username}</span>}
          </div>

          <div className="input-group">
            <label>E-mail</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            {errors.email && <span className="error-text">{errors.email}</span>}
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
            {errors.password && <span className="error-text">{errors.password}</span>}
            <p className="password-hint">
              Password requirements: at least 8 characters length; at least one uppercase letter;
              at least one lowercase letter; at least one number; at least one special character.
            </p>
          </div>

          <div className="input-group">
            <label>Re-enter Password</label>
            <div className="password-wrapper">
              <input
                type={showConfirm ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
              <button
                type="button"
                className="show-btn"
                onClick={() => setShowConfirm(v => !v)}
              >
                {showConfirm ? 'Hide' : 'Show'}
              </button>
            </div>
            {errors.confirmPassword && <span className="error-text">{errors.confirmPassword}</span>}
            {!errors.confirmPassword && confirmPassword && password !== confirmPassword && (
              <span className="error-text">Passwords should match.</span>
            )}
          </div>

          <button type="submit" className="auth-main-btn" disabled={loading}>
            {loading ? 'Creating account…' : 'Sign up'}
          </button>
        </form>

        <div className="auth-divider"><span>or</span></div>

        <button className="google-btn">
          Sign up via Google
          <span className="google-icon">
            <svg width="20" height="20" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
          </span>
        </button>

        <p className="auth-footer" style={{ marginTop: '16px' }}>
          Already have an account? <Link to="/login">Log in here</Link>
        </p>
      </div>
    </div>
  );
}

export default Signup;
