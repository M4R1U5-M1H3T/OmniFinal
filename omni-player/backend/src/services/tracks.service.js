'use strict';

const { validateTrack } = require('../validators/track.validator');
const { Track, Album, Artist, PlayEvent } = require('../../models'); // Your new PostgreSQL models!

const DEFAULT_PAGE  = 1;
const DEFAULT_LIMIT = 5;
const MAX_LIMIT     = 100;
const MIN_LIMIT     = 1;

function parsePositiveInt(value, fallback) {
    const n = parseInt(value, 10);
    return isNaN(n) ? fallback : n;
}

/**
 * Return a paginated slice of all tracks.
 */
async function listTracks({ page, limit, genre } = {}) {
    try {
        const limitNum = Math.min(MAX_LIMIT, Math.max(MIN_LIMIT, parsePositiveInt(limit, DEFAULT_LIMIT)));
        const pageNum = Math.max(1, parsePositiveInt(page, DEFAULT_PAGE));
        const offset = (pageNum - 1) * limitNum;

        // Build the database query
        const queryOptions = {
            limit: limitNum,
            offset: offset,
            include: [
                {
                    model: Album,
                    include: [Artist] // This automatically JOINs the Album and Artist tables!
                }
            ],
            order: [['id', 'ASC']]
        };

        // Fulfills the "Basic Filters" assignment requirement!
        if (genre) {
            queryOptions.where = { genre };
        }

        // findAndCountAll is perfect for pagination; it returns total rows and the data
        const { count, rows } = await Track.findAndCountAll(queryOptions);
        const totalPages = Math.max(1, Math.ceil(count / limitNum));
        const finalPageNum = Math.min(totalPages, pageNum);

        return {
            data: rows,
            pagination: { page: finalPageNum, limit: limitNum, total: count, totalPages },
        };
    } catch (error) {
        console.error("DB Error in listTracks:", error);
        return { error: 'Database error fetching tracks.', status: 500 };
    }
}

/**
 * Find a single track by numeric id.
 */
async function getTrack(rawId) {
    const id = parseInt(rawId, 10);
    if (isNaN(id)) return { error: 'ID must be a positive integer.', status: 400 };

    try {
        const track = await Track.findByPk(id, {
            include: [{ model: Album, include: [Artist] }]
        });

        if (!track) return { error: `Track with id ${id} not found.`, status: 404 };
        return { data: track };
    } catch (error) {
        console.error("DB Error in getTrack:", error);
        return { error: 'Database error fetching track.', status: 500 };
    }
}

/**
 * Create a new track after validating the body.
 */
async function createTrack(body = {}) {
    const { isValid, errors } = validateTrack(body, true);
    if (!isValid) return { errors, status: 400 };

    try {
        // 1. Find or Create the Artist (3NF magic!)
        const artistName = String(body.artist || 'Unknown Artist').trim();
        const [artistRecord] = await Artist.findOrCreate({
            where: { name: artistName }
        });

        // 2. Find or Create the Album (Linked to the Artist)
        const albumTitle = String(body.album || 'Unknown Album').trim();
        const [albumRecord] = await Album.findOrCreate({
            where: { title: albumTitle, artist_id: artistRecord.id }
        });

        // 3. Finally, create the Track (Linked to the Album)
        const track = await Track.create({
            title:    String(body.title).trim(),
            album_id: albumRecord.id,
            source:   body.source   || '☁️ Cloud',
            genre:    body.genre    !== undefined ? String(body.genre)  : '',
            duration: body.duration !== undefined && body.duration !== '' ? String(body.duration).trim() : '0:00 min',
            bitrate:  body.bitrate  || '320 kbps',
            about:    body.about    !== undefined ? String(body.about)  : '',
        });

        // Fetch the newly created track with its joined artist/album to return to the user
        const fullTrack = await Track.findByPk(track.id, {
            include: [{ model: Album, include: [Artist] }]
        });

        return { data: fullTrack, status: 201 };
    } catch (error) {
        console.error("DB Error in createTrack:", error);
        return { error: 'Database error creating track.', status: 500 };
    }
}

/**
 * Apply a partial update to an existing track.
 */
async function updateTrack(rawId, body = {}) {
    const id = parseInt(rawId, 10);
    if (isNaN(id)) return { error: 'ID must be a positive integer.', status: 400 };

    const { isValid, errors } = validateTrack(body, false);
    if (!isValid) return { errors, status: 400 };

    try {
        const track = await Track.findByPk(id);
        if (!track) return { error: `Track with id ${id} not found.`, status: 404 };

        const updates = {};
        if (body.title !== undefined) updates.title = String(body.title).trim();
        if (body.source !== undefined) updates.source = body.source;
        if (body.genre !== undefined) updates.genre = String(body.genre);
        if (body.duration !== undefined) updates.duration = String(body.duration).trim();
        if (body.bitrate !== undefined) updates.bitrate = body.bitrate;
        if (body.about !== undefined) updates.about = String(body.about);

        // If they are updating the artist or album, we need to handle the relational tables again
        if (body.artist !== undefined || body.album !== undefined) {
            // First, get the current album to see what we are dealing with
            const currentAlbum = await Album.findByPk(track.album_id, { include: [Artist] });

            const newArtistName = body.artist !== undefined ? String(body.artist).trim() : currentAlbum.Artist.name;
            const newAlbumTitle = body.album !== undefined ? String(body.album).trim() : currentAlbum.title;

            const [artistRecord] = await Artist.findOrCreate({ where: { name: newArtistName } });
            const [albumRecord] = await Album.findOrCreate({ where: { title: newAlbumTitle, artist_id: artistRecord.id } });

            updates.album_id = albumRecord.id;
        }

        await track.update(updates);

        // Return the fresh, fully-joined track
        const updatedTrack = await Track.findByPk(id, {
            include: [{ model: Album, include: [Artist] }]
        });

        return { data: updatedTrack };
    } catch (error) {
        console.error("DB Error in updateTrack:", error);
        return { error: 'Database error updating track.', status: 500 };
    }
}

/**
 * Remove a track by id.
 */
async function deleteTrack(rawId) {
    const id = parseInt(rawId, 10);
    if (isNaN(id)) return { error: 'ID must be a positive integer.', status: 400 };

    try {
        const track = await Track.findByPk(id);
        if (!track) return { error: `Track with id ${id} not found.`, status: 404 };

        await track.destroy(); // Removes it from the PostgreSQL database
        return { data: { message: `Track ${id} deleted successfully.` } };
    } catch (error) {
        console.error("DB Error in deleteTrack:", error);
        return { error: 'Database error deleting track.', status: 500 };
    }
}

/**
 * Record a play event for a track to trigger the statistics update.
 */
async function recordPlay(rawId) {
    const id = parseInt(rawId, 10);
    if (isNaN(id)) return { error: 'ID must be a positive integer.', status: 400 };

    try {
        // Make sure the track actually exists first
        const track = await Track.findByPk(id);
        if (!track) return { error: `Track with id ${id} not found.`, status: 404 };

        // Insert the event!
        // We don't need to update the Track's total_plays because your PostgreSQL trigger does it instantly!
        await PlayEvent.create({
            track_id: id,
            played_at: new Date()
        });

        return { data: { message: `Play recorded for track ${id}. Statistics updated.` }, status: 201 };
    } catch (error) {
        console.error("DB Error in recordPlay:", error);
        return { error: 'Database error recording play event.', status: 500 };
    }
}

module.exports = { listTracks, getTrack, createTrack, updateTrack, deleteTrack, recordPlay };