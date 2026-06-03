/**
 * api.js — Authenticated fetch wrapper.
 *
 * Automatically attaches the JWT Bearer token (stored in localStorage)
 * to every request so individual components don't have to.
 *
 * Usage:
 *   import { apiFetch } from '../utils/api';
 *   const data = await apiFetch('/api/tracks');
 */

import { API_BASE_URL } from '../config';

const TOKEN_KEY = 'omni_token';

/** Retrieve the stored JWT token. */
export function getToken() {
    return localStorage.getItem(TOKEN_KEY);
}

/** Store the JWT token. */
export function saveToken(token) {
    if (token) localStorage.setItem(TOKEN_KEY, token);
}

/** Remove the JWT token (logout). */
export function clearToken() {
    localStorage.removeItem(TOKEN_KEY);
}

/**
 * Authenticated fetch — wraps the native fetch API.
 * Prepends API_BASE_URL if the path starts with '/'.
 * Injects Authorization: Bearer <token> when a token is available.
 *
 * @param {string} path   - API path (e.g. '/api/tracks') or full URL
 * @param {object} options - fetch options (method, body, headers, …)
 * @returns {Promise<Response>}
 */
export async function apiFetch(path, options = {}) {
    const url   = path.startsWith('/') ? `${API_BASE_URL}${path}` : path;
    const token = getToken();

    const headers = {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
    };

    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    return fetch(url, {
        ...options,
        headers,
    });
}
