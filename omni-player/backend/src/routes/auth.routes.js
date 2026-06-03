'use strict';

const { Router } = require('express');
const ctrl       = require('../controllers/auth.controller');

const router = Router();

router.post('/register', ctrl.register); // POST /api/auth/register
router.post('/login',    ctrl.login);    // POST /api/auth/login

module.exports = router;
