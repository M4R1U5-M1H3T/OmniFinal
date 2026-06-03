/**
 * apiFetch — wrapper around fetch that automatically attaches the
 * X-User-Id and X-User-Role headers when a user object is provided.
 *
 * These headers let the backend actorExtract middleware identify the
 * caller for activity logging without requiring JWT tokens.
 *
 * @param {string} url
 * @param {RequestInit} options  - Standard fetch options
 * @param {object|null} user     - The user object from AuthContext (or null)
 */
export function apiFetch(url, options = {}, user = null) {
    const headers = {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
    };

    if (user?.id) {
        headers['X-User-Id']   = String(user.id);
        headers['X-User-Role'] = user.role || 'user';
    }

    return fetch(url, { ...options, headers });
}
