'use strict';

const svc = require('../services/generator.service');

function startGenerator(req, res) {
    const { batchSize, intervalMs } = req.body || {};
    const started = svc.start({ batchSize, intervalMs });
    if (!started) return res.status(409).json({ error: 'Generator is already running.' });
    return res.status(200).json({ message: 'Generator started.', ...svc.getStatus() });
}

function stopGenerator(req, res) {
    const stopped = svc.stop();
    if (!stopped) return res.status(409).json({ error: 'Generator is not running.' });
    return res.status(200).json({ message: 'Generator stopped.', ...svc.getStatus() });
}

function getStatus(req, res) {
    return res.status(200).json(svc.getStatus());
}

module.exports = { startGenerator, stopGenerator, getStatus };