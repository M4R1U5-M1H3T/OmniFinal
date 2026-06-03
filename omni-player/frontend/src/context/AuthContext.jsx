import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { getToken, saveToken, clearToken } from '../utils/api';

const AuthContext = createContext(null);

const USER_KEY          = 'omni_user';
const INACTIVITY_MS     = 15 * 60 * 1000; // 15 minutes of inactivity → auto-logout
const ACTIVITY_EVENTS   = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll', 'click'];

/**
 * Wrap the whole app with <AuthProvider> to make auth state available everywhere.
 *
 * The logged-in user object shape:
 *   { id, username, email, role: 'admin'|'user', permissions: string[] }
 *
 * The JWT token is stored separately in localStorage via the api utility.
 * The user profile (without the token) is kept in localStorage for display.
 *
 * Inactivity timeout: the user is automatically logged out after 15 minutes
 * of no mouse/keyboard/touch activity.
 */
export function AuthProvider({ children }) {
    const [user, setUser] = useState(() => {
        try {
            // Restore user profile from localStorage on page load
            const raw   = localStorage.getItem(USER_KEY);
            const token = getToken();
            // Only restore session if both user profile AND token exist
            return raw && token ? JSON.parse(raw) : null;
        } catch {
            return null;
        }
    });

    const inactivityTimer = useRef(null);

    // ── Inactivity timeout ────────────────────────────────────────────────────
    const resetInactivityTimer = useCallback(() => {
        if (inactivityTimer.current) clearTimeout(inactivityTimer.current);
        inactivityTimer.current = setTimeout(() => {
            // Auto-logout on inactivity
            logout(); // eslint-disable-line no-use-before-define
        }, INACTIVITY_MS);
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    const logout = useCallback(() => {
        clearToken();
        localStorage.removeItem(USER_KEY);
        setUser(null);
        // Clear any pending inactivity timer
        if (inactivityTimer.current) {
            clearTimeout(inactivityTimer.current);
            inactivityTimer.current = null;
        }
    }, []);

    // Register activity listeners when the user is logged in
    useEffect(() => {
        if (!user) return;

        // Start the timer
        resetInactivityTimer();

        // Reset on any user activity
        ACTIVITY_EVENTS.forEach(event =>
            window.addEventListener(event, resetInactivityTimer, { passive: true })
        );

        return () => {
            ACTIVITY_EVENTS.forEach(event =>
                window.removeEventListener(event, resetInactivityTimer)
            );
            if (inactivityTimer.current) clearTimeout(inactivityTimer.current);
        };
    }, [user, resetInactivityTimer]);

    // ── Auth actions ──────────────────────────────────────────────────────────

    /**
     * Call after a successful /api/auth/login or /api/auth/register response.
     * @param {object} responseData - server response including token field
     */
    const login = useCallback((responseData) => {
        const { token, ...profile } = responseData;
        saveToken(token);
        localStorage.setItem(USER_KEY, JSON.stringify(profile));
        setUser(profile);
    }, []);

    /** Quick helper — checks if the current user has a named permission. */
    const hasPermission = useCallback(
        (perm) => user?.permissions?.includes(perm) ?? false,
        [user]
    );

    return (
        <AuthContext.Provider value={{ user, login, logout, hasPermission }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    return useContext(AuthContext);
}
