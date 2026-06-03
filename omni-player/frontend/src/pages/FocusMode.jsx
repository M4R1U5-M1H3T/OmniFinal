import React from 'react';
import { useNavigate } from 'react-router-dom';
import './FocusMode.css';

function FocusMode() {
  const navigate = useNavigate();

  return (
    <div className="focus-container">
      {/* Blurred Background */}
      <div
        className="focus-background"
        style={{ backgroundImage: `url('/sobrio.jpg')` }}
      />

      {/* Top Navigation */}
      <nav className="focus-nav">
        <button onClick={() => navigate('/library')} className="back-btn">
          ◀ Back to library
        </button>
        <div className="focus-logo">
          <img src="/logo-large.png" alt="Omni" />
          <span>Omni</span>
        </div>
      </nav>

      {/* Centre: Art + Title */}
      <main className="focus-center">
        <img src="/sobrio.jpg" alt="Album Art" className="focus-art" />
        <h1 className="focus-title">Sobrio</h1>
      </main>

      {/* Bottom Player Bar */}
      <footer className="focus-player-bar">
        {/* Track info (left) */}
        <div className="focus-track-info">
          <span className="focus-track-name">Sobrio</span>
          <span className="focus-track-artist">Unknown Artist</span>
        </div>

        {/* Controls (centre) */}
        <div className="player-controls">
          <div className="progress-bar-container">
            <div className="progress-line">
              <div className="progress-fill" />
            </div>
          </div>
          <div className="play-buttons">
            <button aria-label="Previous">⏮</button>
            <button className="play-btn" aria-label="Pause">⏸</button>
            <button aria-label="Next">⏭</button>
          </div>
        </div>

        {/* Volume (right) */}
        <div className="volume-control">
          <span>Volume</span>
          <div className="volume-line">
            <div className="volume-fill" />
          </div>
        </div>
      </footer>
    </div>
  );
}

export default FocusMode;
