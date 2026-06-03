'use strict';

const { Router }       = require('express');
const tracksRouter     = require('./tracks.routes');
const statisticsRouter = require('./statistics.routes');
const generatorRouter  = require('./generator.routes');
const authRouter       = require('./auth.routes');
const adminRouter      = require('./admin.routes');

const router = Router();

router.use('/tracks',     tracksRouter);
router.use('/statistics', statisticsRouter);
router.use('/generator',  generatorRouter);
router.use('/auth',       authRouter);
router.use('/admin',      adminRouter);

module.exports = router;