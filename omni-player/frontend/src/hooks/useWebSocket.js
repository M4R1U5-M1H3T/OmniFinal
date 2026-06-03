import { useEffect, useRef, useCallback } from 'react';

/**
 * Auto-reconnecting WebSocket hook.
 * @param {string}   url       - WebSocket URL (e.g. ws://localhost:5173/ws)
 * @param {function} onMessage - Called with parsed JSON payload on every message
 * @returns {{ send: (data: object) => void }}
 *   `send` serialises an object to JSON and sends it when the socket is open.
 */
export function useWebSocket(url, onMessage) {
    const onMessageRef = useRef(onMessage);
    useEffect(() => { onMessageRef.current = onMessage; }, [onMessage]);

    const wsRef = useRef(null);

    useEffect(() => {
        let retryTimer;
        let alive = true;

        function connect() {
            if (!alive) return;
            try {
                const ws = new WebSocket(url);
                wsRef.current = ws;

                ws.onmessage = (e) => {
                    try { onMessageRef.current(JSON.parse(e.data)); } catch {}
                };

                ws.onclose = () => {
                    // Only clear the ref if it still points to THIS socket.
                    // Without this guard, WS1's stale onclose (fired after
                    // React Strict Mode remount) would overwrite wsRef.current
                    // that already points to the new WS2, making all sends
                    // silently drop forever.
                    if (wsRef.current === ws) wsRef.current = null;
                    if (alive) retryTimer = setTimeout(connect, 3000);
                };

                ws.onerror = () => ws.close();
            } catch {}
        }

        connect();

        return () => {
            alive = false;
            clearTimeout(retryTimer);
            wsRef.current?.close();
            wsRef.current = null;
        };
    }, [url]);

    /** Send a JSON-serialisable object through the socket (no-op if not open). */
    const send = useCallback((data) => {
        const ws = wsRef.current;
        if (ws && ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify(data));
        }
    }, []);

    return { send };
}