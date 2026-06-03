'use strict';

const { faker }          = require('@faker-js/faker');
const { createTrack }    = require('./tracks.service');   // writes to PostgreSQL
const { broadcast }      = require('./websocket.service');

const VALID_SOURCES  = ['☁️ Cloud', '📁 Local'];
const VALID_BITRATES = ['128 kbps', '192 kbps', '256 kbps', '320 kbps'];
const GENRES = [
    'Rock', 'Pop', 'Jazz', 'Classical', 'Hip-Hop',
    'Electronic', 'Country', 'R&B', 'Grunge', 'Metal',
];

let intervalId = null;
let isRunning  = false;
let _batchSize = 2;

function generateFakeTrack() {
    const min = faker.number.int({ min: 1, max: 9 });
    const sec = faker.number.int({ min: 0, max: 59 }).toString().padStart(2, '0');
    return {
        title:   faker.music.songName(),
        artist:  faker.person.fullName(),
        source:  faker.helpers.arrayElement(VALID_SOURCES),
        genre:   faker.helpers.arrayElement(GENRES),
        album:   faker.music.genre() + ' Collection',
        duration:`${min}:${sec} min`,
        bitrate: faker.helpers.arrayElement(VALID_BITRATES),
        about:   faker.lorem.sentence(),
    };
}

/**
 * One generator tick: create batchSize tracks in PostgreSQL, then broadcast
 * them to all connected WebSocket clients so the Library updates in real time.
 */
async function tick() {
    const created = [];

    for (let i = 0; i < _batchSize; i++) {
        const fakeTrack = generateFakeTrack();
        const result    = await createTrack(fakeTrack);

        if (result.data) {
            // Serialize to a plain object so JSON.stringify never hits
            // Sequelize's internal circular references inside broadcast()
            created.push(result.data.toJSON ? result.data.toJSON() : result.data);
        } else {
            // Validation or DB error — log it so we can diagnose
            console.error('[Generator] createTrack failed:', result.errors || result.error);
        }
    }

    if (created.length > 0) {
        broadcast({ type: 'TRACKS_ADDED', payload: created });
        console.log(`[Generator] ✓ persisted ${created.length} track(s) to PostgreSQL`);
    }
}

function start({ batchSize = 2, intervalMs = 5000 } = {}) {
    if (isRunning) return false;
    _batchSize = batchSize;
    isRunning  = true;

    // Run the first tick immediately so the user sees something right away
    tick().catch(err => console.error('[Generator] tick error:', err.message));

    intervalId = setInterval(() => {
        tick().catch(err => console.error('[Generator] tick error:', err.message));
    }, intervalMs);

    return true;
}

function stop() {
    if (!isRunning) return false;
    clearInterval(intervalId);
    intervalId = null;
    isRunning  = false;
    return true;
}

function getStatus() {
    return { isRunning };
}

module.exports = { start, stop, getStatus };
