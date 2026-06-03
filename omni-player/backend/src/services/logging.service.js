'use strict';

/**
 * Logging Service
 *
 * Persists one ActivityLog row per user action.
 * After each write it fires the detection engine asynchronously so
 * the caller never has to wait for threat analysis.
 *
 * Log entry format (mirrors the assignment spec):
 *   USER_ID : ROLE [admin|user] : ACTION : METADATA(JSON) : TIMESTAMP
 */

const { ActivityLog } = require('../../models');

// Lazy-loaded to avoid circular requires (logging ↔ detection)
let detection;
function getDetection() {
    if (!detection) detection = require('./detection.service');
    return detection;
}

/**
 * Persist a user action to the ActivityLogs table.
 *
 * @param {number} userId   - The acting user's PK
 * @param {string} role     - 'admin' | 'user'
 * @param {string} action   - e.g. 'CREATE_TRACK', 'LOGIN', 'SEND_CHAT'
 * @param {object} metadata - Optional extra context (track id, path, etc.)
 * @param {string} ip       - Request IP address
 */
async function logAction(userId, role, action, metadata = null, ip = null) {
    try {
        await ActivityLog.create({
            user_id:    userId,
            role_name:  role,
            action,
            metadata:   metadata ? JSON.stringify(metadata) : null,
            ip_address: ip || null,
        });

        // Trigger detection in the background — never blocks the request
        getDetection().analyze(userId).catch(err =>
            console.error('[DETECTION] analysis error:', err.message)
        );
    } catch (err) {
        // Logging must never crash the main request path
        console.error('[LOG] failed to write ActivityLog:', err.message);
    }
}

/**
 * Retrieve paginated activity logs (newest first) for the admin panel.
 */
async function getRecentLogs({ page = 1, limit = 50 } = {}) {
    const { User } = require('../../models');
    const offset = (page - 1) * limit;

    const { count, rows } = await ActivityLog.findAndCountAll({
        include: [{ model: User, as: 'User', attributes: ['username'] }],
        order:   [['createdAt', 'DESC']],
        limit,
        offset,
    });

    return {
        data: rows.map(r => ({
            id:        r.id,
            userId:    r.user_id,
            username:  r.User?.username ?? '—',
            role:      r.role_name,
            action:    r.action,
            metadata:  r.metadata ? JSON.parse(r.metadata) : null,
            ip:        r.ip_address,
            timestamp: r.createdAt,
        })),
        total: count,
        page,
        limit,
    };
}

module.exports = { logAction, getRecentLogs };
