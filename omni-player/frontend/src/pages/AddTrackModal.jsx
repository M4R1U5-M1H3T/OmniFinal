import React, { useState } from 'react';
import './AddTrackModal.css';

const SOURCES = ['☁️ Cloud', '📁 Local'];

const EMPTY_FORM = {
  title: '',
  artist: '',
  source: '☁️ Cloud',
  genre: '',
  album: '',
  duration: '',
  bitrate: '320 kbps',
  about: '',
};

function AddTrackModal({ onClose, onAdd }) {
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});

  const validate = () => {
    const e = {};
    if (!formData.title.trim()) e.title = 'Title is required.';
    if (!formData.artist.trim()) e.artist = 'Artist is required.';
    if (
      formData.duration &&
      !/^\d{1,2}:\d{2}( min)?$/.test(formData.duration.trim())
    ) {
      e.duration = 'Use format m:ss or mm:ss';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    // Clear the error for this field on change
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const handleSubmit = () => {
    if (!validate()) return;
    onAdd({
      ...formData,
      title: formData.title.trim(),
      artist: formData.artist.trim(),
        album: formData.album.trim(),
      duration: formData.duration.trim() || '0:00 min',
    });
  };

  return (
    <div
      className="add-modal-overlay"
      onClick={onClose}
      data-testid="add-track-overlay"
    >
      <div
        className="add-modal-card"
        onClick={(e) => e.stopPropagation()}
        data-testid="add-track-modal"
      >
        <button className="add-modal-back-btn" onClick={onClose}>
          ✕ Cancel
        </button>

        <h3 className="add-modal-title">Add New Track</h3>

        <div className="add-modal-fields">
          {/* Title */}
          <div className="add-modal-row">
            <label className="add-modal-label">
              Title <span className="required">*</span>
            </label>
            <div className="add-modal-input-wrap">
              <input
                className={`add-modal-input ${errors.title ? 'input-error' : ''}`}
                name="title"
                value={formData.title}
                onChange={handleChange}
                placeholder="e.g. Bohemian Rhapsody"
                autoFocus
                data-testid="input-title"
              />
              {errors.title && (
                <span className="add-modal-error">{errors.title}</span>
              )}
            </div>
          </div>

          {/* Artist */}
          <div className="add-modal-row">
            <label className="add-modal-label">
              Artist <span className="required">*</span>
            </label>
            <div className="add-modal-input-wrap">
              <input
                className={`add-modal-input ${errors.artist ? 'input-error' : ''}`}
                name="artist"
                value={formData.artist}
                onChange={handleChange}
                placeholder="e.g. Queen"
                data-testid="input-artist"
              />
              {errors.artist && (
                <span className="add-modal-error">{errors.artist}</span>
              )}
            </div>
          </div>

          {/* Source */}
          <div className="add-modal-row">
            <label className="add-modal-label">Source</label>
            <div className="source-toggle">
              {SOURCES.map((src) => (
                <button
                  key={src}
                  type="button"
                  className={`source-btn ${formData.source === src ? 'active' : ''}`}
                  onClick={() =>
                    setFormData((prev) => ({ ...prev, source: src }))
                  }
                  data-testid={`source-${src.replace(/[^a-z]/gi, '')}`}
                >
                  {src}
                </button>
              ))}
            </div>
          </div>

          {/* Duration */}
          <div className="add-modal-row">
            <label className="add-modal-label">Duration</label>
            <div className="add-modal-input-wrap">
              <input
                className={`add-modal-input ${errors.duration ? 'input-error' : ''}`}
                name="duration"
                value={formData.duration}
                onChange={handleChange}
                placeholder="e.g. 5:55 min"
                data-testid="input-duration"
              />
              {errors.duration && (
                <span className="add-modal-error">{errors.duration}</span>
              )}
            </div>
          </div>

          {/* Genre */}
          <div className="add-modal-row">
            <label className="add-modal-label">Genre</label>
            <input
              className="add-modal-input"
              name="genre"
              value={formData.genre}
              onChange={handleChange}
              placeholder="e.g. Rock"
              data-testid="input-genre"
            />
          </div>

          {/* Album */}
          <div className="add-modal-row">
            <label className="add-modal-label">Album</label>
            <input
              className="add-modal-input"
              name="album"
              value={formData.album}
              onChange={handleChange}
              placeholder="e.g. A Night at the Opera"
              data-testid="input-album"
            />
          </div>

          {/* Bitrate */}
          <div className="add-modal-row">
            <label className="add-modal-label">Bitrate</label>
            <select
              className="add-modal-input"
              name="bitrate"
              value={formData.bitrate}
              onChange={handleChange}
              data-testid="input-bitrate"
            >
              <option>128 kbps</option>
              <option>192 kbps</option>
              <option>256 kbps</option>
              <option>320 kbps</option>
            </select>
          </div>

          {/* About */}
          <div className="add-modal-row add-modal-row--about">
            <label className="add-modal-label">About</label>
            <textarea
              className="add-modal-input add-modal-textarea"
              name="about"
              value={formData.about}
              onChange={handleChange}
              placeholder="Any notes about this track…"
              rows={3}
              data-testid="input-about"
            />
          </div>
        </div>

        <p className="add-modal-hint">
          <span className="required">*</span> Required fields
        </p>

        <div className="add-modal-actions">
          <button className="add-modal-cancel-btn" onClick={onClose}>
            Cancel
          </button>
          <button
            className="add-modal-save-btn"
            onClick={handleSubmit}
            data-testid="btn-add-track-submit"
          >
            Add Track
          </button>
        </div>
      </div>
    </div>
  );
}

export default AddTrackModal;
