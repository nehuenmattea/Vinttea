import { useState, useEffect, useRef, useCallback } from 'preact/hooks';
import {
  HEARTBEAT_INTERVAL_MS,
  type PlayerState,
  type CommandAction,
  type VintteaMessage,
  type BatteryAlertSettings,
} from '@vinttea/shared';

const INITIAL_PLAYER_STATE: PlayerState = {
  playing: false,
  title: 'Esperando video...',
  position: 0,
  duration: 0,
  volume: 1,
  muted: false,
  service: 'generic',
  skipButton: { visible: false, text: 'Omitir intro' },
};

export function useVintteaSocket() {
  const [serverConnected, setServerConnected] = useState(false);
  const [extensionConnected, setExtensionConnected] = useState(false);
  const [state, setState] = useState<PlayerState>(INITIAL_PLAYER_STATE);
  const wsRef = useRef<WebSocket | null>(null);
  const pendingBatterySettingsRef = useRef<BatteryAlertSettings | null>(null);
  const pendingCommandsRef = useRef<Array<{ action: CommandAction; value?: number }>>([]);
  const connectFnRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let heartbeatTimer: ReturnType<typeof setInterval> | null = null;
    let isDisposed = false;

    function stopHeartbeat() {
      if (heartbeatTimer) {
        clearInterval(heartbeatTimer);
        heartbeatTimer = null;
      }
    }

    function startHeartbeat(ws: WebSocket) {
      stopHeartbeat();
      heartbeatTimer = setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) {
          try {
            ws.send(JSON.stringify({ type: 'ping' }));
          } catch {}
        }
      }, HEARTBEAT_INTERVAL_MS);
    }

    function connect() {
      if (isDisposed) return;
      if (
        wsRef.current &&
        (wsRef.current.readyState === WebSocket.OPEN ||
          wsRef.current.readyState === WebSocket.CONNECTING)
      ) {
        return;
      }

      const host = window.location.hostname || 'localhost';
      const wsUrl = `ws://${host}:9876/ws?role=remote`;

      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        setServerConnected(true);
        startHeartbeat(ws);

        if (pendingBatterySettingsRef.current) {
          try {
            ws.send(
              JSON.stringify({
                type: 'batterySettings',
                settings: pendingBatterySettingsRef.current,
              })
            );
          } catch {}
        }

        while (pendingCommandsRef.current.length > 0 && ws.readyState === WebSocket.OPEN) {
          const cmd = pendingCommandsRef.current.shift()!;
          try {
            ws.send(JSON.stringify({ type: 'command', action: cmd.action, value: cmd.value }));
          } catch {}
        }
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data) as VintteaMessage;
          if (msg.type === 'status') {
            setExtensionConnected(msg.extensionConnected);
          } else if (msg.type === 'state') {
            setState(msg.state);
          }
        } catch (err) {
          console.error('[Vinttea] Error parsing WebSocket message:', err);
        }
      };

      ws.onclose = () => {
        stopHeartbeat();
        setServerConnected(false);
        setExtensionConnected(false);
        if (!isDisposed) {
          if (reconnectTimer) clearTimeout(reconnectTimer);
          reconnectTimer = setTimeout(connect, 1800);
        }
      };

      ws.onerror = () => {
        ws.close();
      };
    }

    connectFnRef.current = connect;

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
          if (reconnectTimer) clearTimeout(reconnectTimer);
          connect();
        }
      }
    };

    connect();
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      isDisposed = true;
      connectFnRef.current = null;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (reconnectTimer) clearTimeout(reconnectTimer);
      stopHeartbeat();
      wsRef.current?.close();
    };
  }, []);

  const sendCommand = useCallback((action: CommandAction, value?: number) => {
    if (navigator.vibrate) {
      navigator.vibrate(30);
    }

    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'command', action, value }));
    } else {
      // Queue command if socket slept in background (e.g., lockscreen media notification tap)
      if (pendingCommandsRef.current.length >= 10) {
        pendingCommandsRef.current.shift();
      }
      pendingCommandsRef.current.push({ action, value });
      connectFnRef.current?.();
    }
  }, []);

  const syncBatterySettings = useCallback((settings: BatteryAlertSettings) => {
    pendingBatterySettingsRef.current = settings;
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          type: 'batterySettings',
          settings,
        })
      );
    }
  }, []);

  return {
    serverConnected,
    extensionConnected,
    state,
    sendCommand,
    syncBatterySettings,
  };
}
