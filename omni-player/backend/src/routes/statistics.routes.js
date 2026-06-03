'use strict';

const { Router } = require('express');
const ctrl       = require('../controllers/statistics.controller');

const router = Router();

router.get('/genres',     ctrl.getGenres);   // GET  /api/statistics/genres
router.get('/plays',      ctrl.getPlays);    // GET  /api/statistics/plays
router.post('/play/:id',  ctrl.recordPlay);  // POST /api/statistics/play/:id

module.exports = router;