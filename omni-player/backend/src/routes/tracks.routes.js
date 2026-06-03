'use strict';

const { Router }              = require('express');
const ctrl                    = require('../controllers/tracks.controller');
const { recordPlay }          = require('../controllers/tracks.controller');
const log                     = require('../middleware/activityLogger');
const { requireAuth }         = require('../middleware/jwtAuth');

const router = Router();

// Public read routes
router.get('/',    requireAuth, ctrl.list);
router.get('/:id', requireAuth, ctrl.get);

// Mutating routes — require valid JWT
router.post('/',
    requireAuth,
    log('CREATE_TRACK', req => ({ title: req.body.title, artist: req.body.artist })),
    ctrl.create
);

router.put('/:id',
    requireAuth,
    log('UPDATE_TRACK', req => ({ trackId: req.params.id, fields: Object.keys(req.body) })),
    ctrl.update
);

router.delete('/:id',
    requireAuth,
    log('DELETE_TRACK', req => ({ trackId: req.params.id })),
    ctrl.remove
);

router.post('/:id/play',
    requireAuth,
    log('PLAY_TRACK', req => ({ trackId: req.params.id })),
    recordPlay
);

module.exports = router;
