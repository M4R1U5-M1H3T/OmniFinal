'use strict';

const statsSvc = require('../services/statistics.service');
const tracksSvc = require('../services/tracks.service'); // We need this for recordPlay

// ─── GET /api/statistics/genres ───────────────────────────────────────────────
async function getGenres(req, res) {
    try {
        const data = await statsSvc.getGenreStatistics();
        return res.status(200).json({ data });
    } catch (err) {
        return res.status(500).json({ error: 'Failed to fetch genre statistics' });
    }
}

// ─── POST /api/statistics/play/:id ────────────────────────────────────────────
async function recordPlay(req, res) {
    // We use the new logic in tracks service that hits the DB and trigger
    const result = await tracksSvc.recordPlay(req.params.id);
    if (result.error) return res.status(result.status).json({ error: result.error });
    return res.status(201).json(result.data);
}

// ─── GET /api/statistics/plays ────────────────────────────────────────────────
async function getPlays(req, res) {
    try {
        const data = await statsSvc.getPlayStatistics();
        return res.status(200).json({ data });
    } catch (err) {
        return res.status(500).json({ error: 'Failed to fetch play statistics' });
    }
}

module.exports = { getGenres, recordPlay, getPlays };