// Central config — imported by both App.jsx and any component that needs the backend URL.
//
// ── Development ───────────────────────────────────────────────────────────────
// API calls are routed through Vite's dev-server proxy (/api → backend).
// Leave VITE_API_URL unset (or empty) in your local .env so the proxy handles routing.
//
// ── Production (Vercel) ───────────────────────────────────────────────────────
// Set VITE_API_URL=https://<your-render-app>.onrender.com in the Vercel dashboard
// (Project → Settings → Environment Variables).
// Vite bakes this value into the static bundle at build time.

export const API_BASE_URL = import.meta.env.VITE_API_URL || '';

// WebSocket URL:
//  - Production: derived from VITE_API_URL   → wss://<render-app>.onrender.com/ws
//  - Development: derived from window.location → proxied through Vite dev server
export const WS_URL = (() => {
    if (typeof window === 'undefined') return 'ws://localhost:5173/ws'; // SSR / test fallback
    const apiUrl = import.meta.env.VITE_API_URL;
    if (apiUrl) {
        // Convert https:// → wss://, http:// → ws://
        return apiUrl.replace(/^https/, 'wss').replace(/^http(?!s)/, 'ws') + '/ws';
    }
    // Dev: use the Vite proxy on the same host
    const proto = window.location.protocol === 'https:' ? 'wss' : 'ws';
    return `${proto}://${window.location.host}/ws`;
})();
