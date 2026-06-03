'use strict';

/**
 * activityLogger — middleware factory for per-route action logging.
 *
 * Usage:
 *   router.post('/', activityLogger('CREATE_TRACK', req => ({ title: req.body.title })), ctrl.create);
 *
 * The log entry is written AFTER the response finishes (using res.on('finish'))
 * so it captures the actual HTTP status code.  Only 2xx responses are logged
 * as successful actions; non-2xx are not logged here (failed auth is handled
 * directly in the auth controller).
 *
 * @param {string}   action      - Action name constant (e.g. 'DELETE_TRACK')
 * @param {Function} [getMeta]   - Optional: (req) => object with extra context
 */

const logging = require('../services/logging.service');

module.exports = function activityLogger(action, getMeta) {
    return (req, res, next) => {
        res.on('finish', () => {
            if (!req.actor) return;                    // unauthenticated — skip
            if (res.statusCode < 200 || res.statusCode >= 300) return; // failed — skip

            const metadata = getMeta ? getMeta(req) : undefined;
            const ip       = req.headers['x-forwarded-for']?.split(',')[0] || req.ip;

            logging.logAction(req.actor.id, req.actor.role, action, metadata, ip)
                   .catch(() => {}); // never throws
        });

        next();
    };
};
