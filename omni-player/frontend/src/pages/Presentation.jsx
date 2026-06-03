import React from 'react';
import { Link } from 'react-router-dom';
import './Presentation.css';

function Presentation() {
  return (
    <div className="presentation-container">
      {/* Top Navigation */}
      <nav className="top-nav">
        <div className="nav-logo">
          <img src="/logo-large.png" alt="Omni Mini Logo" className="nav-logo-img" />
          <span className="nav-logo-text">Omni</span>
        </div>
        <div className="nav-links">
          <button className="nav-btn">Discover</button>
          {/* <Link> instead of <a> tags for fast navigation */}
          <Link to="/login" className="nav-btn login-btn">Log in</Link>
        </div>
      </nav>

      {/* Main Hero Section */}
      <main className="hero-section">
        <img src="/logo-large.png" alt="Omni Main Logo" className="hero-logo" />
        <h1 className="hero-title">Omni</h1>
        <h2 className="hero-tagline">Your music, unified</h2>
        <p className="hero-description">
          Seamlessly blend your local MP3 files with your favorite cloud streams.
        </p>
        <Link to="/signup" className="get-started-btn">Get Started</Link>
      </main>
    </div>
  );
}

export default Presentation;