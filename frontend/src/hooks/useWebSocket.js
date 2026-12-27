import { useState, useEffect, useRef, useCallback } from 'react';
import { createWebSocket } from '../api/client';

export function useWebSocket(campaignId) {
  const [eventState, setEventState] = useState({ campaignId, items: [] });
  const [isConnected, setIsConnected] = useState(false);
  const wsRef = useRef(null);
  const pingRef = useRef(null);
  const reconnectTimerRef = useRef(null);
  const shouldReconnectRef = useRef(true);

  useEffect(() => {
    shouldReconnectRef.current = true;

    const connect = () => {
      if (!shouldReconnectRef.current) return;
      if (
        wsRef.current?.readyState === WebSocket.OPEN ||
        wsRef.current?.readyState === WebSocket.CONNECTING
      ) {
        return;
      }

      const ws = createWebSocket(campaignId);

      ws.onopen = () => {
        if (!shouldReconnectRef.current) {
          ws.close();
          return;
        }
        setIsConnected(true);
        clearInterval(pingRef.current);
        // Send ping every 30s to keep connection alive
        pingRef.current = setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) ws.send('ping');
        }, 30000);
      };

      ws.onmessage = (event) => {
        if (event.data === 'pong') return;
        try {
          const parsed = JSON.parse(event.data);
          setEventState((prev) => {
            const base = prev.campaignId === campaignId ? prev.items : [];
            return {
              campaignId,
              items: [parsed, ...base].slice(0, 200), // Keep last 200 events
            };
          });
        } catch {
          // Ignore non-JSON messages
        }
      };

      ws.onclose = () => {
        setIsConnected(false);
        clearInterval(pingRef.current);
        pingRef.current = null;
        wsRef.current = null;
        // Auto-reconnect after 3s only if still mounted for this campaign
        if (shouldReconnectRef.current) {
          clearTimeout(reconnectTimerRef.current);
          reconnectTimerRef.current = setTimeout(connect, 3000);
        }
      };

      ws.onerror = () => {
        ws.close();
      };

      wsRef.current = ws;
    };

    connect();

    return () => {
      shouldReconnectRef.current = false;
      clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
      clearInterval(pingRef.current);
      pingRef.current = null;
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      setIsConnected(false);
    };
  }, [campaignId]);

  const events = eventState.campaignId === campaignId ? eventState.items : [];
  const clearEvents = useCallback(
    () => setEventState({ campaignId, items: [] }),
    [campaignId],
  );

  return { events, isConnected, clearEvents };
}
