import { useEffect, useState, useRef, useCallback } from 'react';
import { useAuthStore } from '../store/authStore';

export function useChatSocket(connectionId) {
  const { accessToken } = useAuthStore();
  const [messages, setMessages] = useState([]);
  const [connected, setConnected] = useState(false);
  const wsRef = useRef(null);

  useEffect(() => {
    if (!connectionId || !accessToken) return;

    const ws = new WebSocket(`ws://localhost:8000/ws/chat/${connectionId}?token=${accessToken}`);
    wsRef.current = ws;

    ws.onopen = () => setConnected(true);
    ws.onclose = () => setConnected(false);
    ws.onerror = () => setConnected(false);

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        setMessages(prev => {
          // Dedup by id
          if (prev.find(m => m.id === data.id)) return prev;
          return [...prev, data];
        });
      } catch (e) {
        console.error("Failed to parse chat WS message", e);
      }
    };

    return () => {
      ws.close();
      setConnected(false);
    };
  }, [connectionId, accessToken]);

  const sendMessage = useCallback((text) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ content: text }));
    }
  }, []);

  const setInitialMessages = useCallback((msgs) => {
    setMessages(msgs);
  }, []);

  return { messages, connected, sendMessage, setInitialMessages };
}
