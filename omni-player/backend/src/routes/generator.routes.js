'use strict';

const { Router } = require('express');
const ctrl       = require('../controllers/generator.controller');

const router = Router();

router.post('/start',  ctrl.startGenerator);
router.post('/stop',   ctrl.stopGenerator);
router.get('/status',  ctrl.getStatus);

module.exports = router;