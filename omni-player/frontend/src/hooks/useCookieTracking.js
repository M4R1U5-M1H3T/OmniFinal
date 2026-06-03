/**
 * useCookieTracking.js
 * Tracks user activity and preferences using browser cookies.
 * Provides helpers to log page visits, actions, and preferences.
 */

// ---------- Low-level cookie utilities ----------

function setCookie(name, value, days = 365) {
  const expires = new Date(Date.now() + days * 864e5).toUTCString();
  document.cookie = `${encodeURIComponent(name)}=${encodeURIComponent(
    JSON.stringify(value)
  )}; expires=${expires}; path=/; SameSite=Lax`;
}

function getCookie(name) {
  const match = document.cookie
    .split('; ')
    .find((row) => row.startsWith(encodeURIComponent(name) + '='));
  if (!match) return null;
  try {
    return JSON.parse(decodeURIComponent(match.split('=').slice(1).join('=')));
  } catch {
    return null;
  }
}

function deleteCookie(name) {
  document.cookie = `${encodeURIComponent(name)}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
}

// ---------- High-level tracking API ----------

const COOKIE_KEYS = {
  pageHistory: 'omni_page_history',
  actionLog:   'omni_action_log',
  preferences: 'omni_preferences',
  sessionStart:'omni_session_start',
};

const MAX_LOG_ENTRIES = 50;

/**
 * Record a page visit.
 * @param {string} page - e.g. '/library', '/statistics'
 */
export function trackPageVisit(page) {
  const history = getCookie(COOKIE_KEYS.pageHistory) || [];
  history.push({ page, timestamp: new Date().toISOString() });
  // Keep only the last MAX_LOG_ENTRIES
  if (history.length > MAX_LOG_ENTRIES) history.splice(0, history.length - MAX_LOG_ENTRIES);
  setCookie(COOKIE_KEYS.pageHistory, history);
}

/**
 * Record a user action (e.g. 'add_track', 'delete_track', 'edit_track').
 * @param {string} action
 * @param {object} [meta] - optional extra data
 */
export function trackAction(action, meta = {}) {
  const log = getCookie(COOKIE_KEYS.actionLog) || [];
  log.push({ action, meta, timestamp: new Date().toISOString() });
  if (log.length > MAX_LOG_ENTRIES) log.splice(0, log.length - MAX_LOG_ENTRIES);
  setCookie(COOKIE_KEYS.actionLog, log);
}

/**
 * Save a user preference.
 * @param {string} key
 * @param {*} value
 */
export function savePreference(key, value) {
  const prefs = getCookie(COOKIE_KEYS.preferences) || {};
  prefs[key] = value;
  setCookie(COOKIE_KEYS.preferences, prefs);
}

/**
 * Read a stored user preference.
 * @param {string} key
 * @param {*} [defaultValue]
 */
export function getPreference(key, defaultValue = null) {
  const prefs = getCookie(COOKIE_KEYS.preferences) || {};
  return key in prefs ? prefs[key] : defaultValue;
}

/**
 * Returns the full activity summary from cookies.
 */
export function getActivitySummary() {
  return {
    pageHistory: getCookie(COOKIE_KEYS.pageHistory) || [],
    actionLog:   getCookie(COOKIE_KEYS.actionLog)   || [],
    preferences: getCookie(COOKIE_KEYS.preferences) || {},
    sessionStart:getCookie(COOKIE_KEYS.sessionStart),
  };
}

/**
 * Ensure a session-start cookie exists (call on app mount).
 */
export function initSession() {
  if (!getCookie(COOKIE_KEYS.sessionStart)) {
    setCookie(COOKIE_KEYS.sessionStart, new Date().toISOString(), 1); // 1 day
  }
}

/**
 * Clear all tracking cookies (e.g. logout / privacy reset).
 */
export function clearTracking() {
  Object.values(COOKIE_KEYS).forEach(deleteCookie);
}

// ---------- React hook ----------

import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Drop this hook into any component to auto-track page visits.
 * Also initialises the session cookie on first use.
 */
export function useCookieTracking() {
  const location = useLocation();

  useEffect(() => {
    initSession();
  }, []);

  useEffect(() => {
    trackPageVisit(location.pathname);
  }, [location.pathname]);

  return { trackAction, savePreference, getPreference, getActivitySummary };
}
