'use strict';

/**
 * Tracks CRUD — PostgreSQL Integration Tests
 *
 * Tests the full Create / Read / Update / Delete lifecycle of the Tracks
 * master table through the service layer (which uses Sequelize + PostgreSQL).
 *
 * A unique TEST_MARKER is embedded in every title / artist / album name so
 * that test rows can be identified and cleaned up in afterAll without
 * disturbing real data.
 */

const {
    createTrack,
    listTracks,
    getTrack,
    updateTrack,
    deleteTrack,
} = require('../src/services/tracks.service');

const db = require('../models');
const { Op } = require('sequelize');

// ── Unique marker so test rows are easy to find and delete ────────────────────
const TEST_MARKER = `__test_${Date.now()}__`;

// Track IDs created during the suite — collected here for afterAll cleanup
const createdIds = [];

// ─────────────────────────────────────────────────────────────────────────────

afterAll(async () => {
    // Delete every track created by the tests
    if (createdIds.length) {
        await db.Track.destroy({ where: { id: createdIds }, force: true });
    }

    // Purge orphaned albums and artists that carry the test marker
    await db.Album.destroy({
        where: { title: { [Op.like]: `%${TEST_MARKER}%` } },
        force: true,
    });
    await db.Artist.destroy({
        where: { name: { [Op.like]: `%${TEST_MARKER}%` } },
        force: true,
    });

    await db.sequelize.close();
});

// ═══════════════════════════════════════════════════════════════════════════════
// CREATE
// ═══════════════════════════════════════════════════════════════════════════════

describe('CREATE — inserting tracks into the database', () => {
    it('persists a valid track with artist and album (3NF chain)', async () => {
        const result = await createTrack({
            title:    `My Track ${TEST_MARKER}`,
            artist:   `Artist ${TEST_MARKER}`,
            album:    `Album ${TEST_MARKER}`,
            genre:    'Electronic',
            duration: '3:45',
            bitrate:  '320 kbps',
            source:   '☁️ Cloud',
        });

        expect(result.status).toBe(201);
        expect(result.data).toBeDefined();
        expect(result.data.id).toBeGreaterThan(0);
        expect(result.data.title).toBe(`My Track ${TEST_MARKER}`);

        // 3NF: album and artist must be properly joined
        expect(result.data.Album).toBeDefined();
        expect(result.data.Album.title).toBe(`Album ${TEST_MARKER}`);
        expect(result.data.Album.Artist).toBeDefined();
        expect(result.data.Album.Artist.name).toBe(`Artist ${TEST_MARKER}`);

        createdIds.push(result.data.id);
    });

    it('reuses an existing artist/album row instead of duplicating it', async () => {
        const sharedArtist = `Shared Artist ${TEST_MARKER}`;
        const sharedAlbum  = `Shared Album ${TEST_MARKER}`;

        const first = await createTrack({
            title: `Track A ${TEST_MARKER}`, artist: sharedArtist, album: sharedAlbum,
        });
        const second = await createTrack({
            title: `Track B ${TEST_MARKER}`, artist: sharedArtist, album: sharedAlbum,
        });

        createdIds.push(first.data.id, second.data.id);

        // Both tracks must point to the SAME album and artist rows
        expect(first.data.Album.id).toBe(second.data.Album.id);
        expect(first.data.Album.Artist.id).toBe(second.data.Album.Artist.id);
    });

    it('returns 400 when the title is missing', async () => {
        const result = await createTrack({
            artist: `Artist ${TEST_MARKER}`,
            genre:  'Rock',
        });

        expect(result.status).toBe(400);
        expect(result.errors).toBeDefined();
    });
});

// ═══════════════════════════════════════════════════════════════════════════════
// READ
// ═══════════════════════════════════════════════════════════════════════════════

