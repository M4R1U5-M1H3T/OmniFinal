'use strict';

const { verifyToken } = require('../services/auth.service');

/**
 * jwtAuth — verifies the Bearer token in the Authorization header.
 *
 * Sets req.actor = { id, role, permissions } on success.
 * Returns 401 if the token is missing or invalid.
 */
function requireAuth(req, res, next) {
    const authHeader = req.headers['authorization'];
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Authentication required. Please log in.' });
    }

    const token   = authHeader.slice(7); // remove "Bearer "
    const payload = verifyToken(token);

    if (!payload) {
        return res.status(401).json({ error: 'Invalid or expired token. Please log in again.' });
    }

    req.actor = {
        id:          payload.sub,
        role:        payload.role,
        permissions: payload.permissions || [],
    };

    next();
}

/**
 * requireRole — after requireAuth, checks that the actor has a specific role.
 * Usage: router.get('/admin/logs', requireAuth, requireRole('admin'), ctrl.getLogs)
 */
function requireRole(...roles) {
    return (req, res, next) => {
        if (!req.actor || !roles.includes(req.actor.role)) {
            return res.status(403).json({ error: 'Forbidden. Insufficient permissions.' });
        }
        next();
    };
}

module.exports = { requireAuth, requireRole };
