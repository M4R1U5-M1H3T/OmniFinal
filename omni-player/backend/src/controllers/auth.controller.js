'use strict';

const svc     = require('../services/auth.service');
const logging = require('../services/logging.service');

// POST /api/auth/register
async function register(req, res) {
    try {
        const result = await svc.register(req.body);
        if (result.error) return res.status(result.status).json({ error: result.error });

        // Log successful registration
        const ip = req.headers['x-forwarded-for']?.split(',')[0] || req.ip;
        logging.logAction(result.data.id, result.data.role, 'REGISTER', {
            username: result.data.username,
        }, ip).catch(() => {});

        return res.status(result.status).json(result.data);
    } catch (err) {
        console.error('[auth] register error:', err);
        return res.status(500).json({ error: 'Internal server error.' });
    }
}

// POST /api/auth/login
async function login(req, res) {
    const ip = req.headers['x-forwarded-for']?.split(',')[0] || req.ip;

    try {
        const result = await svc.login(req.body);

        if (result.error) {
            // Attempt to log the failure against the matching user (if one exists)
            const { User } = require('../../models');
            const suspect  = await User.findOne({ where: { email: req.body.email || '' } })
                                       .catch(() => null);
            if (suspect) {
                logging.logAction(suspect.id, 'user', 'LOGIN_FAILED', {
                    email: req.body.email,
                }, ip).catch(() => {});
            }

            return res.status(result.status).json({ error: result.error });
        }

        // Successful login
        logging.logAction(result.data.id, result.data.role, 'LOGIN', {
            username: result.data.username,
        }, ip).catch(() => {});

        return res.status(200).json(result.data);
    } catch (err) {
        console.error('[auth] login error:', err);
        return res.status(500).json({ error: 'Internal server error.' });
    }
}

module.exports = { register, login };
