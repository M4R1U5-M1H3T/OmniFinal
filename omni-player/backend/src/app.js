'use strict';
const cors    = require('cors');
const express = require('express');
const apiRouter = require('./routes');

const app = express();

// ── CORS: allow the frontend origin(s) ───────────────────────────────────────
const corsOptions = {
    origin: true,                       // reflect origin (works for LAN IPs)
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-User-Id', 'X-User-Role'],
    credentials: true,
};
app.use(cors(corsOptions));
app.options('*', cors(corsOptions));    // handle pre-flight for all routes

app.use(express.json());

// Attach req.actor from JWT Bearer token (or legacy headers as fallback)
const actorExtract = require('./middleware/actorExtract');
app.use(actorExtract);

app.use('/api', apiRouter);

app.use((_req, res) => res.status(404).json({ error: 'Route not found.' }));

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error.' });
});

module.exports = app;
