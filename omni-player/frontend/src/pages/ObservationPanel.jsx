import React, { useState, useEffect, useCallback } from 'react';
import { API_BASE_URL } from '../config';
import { apiFetch } from '../utils/api';

const REASON_LABELS = {
    RAPID_DELETES:        '🗑️  Rapid Deletions',
    HIGH_FREQUENCY:       '⚡ High-Frequency Requests',
    AUTH_BRUTEFORCE:      '🔑 Auth Brute-Force',
    UNAUTHORIZED_PROBING: '🚫 Unauthorized Probing',
};

const REASON_COLORS = {
    RAPID_DELETES:        '#e74c3c',
    HIGH_FREQUENCY:       '#e67e22',
    AUTH_BRUTEFORCE:      '#c0392b',
    UNAUTHORIZED_PROBING: '#8e44ad',
};

export default function ObservationPanel({ user }) {
    const [incidents, setIncidents] = useState([]);
    const [loading,   setLoading]   = useState(true);
    const [resolving, setResolving] = useState(null); // id being resolved

    const fetchIncidents = useCallback(() => {
        apiFetch(`${API_BASE_URL}/api/admin/suspicious`, {})
            .then(r => r.json())
            .then(data => { setIncidents(Array.isArray(data) ? data : []); setLoading(false); })
            .catch(() => setLoading(false));
    }, [user]);

    useEffect(() => {
        fetchIncidents();
        // Auto-refresh every 30 seconds
        const id = setInterval(fetchIncidents, 30_000);
        return () => clearInterval(id);
    }, [fetchIncidents]);

    const resolve = async (incidentId) => {
        setResolving(incidentId);
        try {
            await apiFetch(
                `${API_BASE_URL}/api/admin/suspicious/${incidentId}/resolve`,
                { method: 'PATCH' }
            );
            setIncidents(prev =>
                prev.map(i => i.id === incidentId
                    ? { ...i, isResolved: true, resolvedAt: new Date().toISOString() }
                    : i
                )
            );
        } catch {
            // silently ignore
        } finally {
            setResolving(null);
        }
    };

    const open     = incidents.filter(i => !i.isResolved);
    const resolved = incidents.filter(i =>  i.isResolved);

    if (loading) return (
        <div className="obs-panel">
            <h3 className="obs-title">🔍 Observation List</h3>
            <p className="obs-empty">Loading…</p>
        </div>
    );

    return (
        <div className="obs-panel">
            <div className="obs-header">
                <h3 className="obs-title">🔍 Observation List</h3>
                <span className="obs-badge">{open.length} active</span>
            </div>

            {open.length === 0 && (
                <p className="obs-empty">No suspicious activity detected.</p>
            )}

            {open.map(inc => (
                <div key={inc.id} className="obs-card obs-card--active"
                     style={{ borderLeftColor: REASON_COLORS[inc.reason] || '#e74c3c' }}>
                    <div className="obs-card-header">
                        <span className="obs-reason">
                            {REASON_LABELS[inc.reason] || inc.reason}
                        </span>
                        <button
                            className="obs-resolve-btn"
                            disabled={resolving === inc.id}
                            onClick={() => resolve(inc.id)}
                        >
                            {resolving === inc.id ? '…' : 'Resolve'}
                        </button>
                    </div>
                    <p className="obs-user">
                        <strong>{inc.username}</strong>
                        <span className="obs-email"> — {inc.email}</span>
                    </p>
                    <p className="obs-details">{inc.details}</p>
                    <p className="obs-time">
                        Flagged: {new Date(inc.flaggedAt).toLocaleString()}
                    </p>
                </div>
            ))}

            {resolved.length > 0 && (
                <>
                    <p className="obs-section-label">Resolved ({resolved.length})</p>
                    {resolved.map(inc => (
                        <div key={inc.id} className="obs-card obs-card--resolved">
                            <span className="obs-reason obs-reason--muted">
                                {REASON_LABELS[inc.reason] || inc.reason}
                            </span>
                            <p className="obs-user"><strong>{inc.username}</strong></p>
                            <p className="obs-time">
                                Resolved: {new Date(inc.resolvedAt).toLocaleString()}
                            </p>
                        </div>
                    ))}
                </>
            )}
        </div>
    );
}