describe('READ — fetching tracks from the database', () => {
    let seedId; // ID of the track created as test data for this block

    beforeAll(async () => {
        const result = await createTrack({
            title:  `Read Seed ${TEST_MARKER}`,
            artist: `Artist ${TEST_MARKER}`,
            album:  `Album ${TEST_MARKER}`,
            genre:  'Jazz',
        });
        seedId = result.data.id;
        createdIds.push(seedId);
    });

    it('retrieves a single track by ID with joined album and artist', async () => {
        const result = await getTrack(seedId);

        expect(result.error).toBeUndefined();
        expect(result.data).toBeDefined();
        expect(result.data.id).toBe(seedId);
        expect(result.data.Album).toBeDefined();
        expect(result.data.Album.Artist).toBeDefined();
    });

    it('returns paginated results that include the seeded track', async () => {
        const result = await listTracks({ page: 1, limit: 100 });

        expect(result.data).toBeDefined();
        expect(Array.isArray(result.data)).toBe(true);
        expect(result.pagination).toBeDefined();
        expect(result.pagination.total).toBeGreaterThan(0);

        const found = result.data.some(t => t.id === seedId);
        expect(found).toBe(true);
    });

    it('honours the limit parameter — returns no more rows than requested', async () => {
        const result = await listTracks({ page: 1, limit: 2 });

        expect(result.data.length).toBeLessThanOrEqual(2);
        expect(result.pagination.limit).toBe(2);
    });

    it('returns 404 for an ID that does not exist', async () => {
        const result = await getTrack(9_999_999);

        expect(result.status).toBe(404);
        expect(result.error).toMatch(/not found/i);
    });

    it('returns 400 for a non-numeric ID', async () => {
        const result = await getTrack('not-a-number');

        expect(result.status).toBe(400);
    });
});

// ═══════════════════════════════════════════════════════════════════════════════
// UPDATE
// ═══════════════════════════════════════════════════════════════════════════════

describe('UPDATE — modifying existing tracks in the database', () => {
    let seedId;

    beforeAll(async () => {
        const result = await createTrack({
            title:  `Update Seed ${TEST_MARKER}`,
            artist: `Artist ${TEST_MARKER}`,
            album:  `Album ${TEST_MARKER}`,
            genre:  'Classical',
        });
        seedId = result.data.id;
        createdIds.push(seedId);
    });

    it('updates the title field and persists it to the DB', async () => {
        const newTitle = `Renamed ${TEST_MARKER}`;
        const result   = await updateTrack(seedId, { title: newTitle });

        expect(result.error).toBeUndefined();
        expect(result.data.title).toBe(newTitle);

        // Verify the change survived a fresh DB fetch
        const fetched = await getTrack(seedId);
        expect(fetched.data.title).toBe(newTitle);
    });

    it('updates genre and bitrate independently', async () => {
        const result = await updateTrack(seedId, { genre: 'Hip-Hop', bitrate: '256 kbps' });

        expect(result.data.genre).toBe('Hip-Hop');
        expect(result.data.bitrate).toBe('256 kbps');
    });

    it('resolves 3NF tables when the artist name is changed', async () => {
        const newArtist = `Updated Artist ${TEST_MARKER}`;
        const result    = await updateTrack(seedId, { artist: newArtist });

        expect(result.data.Album.Artist.name).toBe(newArtist);
    });

    it('returns 404 when updating a track that does not exist', async () => {
        const result = await updateTrack(9_999_999, { title: 'Ghost Track' });

        expect(result.status).toBe(404);
    });
});

// ═══════════════════════════════════════════════════════════════════════════════
// DELETE
// ═══════════════════════════════════════════════════════════════════════════════

describe('DELETE — removing tracks from the database', () => {
    it('deletes a track and confirms it is no longer retrievable', async () => {
        // Create a dedicated track just for this deletion test
        const created = await createTrack({
            title:  `Delete Me ${TEST_MARKER}`,
            artist: `Artist ${TEST_MARKER}`,
            album:  `Album ${TEST_MARKER}`,
            genre:  'Pop',
        });
        const id = created.data.id;

        const deleteResult = await deleteTrack(id);
        expect(deleteResult.error).toBeUndefined();
        expect(deleteResult.data.message).toMatch(/deleted/i);

        // The track must now be gone from the DB
        const fetchResult = await getTrack(id);
        expect(fetchResult.status).toBe(404);
    });

    it('returns 404 when deleting a track that does not exist', async () => {
        const result = await deleteTrack(9_999_999);

        expect(result.status).toBe(404);
        expect(result.error).toMatch(/not found/i);
    });

    it('returns 400 for a non-numeric ID', async () => {
        const result = await deleteTrack('bad-id');

        expect(result.status).toBe(400);
    });
});
