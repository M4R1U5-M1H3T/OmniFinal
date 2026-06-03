import React, { useState } from 'react';
import ObservationPanel from './ObservationPanel';
import './SettingsModal.css';

const TABS = [
  { id: 'general',     label: '⚙️  General' },
  { id: 'observation', label: '🔍 Observation List', adminOnly: true },
];

export default function SettingsModal({ user, onClose }) {
  const tabs = TABS.filter(t => !t.adminOnly || user?.role === 'admin');
  const [active, setActive] = useState(tabs[0]?.id ?? 'general');

  return (
    <div className="settings-overlay" onClick={onClose}>
      <div className="settings-modal" onClick={e => e.stopPropagation()}>

        {/* Header */}
        <div className="settings-header">
          <h2 className="settings-title">Settings</h2>
          <button className="settings-close" onClick={onClose}>✕</button>
        </div>

        {/* Tab bar */}
        <div className="settings-tabs">
          {tabs.map(t => (
            <button
              key={t.id}
              className={`settings-tab ${active === t.id ? 'settings-tab--active' : ''}`}
              onClick={() => setActive(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Tab content */}
        <div className="settings-body">
          {active === 'general' && (
            <div className="settings-placeholder">
              <p>🎛️  General settings coming soon.</p>
            </div>
          )}

          {active === 'observation' && user?.role === 'admin' && (
            /* Reuse ObservationPanel but without the sidebar sizing constraints */
            <div className="settings-obs-wrapper">
              <ObservationPanel user={user} />
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
