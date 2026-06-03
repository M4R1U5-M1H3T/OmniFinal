import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import './Library.css';
import DetailModal from './DetailModal';
import AddTrackModal from './AddTrackModal';
import SettingsModal from './SettingsModal';
import { useCookieTracking } from '../hooks/useCookieTracking';
import { useWebSocket } from '../hooks/useWebSocket';
import { useAuth } from '../context/AuthContext';
import { API_BASE_URL, WS_URL } from '../config';
import { apiFetch } from '../utils/api';

const TRACKS_PER_PAGE = 5;

// ─── Module-level offline store ───────────────────────────────────────────────
// Persists across re-renders; cleared on full page reload (in-memory only).
const offlineStore = {
  tracks:      new Map(),   // id → track (cache of all seen tracks)
  pendingOps:  [],          // queued write ops to replay on reconnect
  nextLocalId: -1,          // temp IDs for offline-created tracks (negative)
};

function cacheTrack(t) { offlineStore.tracks.set(t.id, {...t,artist: t.Album?.Artist?.name || t.artist,
    album: t.Album?.title || t.album}); }

function getLocalPage(page) {
  const all   = [...offlineStore.tracks.values()]
      .sort((a, b) => Number(a.id) - Number(b.id));
  const start = (page - 1) * TRACKS_PER_PAGE;
  return {
    data:       all.slice(start, start + TRACKS_PER_PAGE),
    totalPages: Math.max(1, Math.ceil(all.length / TRACKS_PER_PAGE)),
  };
}

async function syncPendingOps() {
  const ops   = offlineStore.pendingOps.splice(0);
  const idMap = new Map(); // localId → serverId for newly created tracks

  for (const op of ops) {
    try {
      // Resolve any temp IDs that were subsequently assigned a server ID
      let url = op.url;
      for (const [lId, sId] of idMap) {
        url = url.replace(`/${lId}`, `/${sId}`);
      }

      const res = await apiFetch(url, {
        method:  op.method,
        body:    op.body ? JSON.stringify(op.body) : undefined,
      });

      if (!res.ok) {
        offlineStore.pendingOps.unshift(op); // re-queue at front
        break;
      }
      if (op.method === 'POST' && op.localId != null) {
        const created = await res.json();
        idMap.set(op.localId, created.id);
        offlineStore.tracks.delete(op.localId);
        offlineStore.tracks.set(created.id, {
            ...created,
            artist: created.artist || "",
            album: created.album || "",
        });
      }
    } catch {
      offlineStore.pendingOps.unshift(op);
      break;
    }
  }
}

