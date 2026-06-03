'use strict';

const VALID_SOURCES  = ['☁️ Cloud', '📁 Local'];
const VALID_BITRATES = ['128 kbps', '192 kbps', '256 kbps', '320 kbps'];

// Matches: "3:45", "3:45 min", "13:45", "13:45 min"
const DURATION_REGEX = /^\d{1,2}:\d{2}( min)?$/;

const MAX_TITLE  = 200;
const MAX_ARTIST = 200;
const MAX_GENRE  = 100;
const MAX_ALBUM  = 200;
const MAX_ABOUT  = 1000;

/**
 * Validate track input data.
 *
 * @param {object}  data      - Raw request body fields
 * @param {boolean} isCreate  - true = POST (title/artist required)
 *                              false = PUT (title/artist optional but non-empty if supplied)
 * @returns {{ isValid: boolean, errors: object }}
 */
function validateTrack(data, isCreate = true) {
  const errors = {};

  if (isCreate) {
    if (data.title === undefined || data.title === null || String(data.title).trim() === '') {
      errors.title = 'Title is required.';
    } else if (String(data.title).trim().length > MAX_TITLE) {
      errors.title = `Title must be at most ${MAX_TITLE} characters.`;
    }
  } else if (data.title !== undefined) {
    if (String(data.title).trim() === '') {
      errors.title = 'Title cannot be empty.';
    } else if (String(data.title).trim().length > MAX_TITLE) {
      errors.title = `Title must be at most ${MAX_TITLE} characters.`;
    }
  }

  if (isCreate) {
    if (data.artist === undefined || data.artist === null || String(data.artist).trim() === '') {
      errors.artist = 'Artist is required.';
    } else if (String(data.artist).trim().length > MAX_ARTIST) {
      errors.artist = `Artist must be at most ${MAX_ARTIST} characters.`;
    }
  } else if (data.artist !== undefined) {
    if (String(data.artist).trim() === '') {
      errors.artist = 'Artist cannot be empty.';
    } else if (String(data.artist).trim().length > MAX_ARTIST) {
      errors.artist = `Artist must be at most ${MAX_ARTIST} characters.`;
    }
  }

  if (data.source !== undefined && !VALID_SOURCES.includes(data.source)) {
    errors.source = `Source must be one of: ${VALID_SOURCES.join(', ')}.`;
  }

  if (data.duration !== undefined && data.duration !== '' && !DURATION_REGEX.test(String(data.duration).trim())) {
    errors.duration = 'Duration must be in format m:ss or mm:ss (e.g. "3:45" or "3:45 min").';
  }

  if (data.bitrate !== undefined && !VALID_BITRATES.includes(data.bitrate)) {
    errors.bitrate = `Bitrate must be one of: ${VALID_BITRATES.join(', ')}.`;
  }

  if (data.genre !== undefined && String(data.genre).length > MAX_GENRE) {
    errors.genre = `Genre must be at most ${MAX_GENRE} characters.`;
  }

  if (data.album !== undefined && String(data.album).length > MAX_ALBUM) {
    errors.album = `Album must be at most ${MAX_ALBUM} characters.`;
  }

  if (data.about !== undefined && String(data.about).length > MAX_ABOUT) {
    errors.about = `About must be at most ${MAX_ABOUT} characters.`;
  }

  return { isValid: Object.keys(errors).length === 0, errors };
}

module.exports = { validateTrack, VALID_SOURCES, VALID_BITRATES, DURATION_REGEX };