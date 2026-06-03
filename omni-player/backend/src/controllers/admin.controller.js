'use strict';

const { SuspiciousUser, User } = require('../../models');
const { getRecentLogs }        = require('../services/logging.service');

/** Guard: only admin actors may call admin endpoints. */
function requireAdmin(req, res) {
    if (!req.actor || req.actor.role !== 'admin') {
        // Log the probe if we know who is asking
        if (req.actor) {
            const logging = require('../services/logging.service');
            logging.logAction(req.actor.id, req.actor.role, 'UNAUTHORIZED_ACCESS', {
                path:   req.path,
                method: req.method,
            }).catch(() => {});
        }
        res.status(403).json({ error: 'Admin access required.' });
        return false;
    }
    return true;
}

// GET /api/admin/logs?page=1&limit=50
async function getLogs(req, res) {
    if (!requireAdmin(req, res)) return;
    try {
        const page  = Math.max(1, parseInt(req.query.page,  10) || 1);
        const limit = Math.min(100, parseInt(req.query.limit, 10) || 50);
        const result = await getRecentLogs({ page, limit });
        return res.json(result);
    } catch (err) {
        console.error('[admin] getLogs error:', err);
        return res.status(500).json({ error: 'Failed to fetch logs.' });
    }
}

// GET /api/admin/suspicious
async function getSuspicious(req, res) {
    if (!requireAdmin(req, res)) return;
    try {
        const rows = await SuspiciousUser.findAll({
            include: [{ model: User, as: 'User', attributes: ['id', 'username', 'email'] }],
            order:   [['createdAt', 'DESC']],
        });

        const data = rows.map(r => ({
            id:          r.id,
            userId:      r.user_id,
            username:    r.User?.username ?? '—',
            email:       r.User?.email    ?? '—',
            reason:      r.reason,
            details:     r.details,
            isResolved:  r.is_resolved,
            resolvedAt:  r.resolved_at,
            flaggedAt:   r.createdAt,
        }));

        return res.json(data);
    } catch (err) {
        console.error('[admin] getSuspicious error:', err);
        return res.status(500).json({ error: 'Failed to fetch observation list.' });
    }
}

// PATCH /api/admin/suspicious/:id/resolve
async function resolveIncident(req, res) {
    if (!requireAdmin(req, res)) return;
    try {
        const incident = await SuspiciousUser.findByPk(req.params.id);
        if (!incident) return res.status(404).json({ error: 'Incident not found.' });

        await incident.update({ is_resolved: true, resolved_at: new Date() });
        return res.json({ message: 'Incident resolved.', id: incident.id });
    } catch (err) {
        console.error('[admin] resolveIncident error:', err);
        return res.status(500).json({ error: 'Failed to resolve incident.' });
    }
}

module.exports = { getLogs, getSuspicious, resolveIncident };
