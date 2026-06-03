'use strict';

const { verifyToken } = require('../services/auth.service');

/**
 * actorExtract — extracts user identity from the JWT Bearer token.
 *
 * This is an optional, non-blocking middleware that sets req.actor when
 * a valid token is present. Routes that require authentication should
 * use the requireAuth middleware from jwtAuth.js instead.
 *
 * Falls back to X-User-Id / X-User-Role headers only if no Bearer token
 * is present (backwards compatibility during migration).
 */
module.exports = function actorExtract(req, _res, next) {
    // First: try JWT Bearer token
    const authHeader = req.headers['authorization'];
    if (authHeader && authHeader.startsWith('Bearer ')) {
        const token   = authHeader.slice(7);
        const payload = verifyToken(token);
        if (payload) {
            req.actor = {
                id:          payload.sub,
                role:        payload.role.toLowerCase(),
                permissions: payload.permissions || [],
            };
            return next();
        }
    }

    // Fallback: legacy headers (will be removed in a future version)
    const rawId = req.headers['x-user-id'];
    const role  = req.headers['x-user-role'];
    const id    = parseInt(rawId, 10);
    if (!isNaN(id) && id > 0 && role) {
        req.actor = { id, role: role.toLowerCase(), permissions: [] };
    }

    next();
};
