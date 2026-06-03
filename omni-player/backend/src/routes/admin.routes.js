'use strict';

const { Router }      = require('express');
const ctrl            = require('../controllers/admin.controller');
const { requireAuth, requireRole } = require('../middleware/jwtAuth');

const router = Router();

// All admin routes require a valid JWT AND the 'admin' role
router.get('/logs',                     requireAuth, requireRole('admin'), ctrl.getLogs);
router.get('/suspicious',               requireAuth, requireRole('admin'), ctrl.getSuspicious);
router.patch('/suspicious/:id/resolve', requireAuth, requireRole('admin'), ctrl.resolveIncident);

module.exports = router;
