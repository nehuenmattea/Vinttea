import { defineBackground } from 'wxt/sandbox';
import type { VintteaMessage, CommandMessage } from '@vinttea/shared';

export default defineBackground(() => {
  console.log('[Vinttea Background] Service worker initialized.');

  let ws: WebSocket | null = null;
  let reconnectTimer: any = null;
  let heartbeatTimer: any = null;
  let lastActiveMediaTabId: number | null = null;
  let lastActiveMediaFrameId: number | null = null;
  let lastKnownPlayerState: any = null;
  let pcCursorHidden = false;

  const previousWindowStates = new Map<number, chrome.windows.WindowState>();
  const fullscreenTabIds = new Set<number>();

  const WS_URL = 'ws://localhost:9876/ws?role=extension';

  function connect() {
    if (ws && (ws.readyState === WebSocket.CONNECTING || ws.readyState === WebSocket.OPEN)) {
      return;
    }

    console.log('[Vinttea] Connecting to server:', WS_URL);

    try {
      ws = new WebSocket(WS_URL);

      ws.onopen = () => {
        console.log('[Vinttea] Connected to server.');
        if (reconnectTimer) {
          clearTimeout(reconnectTimer);
          reconnectTimer = null;
        }

        ws?.send(
          JSON.stringify({
            type: 'identify',
            role: 'extension',
            deviceName: 'PC Browser',
          })
        );

        startHeartbeat();
        forwardCommandToTab('requestState');
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data) as VintteaMessage;
          handleServerMessage(msg);
        } catch (e) {
          console.error('[Vinttea] Failed to parse server message:', e);
        }
      };

      ws.onclose = () => {
        console.log('[Vinttea] WebSocket closed. Reconnecting in 3s...');
        stopHeartbeat();
        scheduleReconnect();
      };

      ws.onerror = (err) => {
        console.warn('[Vinttea] WebSocket error:', err);
        ws?.close();
      };
    } catch (err) {
      console.error('[Vinttea] Connection error:', err);
      scheduleReconnect();
    }
  }

  function scheduleReconnect() {
    if (reconnectTimer) return;
    reconnectTimer = setTimeout(() => {
      reconnectTimer = null;
      connect();
    }, 3000);
  }

  function startHeartbeat() {
    stopHeartbeat();
    heartbeatTimer = setInterval(() => {
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'ping' }));
      }
    }, 20000);
  }

  function stopHeartbeat() {
    if (heartbeatTimer) {
      clearInterval(heartbeatTimer);
      heartbeatTimer = null;
    }
  }

  function sendToServer(msg: VintteaMessage) {
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(msg));
    }
  }

  async function getTargetTab(): Promise<chrome.tabs.Tab | null> {
    if (lastActiveMediaTabId) {
      try {
        const mediaTab = await chrome.tabs.get(lastActiveMediaTabId);
        if (mediaTab && mediaTab.id) {
          return mediaTab;
        }
      } catch {
        lastActiveMediaTabId = null;
      }
    }

    const [activeTab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    if (activeTab && activeTab.id) {
      return activeTab;
    }

    const audibleTabs = await chrome.tabs.query({ audible: true });
    if (audibleTabs.length > 0) {
      return audibleTabs[0];
    }

    const allTabs = await chrome.tabs.query({});
    return allTabs[0] || null;
  }

  async function applyFallbackViewportFullscreen(
    tabId: number,
    windowId: number,
    winState: chrome.windows.WindowState | undefined,
    mediaFrameId: number | null
  ) {
    if (winState && winState !== 'fullscreen') {
      previousWindowStates.set(windowId, winState);
    }
    fullscreenTabIds.add(tabId);

    const targetFrame = mediaFrameId ?? 0;
    chrome.tabs
      .sendMessage(
        tabId,
        { type: 'vinttea_apply_fullscreen', fullscreen: true, frameRole: 'media' },
        { frameId: targetFrame }
      )
      .catch(() => {});

    if (targetFrame > 0) {
      chrome.tabs
        .sendMessage(
          tabId,
          { type: 'vinttea_apply_fullscreen', fullscreen: true, frameRole: 'top' },
          { frameId: 0 }
        )
        .catch(() => {});
    }

    try {
      await chrome.windows.update(windowId, { state: 'fullscreen', focused: true });
    } catch {}
  }

  async function setTabFullscreen(tab: chrome.tabs.Tab, enterFs: boolean, mediaFrameId: number | null) {
    if (!tab.id || tab.windowId === undefined) return;
    const tabId = tab.id;
    const windowId = tab.windowId;

    let win: chrome.windows.Window | null = null;
    try {
      win = await chrome.windows.get(windowId);
    } catch {
      return;
    }

    if (enterFs) {
      try {
        await chrome.windows.update(windowId, { focused: true });
        await chrome.tabs.update(tabId, { active: true });
      } catch {}

      const armPromises: Promise<unknown>[] = [];
      if (mediaFrameId !== null) {
        armPromises.push(
          chrome.tabs
            .sendMessage(
              tabId,
              { type: 'vinttea_arm_fullscreen', frameRole: 'media' },
              { frameId: mediaFrameId }
            )
            .catch(() => {})
        );
        if (mediaFrameId > 0) {
          armPromises.push(
            chrome.tabs
              .sendMessage(
                tabId,
                { type: 'vinttea_arm_fullscreen', frameRole: 'top' },
                { frameId: 0 }
              )
              .catch(() => {})
          );
        }
      } else {
        armPromises.push(
          chrome.tabs
            .sendMessage(tabId, { type: 'vinttea_arm_fullscreen', frameRole: 'media' })
            .catch(() => {})
        );
      }

      await Promise.all(armPromises);
      sendToServer({ type: 'triggerKey', key: 'F8' });

      // Verify native fullscreen succeeded; if not (e.g. non-Windows), fall back cleanly
      setTimeout(async () => {
        try {
          const currentTab = await chrome.tabs.get(tabId);
          if (!currentTab) return;
          const options = mediaFrameId !== null ? { frameId: mediaFrameId } : undefined;
          chrome.tabs.sendMessage(tabId, { type: 'vinttea_command', action: 'requestState' }, options, async (res) => {
            if (chrome.runtime.lastError || !res?.state?.fullscreen) {
              if (!lastKnownPlayerState?.fullscreen && !fullscreenTabIds.has(tabId)) {
                await applyFallbackViewportFullscreen(tabId, windowId, win?.state, mediaFrameId);
                setTimeout(() => forwardCommandToTab('requestState'), 150);
              }
            } else {
              lastKnownPlayerState = res.state;
              sendToServer({ type: 'state', state: res.state });
            }
          });
        } catch {}
      }, 1400);
    } else {
      const wasFallbackFs = fullscreenTabIds.has(tabId);
      fullscreenTabIds.delete(tabId);

      chrome.tabs.sendMessage(tabId, { type: 'vinttea_exit_fullscreen' }).catch(() => {});
      chrome.tabs.sendMessage(tabId, { type: 'vinttea_exit_fullscreen' }, { frameId: 0 }).catch(() => {});

      if (wasFallbackFs || win.state === 'fullscreen') {
        const prevState = previousWindowStates.get(windowId) || 'maximized';
        const targetState: chrome.windows.WindowState =
          prevState === 'fullscreen' ? 'maximized' : prevState;
        try {
          await chrome.windows.update(windowId, { state: targetState });
        } catch {}
      }

      setTimeout(() => {
        const options = mediaFrameId !== null ? { frameId: mediaFrameId } : undefined;
        chrome.tabs.sendMessage(tabId, { type: 'vinttea_command', action: 'requestState' }, options, (res) => {
          if (!chrome.runtime.lastError && res?.state?.fullscreen) {
            sendToServer({ type: 'triggerKey', key: 'Escape' });
            setTimeout(() => forwardCommandToTab('requestState'), 200);
          } else if (res?.state) {
            lastKnownPlayerState = res.state;
            sendToServer({ type: 'state', state: res.state });
          } else {
            forwardCommandToTab('requestState');
          }
        });
      }, 220);
    }
  }

  async function handleToggleFullscreen(forceValue?: number) {
    const tab = await getTargetTab();
    if (!tab || !tab.id || tab.windowId === undefined) return;

    let winState: chrome.windows.WindowState | undefined;
    try {
      const win = await chrome.windows.get(tab.windowId);
      winState = win.state;
    } catch {}

    const currentlyFs =
      fullscreenTabIds.has(tab.id) ||
      winState === 'fullscreen' ||
      Boolean(lastKnownPlayerState?.fullscreen);
    const enterFs = forceValue !== undefined ? forceValue === 1 : !currentlyFs;

    await setTabFullscreen(tab, enterFs, lastActiveMediaFrameId);
  }

  async function forwardCommandToTab(action: string, value?: number) {
    const tab = await getTargetTab();
    if (!tab || !tab.id) {
      console.warn('[Vinttea] No suitable tab found to send command:', action);
      return;
    }

    lastActiveMediaTabId = tab.id;

    const msg = { type: 'vinttea_command', action, value };
    const options = lastActiveMediaFrameId !== null ? { frameId: lastActiveMediaFrameId } : undefined;

    chrome.tabs.sendMessage(tab.id, msg, options, (response) => {
      if (chrome.runtime.lastError && options) {
        chrome.tabs.sendMessage(tab.id, msg, (res) => {
          if (res && res.state) {
            lastKnownPlayerState = res.state;
            sendToServer({ type: 'state', state: res.state });
          }
        });
        return;
      }
      if (response && response.state) {
        lastKnownPlayerState = response.state;
        sendToServer({ type: 'state', state: response.state });
      }
    });
  }

  function handleServerMessage(msg: VintteaMessage) {
    if (msg.type === 'command') {
      const cmd = msg as CommandMessage;
      if (cmd.action === 'toggleFullscreen') {
        handleToggleFullscreen(cmd.value);
        return;
      }
      if (cmd.action === 'togglePcCursor') {
        pcCursorHidden = cmd.value !== undefined ? cmd.value === 1 : !pcCursorHidden;
        if (lastKnownPlayerState) {
          lastKnownPlayerState = { ...lastKnownPlayerState, pcCursorHidden };
          sendToServer({ type: 'state', state: lastKnownPlayerState });
        }
        getTargetTab().then((tab) => {
          if (!tab?.id) return;
          const payload = { type: 'vinttea_command', action: 'togglePcCursor', value: pcCursorHidden ? 1 : 0 };
          chrome.tabs.sendMessage(tab.id, payload, { frameId: 0 }).catch(() => {});
          if (lastActiveMediaFrameId !== null && lastActiveMediaFrameId > 0) {
            chrome.tabs.sendMessage(tab.id, payload, { frameId: lastActiveMediaFrameId }).catch(() => {});
          }
        }).catch(() => {});
        return;
      }
      forwardCommandToTab(cmd.action, cmd.value);
    }
  }

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'vinttea_window_fullscreen') {
      if (sender.tab && sender.tab.id && sender.tab.windowId !== undefined) {
        setTabFullscreen(sender.tab, Boolean(message.fullscreen), sender.frameId ?? lastActiveMediaFrameId);
      }
      sendResponse({ ok: true });
      return;
    }

    if (message.type === 'vinttea_state_update') {
      const state = message.state;
      const hasMediaContent =
        state && (state.playing || (state.duration && state.duration > 0) || state.title);

      if (
        !hasMediaContent &&
        lastKnownPlayerState &&
        (lastKnownPlayerState.playing ||
          (lastKnownPlayerState.duration && lastKnownPlayerState.duration > 0))
      ) {
        sendResponse({ received: false, ignored: true });
        return;
      }

      if (sender.tab?.id) {
        lastActiveMediaTabId = sender.tab.id;
        lastActiveMediaFrameId = sender.frameId ?? 0;
        if (pcCursorHidden) {
          chrome.tabs.sendMessage(
            sender.tab.id,
            { type: 'vinttea_command', action: 'togglePcCursor', value: 1 },
            { frameId: sender.frameId ?? 0 }
          ).catch(() => {});
        }
      }
      lastKnownPlayerState = { ...state, pcCursorHidden };
      sendToServer({ type: 'state', state: lastKnownPlayerState });
      sendResponse({ received: true });
    }
  });

  chrome.tabs.onActivated.addListener(async (activeInfo) => {
    lastActiveMediaTabId = activeInfo.tabId;
    lastActiveMediaFrameId = null;
    connect();
    chrome.tabs.sendMessage(activeInfo.tabId, { type: 'vinttea_command', action: 'requestState' }, (res) => {
      if (!chrome.runtime.lastError && res && res.state) {
        lastKnownPlayerState = res.state;
        sendToServer({ type: 'state', state: res.state });
      }
    });
  });

  chrome.tabs.onRemoved.addListener((tabId) => {
    fullscreenTabIds.delete(tabId);
    if (lastActiveMediaTabId === tabId) {
      lastActiveMediaTabId = null;
      lastActiveMediaFrameId = null;
    }
  });

  connect();
});
