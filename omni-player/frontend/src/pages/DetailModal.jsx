import React, { useState } from 'react';
import './DetailModal.css';

function DetailModal({ track, onClose, onSave }) {
  const [editing, setEditing] = useState({});
  const [formData, setFormData] = useState({
    ...track,
    duration: track.duration || '0:00',
    bitrate: track.bitrate || '320 kbps',
    genre: track.genre || '',
    // Tracks from PostgreSQL have nested Album/Artist objects; flatten them here
    artist: track.Album?.Artist?.name || track.artist || '',
    album: track.Album?.title || track.album || '',
    about: track.about || '',
  });

  const sourceDisplay = formData.source === '📁 Local'
    ? `Local ("C:\\Music\\${formData.artist?.replace(/\s/g, '')}\\...")`
    : formData.source;

  const toggleEdit = (field) => {
    setEditing(prev => ({ ...prev, [field]: !prev[field] }));
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSave = () => {
    onSave(formData);
    setEditing({});
  };

  const handleDiscard = () => {
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card" onClick={e => e.stopPropagation()}>

        {/* Back to Library */}
        <button className="modal-back-btn" onClick={onClose}>
          ◀ Back to Library
        </button>

        {/* Fields */}
        <div className="modal-fields">

          {/* Static fields */}
          <div className="modal-row">
            <span className="modal-label">Duration:</span>
            <span className="modal-value">{formData.duration}</span>
          </div>

          <div className="modal-row">
            <span className="modal-label">Source:</span>
            <span className="modal-value source-value">{sourceDisplay}</span>
          </div>

          <div className="modal-row">
            <span className="modal-label">Bitrate:</span>
            <span className="modal-value">{formData.bitrate}</span>
          </div>

          {/* Editable: Genre */}
          <div className="modal-row">
            <span className="modal-label">Genre:</span>
            {editing.genre ? (
              <input
                className="modal-edit-input"
                name="genre"
                value={formData.genre}
                onChange={handleChange}
                autoFocus
                onBlur={() => toggleEdit('genre')}
              />
            ) : (
              <span className="modal-value">{formData.genre}</span>
            )}
            <button className="pencil-btn" onClick={() => toggleEdit('genre')}>✏️</button>
          </div>

          {/* Editable: Album */}
          <div className="modal-row">
            <span className="modal-label">Album:</span>
            {editing.album ? (
              <input
                className="modal-edit-input"
                name="album"
                value={formData.album}
                onChange={handleChange}
                autoFocus
                onBlur={() => toggleEdit('album')}
              />
            ) : (
              <span className="modal-value">{formData.album}</span>
            )}
            <button className="pencil-btn" onClick={() => toggleEdit('album')}>✏️</button>
          </div>

          {/* Editable: About */}
          <div className="modal-row">
            <span className="modal-label">About:</span>
            {editing.about ? (
              <input
                className="modal-edit-input"
                name="about"
                value={formData.about}
                onChange={handleChange}
                autoFocus
                onBlur={() => toggleEdit('about')}
              />
            ) : (
              <span className="modal-value">{formData.about}</span>
            )}
            <button className="pencil-btn" onClick={() => toggleEdit('about')}>✏️</button>
          </div>

        </div>

        <p className="modal-edit-hint">Press ✏️ to edit</p>

        {/* Action buttons */}
        <div className="modal-actions">
          <button className="modal-discard-btn" onClick={handleDiscard}>
            Discard changes
          </button>
          <button className="modal-save-btn" onClick={handleSave}>
            Save changes
          </button>
        </div>

      </div>
    </div>
  );
}

export default DetailModal;
