import { useEffect, useState, useRef } from 'react';
import { useAuthStore } from '../store/authStore';

export function useVitalsSocket(patientId) {
  const { accessToken } = useAuthStore();
  const [latestVitals, setLatestVitals] = useState(null);
  const [connected, setConnected] = useState(false);
  const wsRef = useRef(null);

  useEffect(() => {
    if (!patientId || !accessToken) return;

    const ws = new WebSocket(`ws://localhost:8000/ws/vitals/${patientId}?token=${accessToken}`);
    wsRef.current = ws;

    ws.onopen = () => setConnected(true);
    ws.onclose = () => setConnected(false);
    ws.onerror = () => setConnected(false);

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        setLatestVitals(data);
      } catch (e) {
        console.error("Failed to parse vitals WS message", e);
      }
    };

    return () => {
      ws.close();
      setConnected(false);
    };
  }, [patientId, accessToken]);

  return { latestVitals, connected };
}
