import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import './Auth.css';

function ResetPassword() {
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState({});

  const validateForm = () => {
    let newErrors = {};
    if (password.length < 8) newErrors.password = 'Password must be at least 8 characters.';
    else if (!/[A-Z]/.test(password)) newErrors.password = 'Must contain an uppercase letter.';
    else if (!/[a-z]/.test(password)) newErrors.password = 'Must contain a lowercase letter.';
    else if (!/[0-9]/.test(password)) newErrors.password = 'Must contain a number.';
    else if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) newErrors.password = 'Must contain a special character.';
    if (password !== confirmPassword) newErrors.confirmPassword = 'Passwords should match.';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (validateForm()) navigate('/login');
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h2 className="auth-title">Reset Password</h2>

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="input-group">
            <label>Enter The New Password</label>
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
            {errors.confirmPassword
              ? <span className="error-text">{errors.confirmPassword}</span>
              : <span className="password-hint">Passwords should match.</span>
            }
          </div>

          <button type="submit" className="auth-main-btn login-color">
            Change password
          </button>
        </form>
      </div>
    </div>
  );
}

export default ResetPassword;
