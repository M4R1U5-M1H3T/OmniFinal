'use strict';

const svc = require('../services/tracks.service');

// ─── GET /api/tracks?page=1&limit=5&genre=Rock ───────────────────────────────
async function list(req, res) {
    // Notice we added the genre query here so your filter works!
    const result = await svc.listTracks({
        page: req.query.page,
        limit: req.query.limit,
        genre: req.query.genre
    });

    if (result.error) return res.status(result.status).json({ error: result.error });
    return res.status(200).json(result);
}

// ─── GET /api/tracks/:id ──────────────────────────────────────────────────────
async function get(req, res) {
    const result = await svc.getTrack(req.params.id);
    if (result.error) return res.status(result.status).json({ error: result.error });
    return res.status(200).json(result.data);
}

// ─── POST /api/tracks ─────────────────────────────────────────────────────────
async function create(req, res) {
    const result = await svc.createTrack(req.body);
    if (result.errors) return res.status(result.status).json({ errors: result.errors });
    if (result.error) return res.status(result.status).json({ error: result.error }); // Catch DB errors
    return res.status(201).json(result.data);
}

// ─── PUT /api/tracks/:id ──────────────────────────────────────────────────────
async function update(req, res) {
    const result = await svc.updateTrack(req.params.id, req.body);
    if (result.error)  return res.status(result.status).json({ error: result.error });
    if (result.errors) return res.status(result.status).json({ errors: result.errors });
    return res.status(200).json(result.data);
}

// ─── DELETE /api/tracks/:id ───────────────────────────────────────────────────
async function remove(req, res) {
    const result = await svc.deleteTrack(req.params.id);
    if (result.error) return res.status(result.status).json({ error: result.error });
    return res.status(200).json(result.data);
}

// ─── POST /api/tracks/:id/play ────────────────────────────────────────────────
async function recordPlay(req, res) {
    const result = await svc.recordPlay(req.params.id);
    if (result.error) return res.status(result.status).json({ error: result.error });
    return res.status(201).json(result.data);
}

module.exports = { list, get, create, update, remove, recordPlay };