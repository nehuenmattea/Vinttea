import { useState, useEffect, useRef, useCallback } from 'preact/hooks';
import type {
  PlayerState,
  CommandAction,
  VintteaMessage,
  BatteryAlertSettings,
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

  useEffect(() => {
    let reconnectTimer: any = null;
    let isDisposed = false;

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
        setServerConnected(false);
        setExtensionConnected(false);
        if (!isDisposed) {
          clearTimeout(reconnectTimer);
          reconnectTimer = setTimeout(connect, 1800);
        }
      };

      ws.onerror = () => {
        ws.close();
      };
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
          clearTimeout(reconnectTimer);
          connect();
        }
      }
    };

    connect();
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      isDisposed = true;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      clearTimeout(reconnectTimer);
      wsRef.current?.close();
    };
  }, []);

  const sendCommand = useCallback((action: CommandAction, value?: number) => {
    if (navigator.vibrate) {
      navigator.vibrate(30);
    }

    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'command', action, value }));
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
