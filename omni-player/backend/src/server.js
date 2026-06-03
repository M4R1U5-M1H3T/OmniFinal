'use strict';

require('dotenv').config();

const http     = require('http');
const https    = require('https');
const fs       = require('fs');
const path     = require('path');
const app      = require('./app');
const { initWebSocketServer } = require('./services/websocket.service');

const PORT = process.env.PORT || 3001;

// ── USE_HTTPS=true  → local dev with self-signed certs (default for local)
// ── USE_HTTPS=false → cloud deployment; SSL is terminated by Render's
//                      reverse proxy which holds the Let's Encrypt certificate.
//                      The app itself serves plain HTTP internally.
const USE_HTTPS = process.env.USE_HTTPS === 'true';

// ── Create server ─────────────────────────────────────────────────────────────
let server;
if (USE_HTTPS) {
    // Local development: load self-signed certs from the certs/ folder
    const CERT_DIR  = path.join(__dirname, '..', 'certs');
    const sslOptions = {
        key:  fs.readFileSync(path.join(CERT_DIR, 'key.pem')),
        cert: fs.readFileSync(path.join(CERT_DIR, 'cert.pem')),
    };
    server = https.createServer(sslOptions, app);
    console.log('🔒  Local HTTPS mode  (USE_HTTPS=true)');
} else {
    // Cloud deployment: plain HTTP — TLS/Let's Encrypt handled by the platform
    server = http.createServer(app);
    console.log('🌐  Cloud HTTP mode   (SSL terminated by Render)');
}

initWebSocketServer(server);

server.listen(PORT, '0.0.0.0', () => {
  const proto = USE_HTTPS ? 'https' : 'http';
  const wsProto = USE_HTTPS ? 'wss' : 'ws';
  console.log(`🎵  Omni Player API  →  ${proto}://0.0.0.0:${PORT}/api`);
  console.log(`   WebSocket         →  ${wsProto}://0.0.0.0:${PORT}/ws`);
  console.log('   Storage: PostgreSQL');
});