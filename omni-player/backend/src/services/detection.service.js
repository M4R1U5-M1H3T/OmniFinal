'use strict';

/**
 * Detection Service — Malevolent Behaviour Engine
 *
 * After every log entry, analyze() is called with the acting user's ID.
 * It runs a set of time-windowed rules against ActivityLogs and, when a
 * rule fires, creates a SuspiciousUser incident (if one is not already
 * open for the same reason in the past 24 hours).
 *
 * Rules
 * ─────────────────────────────────────────────────────────────────────────────
 * RAPID_DELETES          ≥ 5  DELETE_TRACK actions  in the last 10 minutes
 * HIGH_FREQUENCY         ≥ 50 any actions            in the last  5 minutes
 * AUTH_BRUTEFORCE        ≥ 5  LOGIN_FAILED actions   in the last 15 minutes
 * UNAUTHORIZED_PROBING   ≥ 3  UNAUTHORIZED_ACCESS    in the last 30 minutes
 * ─────────────────────────────────────────────────────────────────────────────
 */

const { ActivityLog, SuspiciousUser } = require('../../models');
const { Op }                           = require('sequelize');

const RULES = [
    {
        reason:  'RAPID_DELETES',
        details: 'Deleted 5 or more tracks within a 10-minute window.',
        action:  'DELETE_TRACK',
        limit:   5,
        windowMs: 10 * 60 * 1000,
    },
    {
        reason:  'HIGH_FREQUENCY',
        details: 'Generated 50 or more requests within a 5-minute window.',
        action:  null,          // null = count ALL actions
        limit:   50,
        windowMs: 5 * 60 * 1000,
    },
    {
        reason:  'AUTH_BRUTEFORCE',
        details: 'Made 5 or more failed login attempts within 15 minutes.',
        action:  'LOGIN_FAILED',
        limit:   5,
        windowMs: 15 * 60 * 1000,
    },
    {
        reason:  'UNAUTHORIZED_PROBING',
        details: 'Attempted to access restricted admin endpoints 3 or more times within 30 minutes.',
        action:  'UNAUTHORIZED_ACCESS',
        limit:   3,
        windowMs: 30 * 60 * 1000,
    },
];

/** Prevent duplicate open incidents for the same user+reason within 24 h. */
const DEDUP_WINDOW_MS = 24 * 60 * 60 * 1000;

async function analyze(userId) {
    const now = Date.now();

    for (const rule of RULES) {
        const since = new Date(now - rule.windowMs);

        const where = {
            user_id:   userId,
            createdAt: { [Op.gte]: since },
        };
        if (rule.action) where.action = rule.action;

        const count = await ActivityLog.count({ where });

        if (count >= rule.limit) {
            // Avoid creating duplicate incidents
            const existing = await SuspiciousUser.findOne({
                where: {
                    user_id:     userId,
                    reason:      rule.reason,
                    is_resolved: false,
                    createdAt:   { [Op.gte]: new Date(now - DEDUP_WINDOW_MS) },
                },
            });

            if (!existing) {
                await SuspiciousUser.create({
                    user_id: userId,
                    reason:  rule.reason,
                    details: `${rule.details} (triggered at ${new Date().toISOString()}, count=${count})`,
                });

                console.log(`[DETECTION] ⚠  user ${userId} flagged → ${rule.reason} (count=${count})`);
            }
        }
    }
}

module.exports = { analyze };
