import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useCookieTracking } from '../hooks/useCookieTracking';
import { useWebSocket } from '../hooks/useWebSocket';
import { apiFetch } from '../utils/api';
import './Statistics.css';
import './Library.css';
import { API_BASE_URL, WS_URL } from '../config';
const logoLarge = '/logo-large.png';

const colorPalette = [
  { bar: '#2bc8d4', pie: '#22d3ee' },
  { bar: '#5a4f95', pie: '#5a4f95' },
  { bar: '#2bc8d4', pie: '#2dd4bf' },
  { bar: '#5a4f95', pie: '#4f46a0' },
  { bar: '#1a9098', pie: '#0e7490' },
];

function SvgPieChart({ data }) {
  if (!data || data.length === 0) return null;

  const total = data.reduce((sum, d) => sum + d.value, 0);
  const cx = 190, cy = 190, r = 170;
  let startAngle = 0;

  const slices = data.map((d) => {
    const fraction = total > 0 ? d.value / total : 0;
    const angle    = fraction * 360;
    const endAngle = startAngle + angle;
    const midAngle = startAngle + angle / 2;

    const toRad = (deg) => ((deg - 90) * Math.PI) / 180;
    const x1 = cx + r * Math.cos(toRad(startAngle));
    const y1 = cy + r * Math.sin(toRad(startAngle));
    const x2 = cx + r * Math.cos(toRad(endAngle));
    const y2 = cy + r * Math.sin(toRad(endAngle));
    const largeArc = angle > 180 ? 1 : 0;
    const path = `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`;

    const labelR = r * 0.62;
    const lx = cx + labelR * Math.cos(toRad(midAngle));
    const ly = cy + labelR * Math.sin(toRad(midAngle));

    const result = { ...d, path, lx, ly, percent: Math.round(fraction * 100) };
    startAngle = endAngle;
    return result;
  });

  return (
      <svg width="380" height="380" viewBox="0 0 380 380">
        {slices.map((s, i) => (
            <g key={i}>
              <path d={s.path} fill={s.pieColor} stroke="rgba(255,255,255,0.12)" strokeWidth="1.5" />
              <text x={s.lx} y={s.ly - 9} textAnchor="middle" fill="white" fontSize="15"
                    fontWeight="700" fontFamily="Saira, sans-serif">{s.label}</text>
              <text x={s.lx} y={s.ly + 12} textAnchor="middle" fill="rgba(255,255,255,0.88)"
                    fontSize="13" fontFamily="Saira, sans-serif">{s.percent}%</text>
            </g>
        ))}
      </svg>
  );
}

function Statistics() {
  const navigate = useNavigate();
  const location = useLocation();
  const { savePreference } = useCookieTracking();

  const [viewMode,  setViewMode]  = useState('bar');
  const [statData,  setStatData]  = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // ── Fetch genre statistics ─────────────────────────────────────────────────
  const fetchStats = useCallback(() => {
      apiFetch(`${API_BASE_URL}/api/statistics/genres`)
        .then((res) => {
          if (!res.ok) throw new Error('Failed');
          return res.json();
        })
        .then((responseData) => {
          const actualArray   = responseData.data || responseData;
            const enrichedData = actualArray.map((item, index) => ({
                label:    item.genre || 'Unknown',
                // Use trackCount from our new Sequelize aggregation
                value:    parseInt(item.trackCount || item.plays || 0, 10),
                barColor: colorPalette[index % colorPalette.length].bar,
                pieColor: colorPalette[index % colorPalette.length].pie,
            }));
          setStatData(enrichedData);
          setIsLoading(false);
        })
        .catch(() => setIsLoading(false));
  }, []);

  useEffect(() => { fetchStats(); }, [fetchStats]);

  // ── WebSocket: re-fetch charts when the generator pushes new tracks ────────
  const handleWsMessage = useCallback((msg) => {
    if (msg.type === 'TRACKS_ADDED') fetchStats();
  }, [fetchStats]);

  useWebSocket(WS_URL, handleWsMessage);

  const maxValue = statData.length > 0 ? Math.max(...statData.map((d) => d.value)) : 1;

  return (
      <div className="app-layout">

        {/* LEFT SIDEBAR */}
        <aside className="sidebar">
          <div className="sidebar-logo">
            <img src={logoLarge} alt="Omni Logo" />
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
            <Link to="/library"   className="nav-item active">My library ●</Link>
            <Link to="#"          className="nav-item">● Playlists</Link>
            <Link to="#"          className="nav-item">Settings ●</Link>
          </nav>
        </aside>

        {/* MAIN CONTENT */}
        <main className="main-content stats-main">
          <Link to="/library" className="stats-back-link">◀ Back to library</Link>

          <div className="stats-title-row">
            <div>
              <h2 className="stats-main-title">Listening Statistics</h2>
              <p className="stats-subtitle">Your Top Genres</p>
            </div>
            <div className="toggle-container">
              <div className={`toggle-slider ${viewMode === 'bar' ? 'right' : 'left'}`} />
              <button
                  className={`toggle-btn ${viewMode === 'pie' ? 'active' : ''}`}
                  onClick={() => setViewMode('pie')}
              >Pie</button>
              <button
                  className={`toggle-btn ${viewMode === 'bar' ? 'active' : ''}`}
                  onClick={() => setViewMode('bar')}
              >Bar</button>
            </div>
          </div>

          {/* Chart area */}
          <div className="chart-container">
            {isLoading ? (
                <div style={{ color: 'white', textAlign: 'center', marginTop: '50px' }}>
                  Loading statistics…
                </div>
            ) : statData.length === 0 ? (
                <div style={{ color: 'white', textAlign: 'center', marginTop: '50px' }}>
                  No play statistics available yet.
                </div>
            ) : viewMode === 'bar' ? (
                <div className="bar-chart">
                  {statData.map((d, i) => {
                    const heightPct = (d.value / maxValue) * 85;
                    return (
                        <div key={i} className="bar-wrapper">
                          <span className="bar-value">{d.value} tracks</span>
                          <div className="bar" style={{ height: `${heightPct}%`, backgroundColor: d.barColor }} />
                          <span className="bar-label">{d.label}</span>
                        </div>
                    );
                  })}
                </div>
            ) : (
                <div className="pie-chart-wrapper">
                  <SvgPieChart data={statData} />
                </div>
            )}
          </div>
        </main>

        {/* PLAYER BAR */}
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
      </div>
  );
}

export default Statistics;