// ─── Component ────────────────────────────────────────────────────────────────
function Library() {
  const navigate = useNavigate();
  const location = useLocation();
  const { trackAction, savePreference } = useCookieTracking();
  const { user, hasPermission, logout } = useAuth();
  const canManageTracks = !!user; // all logged-in users can add / delete tracks
  const [showSettings, setShowSettings] = useState(false);

  const [tracks,        setTracks]        = useState([]);
  const [isLoading,     setIsLoading]     = useState(true);
  const [currentPage,   setCurrentPage]   = useState(1);
  const [totalPages,    setTotalPages]    = useState(1);
  const [selectedTrack, setSelectedTrack] = useState(null);
  const [showAddModal,  setShowAddModal]  = useState(false);
  const [isOnline,      setIsOnline]      = useState(true);
  const [isSyncing,     setIsSyncing]     = useState(false);
  const [generatorRunning, setGeneratorRunning] = useState(false);

  // Refs for access inside async callbacks / intervals
  const isOnlineRef    = useRef(true);
  const currentPageRef = useRef(1);
  const pollRef        = useRef(null);
  const loadPageRef    = useRef(null); // set after loadPage is defined
  const userRef        = useRef(user);

  useEffect(() => { isOnlineRef.current   = isOnline;     }, [isOnline]);
  useEffect(() => { currentPageRef.current = currentPage; }, [currentPage]);
  useEffect(() => { userRef.current        = user;        }, [user]);

  // ── go-offline: mark offline, start reconnect poll ─────────────────────────
  const goOffline = useCallback(() => {
    if (!isOnlineRef.current) return;
    isOnlineRef.current = false;
    setIsOnline(false);

    if (pollRef.current) return; // poll already running
    pollRef.current = setInterval(async () => {
      try {
        const r = await apiFetch(`${API_BASE_URL}/api/tracks?page=1&limit=1`, {
          signal: AbortSignal.timeout(3000),
        });
        if (!r.ok) return;

        // Server is reachable again
        clearInterval(pollRef.current);
        pollRef.current = null;

        setIsSyncing(true);
        await syncPendingOps();
        setIsSyncing(false);

        isOnlineRef.current = true;
        setIsOnline(true);
        loadPageRef.current?.(currentPageRef.current, true);
      } catch { /* still offline, keep polling */ }
    }, 5000);
  }, []); // stable — uses only refs and module-level helpers

  // ── loadPage ───────────────────────────────────────────────────────────────
  const loadPage = useCallback((page, forceOnline = false) => {
    const online = forceOnline || isOnlineRef.current;

    if (!online) {
      const { data, totalPages: tp } = getLocalPage(page);
      setTracks(data);
      setTotalPages(tp);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
      apiFetch(`${API_BASE_URL}/api/tracks?page=${page}&limit=${TRACKS_PER_PAGE}`)
        .then((r) => { if (!r.ok) throw new Error('server'); return r.json(); })
        .then((d) => {
          setTracks(d.data);
          setTotalPages(d.pagination.totalPages);
            d.data.forEach(track => {
                offlineStore.tracks.set(track.id, track); // Overwrite any existing stale data
            });
          setIsLoading(false);
        })
        .catch(() => {
          goOffline();
          const { data, totalPages: tp } = getLocalPage(page);
          setTracks(data);
          setTotalPages(tp);
          setIsLoading(false);
        });
  }, [goOffline]);

  // Keep ref current on every render (no useEffect needed for refs)
  loadPageRef.current = loadPage;

  // ── Fetch on page change ───────────────────────────────────────────────────
  useEffect(() => {
    loadPage(currentPage);
  }, [currentPage, loadPage]);

  // ── Browser offline/online events ─────────────────────────────────────────
  useEffect(() => {
    const handleOffline = () => goOffline();
    window.addEventListener('offline', handleOffline);
    return () => {
      clearInterval(pollRef.current);
      window.removeEventListener('offline', handleOffline);
    };
  }, [goOffline]);

  // ── WebSocket: TRACKS_ADDED (generator real-time updates) ────────────────
  const handleWsMessage = useCallback((msg) => {
    if (msg.type === 'TRACKS_ADDED') {
      msg.payload.forEach(cacheTrack);
      loadPageRef.current?.(currentPageRef.current, isOnlineRef.current);
    }
  }, []);

  useWebSocket(WS_URL, handleWsMessage);

  // ── Generator status ───────────────────────────────────────────────────────
  useEffect(() => {
    if (user?.role === 'admin') {
      apiFetch(`${API_BASE_URL}/api/generator/status`)
        .then((r) => r.json())
        .then((d) => setGeneratorRunning(d.isRunning ?? false))
        .catch(() => {});
    }
  }, []);

  const toggleGenerator = async () => {
    const path = generatorRunning ? 'stop' : 'start';
    try {
      const res = await apiFetch(`${API_BASE_URL}/api/generator/${path}`, {
        method: 'POST',
        body:   JSON.stringify({ batchSize: 2, intervalMs: 4000 }),
      }, user);
      const data = await res.json();
      setGeneratorRunning(data.isRunning ?? generatorRunning);
    } catch {}
  };

  // ── CRUD handlers (all optimistic-update with offline fallback) ────────────

    const handleDelete = async (id) => {
        const track = tracks.find((t) => t.id === id);

        // 1. Optimistic local removal
        offlineStore.tracks.delete(id);
        setTracks((prev) => prev.filter((t) => t.id !== id));
        trackAction('delete_track', { id, title: track?.title });

        // 2. Handle Offline Queue
        if (!isOnlineRef.current) {
            offlineStore.pendingOps.push({
                url: `${API_BASE_URL}/api/tracks/${id}`,
                method: 'DELETE'
            });
            return;
        }

        // 3. Server-side Delete
        try {
            const res = await apiFetch(`${API_BASE_URL}/api/tracks/${id}`, { method: 'DELETE' });

            if (res.ok) {
                // Re-fetch to handle pagination shifts (e.g., if a new track should slide into the current page)
                const isLastOnPage = tracks.length === 1;
                if (isLastOnPage && currentPage > 1) {
                    setCurrentPage((p) => p - 1);
                } else {
                    loadPage(currentPage);
                }
            }
        } catch {
            goOffline();
            offlineStore.pendingOps.push({
                url: `${API_BASE_URL}/api/tracks/${id}`,
                method: 'DELETE'
            });
        }
    };

  const handleEdit = (track) => setSelectedTrack(track);

  const handleSave = async (updatedTrack) => {
    offlineStore.tracks.set(updatedTrack.id, updatedTrack);
    setTracks((prev) => prev.map((t) => t.id === updatedTrack.id ? updatedTrack : t));
    trackAction('edit_track', { id: updatedTrack.id, title: updatedTrack.title });
    setSelectedTrack(null);

    if (!isOnlineRef.current) {
      offlineStore.pendingOps.push({
        url: `/api/tracks/${updatedTrack.id}`, method: 'PUT', body: updatedTrack,
      });
      return;
    }
    try {
      const res = await apiFetch(`${API_BASE_URL}/api/tracks/${updatedTrack.id}`, {
        method: 'PUT',
        body:   JSON.stringify(updatedTrack),
      }, user);
      if (!res.ok) throw new Error('server');
      const saved = await res.json();
      offlineStore.tracks.set(saved.id, saved);
      setTracks((prev) => prev.map((t) => t.id === saved.id ? saved : t));
    } catch (err) {
      if (err instanceof TypeError) { // network error
        goOffline();
        offlineStore.pendingOps.push({
          url: `/api/tracks/${updatedTrack.id}`, method: 'PUT', body: updatedTrack,
        });
      }
    }
  };

    const handleAdd = async (newTrackData) => {
        const addLocallyAndQueue = () => {
            const localId = offlineStore.nextLocalId--;
            // We add a temporary negative ID for offline mode
            const localTrack = { ...newTrackData, id: localId, _isLocal: true };
            offlineStore.tracks.set(localId, localTrack);

            offlineStore.pendingOps.push({
                url: `${API_BASE_URL}/api/tracks`,
                method: 'POST',
                body: newTrackData,
                localId,
            });

            trackAction('add_track', { title: newTrackData.title });
            setShowAddModal(false);

            // Instead of calculating based on Map size, just reload to see local state
            loadPage(currentPageRef.current);
        };

        if (!isOnlineRef.current) {
            addLocallyAndQueue();
            return;
        }

        try {
            const res = await apiFetch(`${API_BASE_URL}/api/tracks`, {
                method: 'POST',
                body:   JSON.stringify(newTrackData),
            }, user);

            if (!res.ok) throw new Error('server');

            const created = await res.json(); // This contains the real ID from Postgres (e.g., 55)

            // 1. Clear the local cache for this specific ID to prevent "ghost" data
            offlineStore.tracks.set(created.id, created);
            trackAction('add_track', { title: created.title });
            setShowAddModal(false);

            // 3. Re-fetch the page. Postgres will now provide the real, unique ID.
            loadPage(currentPageRef.current, true);

        } catch (err) {
            if (err instanceof TypeError) {
                goOffline();
                addLocallyAndQueue();
            }
        }
    };

  const goToPrev = () => setCurrentPage((p) => p - 1);
  const goToNext = () => setCurrentPage((p) => p + 1);

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
      <div className="app-layout">

        {/* ── SIDEBAR ── */}
        <aside className="sidebar">
          <div className="sidebar-logo">
            <img src="/logo-large.png" alt="Omni Logo" />
            <span>Omni</span>
          </div>
          <nav className="sidebar-nav">
            <Link
                to="/"
                className="nav-item"
                onClick={() => savePreference('last_page_before_home', location.pathname)}
            >
              ● Home
            </Link>
            <Link to="/library" className="nav-item active">My library ●</Link>
            <Link to="#"        className="nav-item">● Playlists</Link>
            <button
              className="nav-item"
              style={{ background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', width: '100%' }}
              onClick={() => setShowSettings(true)}
            >Settings ●</button>
          </nav>
        </aside>

        {/* ── MAIN CONTENT ── */}
        <main className="main-content">

          {/* Offline / Syncing banner */}
          {(!isOnline || isSyncing) && (
              <div style={{
                background:   isSyncing ? '#2e7280' : '#7a2e2e',
                color:        'white',
                padding:      '8px 16px',
                borderRadius: '8px',
                marginBottom: '16px',
                fontSize:     '14px',
                fontFamily:   "'Saira', sans-serif",
              }}>
                {isSyncing
                    ? '🔄 Syncing offline changes with the server…'
                    : `⚡ Offline — ${offlineStore.pendingOps.length} pending change(s) will sync automatically`}
              </div>
          )}

          <div className="content-header">
            <h2>My library</h2>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
              {/* Role badge */}
              {user && (
                  <span style={{
                    fontSize: '12px', padding: '3px 10px', borderRadius: '12px',
                    background: user.role === 'admin' ? '#5a2e7a' : '#2e4a7a',
                    color: 'rgba(255,255,255,0.85)', fontWeight: 600,
                  }}>
                    {user.role === 'admin' ? '⚙ Admin' : '👤 ' + user.username}
                  </span>
              )}

              {/* Generator toggle — admin only */}
              {user?.role === 'admin' && (
                  <button
                      className="add-track-btn"
                      style={{ background: generatorRunning ? '#7a2e2e' : '#2e7280' }}
                      onClick={toggleGenerator}
                      title={generatorRunning ? 'Stop the fake-track generator' : 'Start the fake-track generator'}
                  >
                    {generatorRunning ? '⏹ Stop Generator' : '▶ Auto-Generate'}
                  </button>
              )}

              {/* Add Track — admin only */}
              {canManageTracks && (
                  <button
                      className="add-track-btn"
                      onClick={() => setShowAddModal(true)}
                      data-testid="btn-add-track"
                  >
                    + Add Track
                  </button>
              )}

              {/* Logout */}
              <button
                  className="add-track-btn"
                  style={{ background: '#4a4a5a' }}
                  onClick={() => { logout(); navigate('/login'); }}
              >
                Log out
              </button>
            </div>
          </div>

          <div className="table-container">
            <table className="track-table" data-testid="track-table">
              <thead>
              <tr>
                <th>#</th>
                <th>Title</th>
                <th>Artist</th>
                <th>Source</th>
                <th>Actions</th>
              </tr>
              </thead>
              <tbody>
              {isLoading ? (
                  <tr>
                    <td colSpan={5} className="empty-state">Loading tracks…</td>
                  </tr>
              ) : tracks.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="empty-state">No tracks yet. Add your first one!</td>
                  </tr>
              ) : (
                  tracks.map((track, idx) => (
                      <tr
                          key={track.id}
                          data-testid={`track-row-${track.id}`}
                          style={track._isLocal ? { opacity: 0.65 } : {}}
                      >
                        <td data-label="#">
                          {((currentPage - 1) * TRACKS_PER_PAGE) + idx + 1}
                        </td>
                        <td data-label="Title">
                            {track.title}
                        </td>
                        <td data-label="Artist">
                            {/* Check for nested 3NF data, fallback to old format for safety */}
                            {track.Album?.Artist?.name || track.artist}
                        </td>
                          <td data-label="Album">
                              {track.Album?.title || track.album}
                          </td>
                        <td data-label="Source">{track.source}</td>
                        <td data-label="Actions" className="action-cells">
                          <button
                              onClick={() => handleEdit(track)}
                              className="action-btn view-btn"
                              data-testid={`btn-view-${track.id}`}
                          >
                            View
                          </button>
                          {canManageTracks && (
                              <>
                                <span className="separator">|</span>
                                <button
                                    onClick={() => handleDelete(track.id)}
                                    className="action-btn delete-btn"
                                    data-testid={`btn-delete-${track.id}`}
                                    aria-label={`Delete ${track.title}`}
                                >
                                  🗑️
                                </button>
                              </>
                          )}
                        </td>
                      </tr>
                  ))
              )}
              </tbody>
            </table>

            {/* Pagination */}
            <div className="pagination">
              <button
                  className="page-btn"
                  onClick={goToPrev}
                  disabled={currentPage <= 1}
                  data-testid="btn-prev-page"
              >
                ◀ Previous
              </button>
              <span data-testid="page-indicator">
              Page {currentPage} / {totalPages}
            </span>
              <button
                  className="page-btn"
                  onClick={goToNext}
                  disabled={currentPage >= totalPages}
                  data-testid="btn-next-page"
              >
                Next ▶
              </button>
            </div>
          </div>

          {/* Statistics link */}
          <div style={{ marginTop: '20px', textAlign: 'right' }}>
            <Link
                to="/statistics"
                style={{ color: 'rgba(255,255,255,0.6)', fontSize: '14px', textDecoration: 'none' }}
            >
              View Listening Statistics →
            </Link>
          </div>
        </main>

        {/* ── PLAYER BAR ── */}
        <footer className="player-bar">
          <div className="player-controls">
            <div className="progress-bar-container">
              <div className="progress-line">
                <div className="progress-fill" />
              </div>
            </div>
            <div className="play-buttons">
              <button aria-label="Previous">⏮</button>
              <button
                  className="play-btn"
                  onClick={() => navigate('/focus')}
                  aria-label="Play / Focus mode"
                  data-testid="btn-focus-mode"
              >
                ▶
              </button>
              <button aria-label="Next">⏭</button>
            </div>
          </div>
          <div className="volume-control">
            <span>Volume</span>
            <div className="volume-line">
              <div className="volume-fill" />
            </div>
          </div>
        </footer>

        {/* ── MODALS ── */}
        {selectedTrack && (
            <DetailModal
                track={selectedTrack}
                onClose={() => setSelectedTrack(null)}
                onSave={handleSave}
            />
        )}
        {showAddModal && (
            <AddTrackModal
                onClose={() => setShowAddModal(false)}
                onAdd={handleAdd}
            />
        )}

        {/* ── Settings modal ── */}
        {showSettings && <SettingsModal user={user} onClose={() => setShowSettings(false)} />}
      </div>
  );
}

export default Library;