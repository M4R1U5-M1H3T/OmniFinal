'use strict';

const SEED_TRACKS = [
  { id: 1, title: 'Bohemian Rhapsody',    artist: 'Queen',          source: '☁️ Cloud', genre: 'Rock',   album: 'A Night at the Opera',      duration: '5:55 min', bitrate: '320 kbps', about: 'My favourite song!!' },
  { id: 2, title: 'Hotel California',     artist: 'Eagles',         source: '📁 Local', genre: 'Rock',   album: 'Hotel California',           duration: '6:30 min', bitrate: '320 kbps', about: '' },
  { id: 3, title: 'Stairway to Heaven',   artist: 'Led Zeppelin',   source: '☁️ Cloud', genre: 'Rock',   album: 'Led Zeppelin IV',            duration: '8:02 min', bitrate: '320 kbps', about: '' },
  { id: 4, title: 'Smells Like Teen Spirit', artist: 'Nirvana',     source: '☁️ Cloud', genre: 'Grunge', album: 'Nevermind',                  duration: '5:01 min', bitrate: '320 kbps', about: '' },
  { id: 5, title: "Sweet Child O' Mine",  artist: "Guns N' Roses",  source: '📁 Local', genre: 'Rock',   album: 'Appetite for Destruction',   duration: '5:56 min', bitrate: '320 kbps', about: '' },
  { id: 6, title: 'We Are The Champions', artist: 'Queen',          source: '☁️ Cloud', genre: 'Rock',   album: 'News of the World',          duration: '3:00 min', bitrate: '320 kbps', about: '' },
];

let _tracks = SEED_TRACKS.map(t => ({ ...t }));
let _plays  = [];
let _nextId = 7;

function getAllTracks() {
  return _tracks.map(t => ({ ...t }));
}

function getTrackById(id) {
  const t = _tracks.find(t => t.id === id);
  return t ? { ...t } : null;
}

function createTrack(data) {
  const track = { ...data, id: _nextId++ };
  _tracks.push(track);
  return { ...track };
}

function updateTrack(id, data) {
  const idx = _tracks.findIndex(t => t.id === id);
  if (idx === -1) return null;
  _tracks[idx] = { ..._tracks[idx], ...data, id };
  return { ..._tracks[idx] };
}

function deleteTrack(id) {
  const idx = _tracks.findIndex(t => t.id === id);
  if (idx === -1) return false;
  _tracks.splice(idx, 1);
  return true;
}

function recordPlay(trackId) {
  const track = _tracks.find(t => t.id === trackId);
  if (!track) return null;
  const event = { trackId, genre: track.genre || 'Unknown', timestamp: new Date().toISOString() };
  _plays.push(event);
  return { ...event };
}

function getAllPlays() {
  return _plays.map(p => ({ ...p }));
}

function reset() {
  _tracks = SEED_TRACKS.map(t => ({ ...t }));
  _plays  = [];
  _nextId = 7;
}

module.exports = {
  getAllTracks,
  getTrackById,
  createTrack,
  updateTrack,
  deleteTrack,
  recordPlay,
  getAllPlays,
  reset,
};