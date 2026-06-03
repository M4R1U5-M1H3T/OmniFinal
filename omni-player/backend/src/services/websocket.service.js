'use strict';

const { WebSocketServer } = require('ws');

let wss = null;

function initWebSocketServer(server) {
    wss = new WebSocketServer({ server, path: '/ws' });

    wss.on('connection', (ws) => {
        ws.on('error', (err) => console.error('[WS] error:', err));
        // Server-to-client only: clients receive TRACKS_ADDED broadcasts.
        // No inbound message handling needed.
        ws.send(JSON.stringify({ type: 'CONNECTED' }));
    });

    console.log('   WebSocket ready on /ws');
    return wss;
}

/** Broadcast a JSON payload to every connected client. */
function broadcast(data) {
    if (!wss) return;
    const msg = JSON.stringify(data);
    wss.clients.forEach((client) => {
        if (client.readyState === 1) client.send(msg);
    });
}

module.exports = { initWebSocketServer, broadcast };