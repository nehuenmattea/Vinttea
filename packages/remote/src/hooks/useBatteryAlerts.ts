import { useState, useEffect, useRef, useCallback } from 'preact/hooks';
import type { BatteryState, BatteryAlertSettings } from '@vinttea/shared';

export interface BatterySettings extends BatteryAlertSettings {
  systemNotifications: boolean;
  soundEnabled: boolean;
}

export interface BatteryToast {
  id: string;
  title: string;
  message: string;
  icon: string;
  level: 'warning' | 'critical' | 'success';
}

const SETTINGS_KEY = 'vinttea_battery_settings';

const DEFAULT_SETTINGS: BatterySettings = {
  enabled: true,
  alertLow: true,
  alertFull: true,
  systemNotifications: true,
  soundEnabled: true,
};

function loadSettings(): BatterySettings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {}
  return DEFAULT_SETTINGS;
}

function saveSettings(settings: BatterySettings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {}
}

let sharedAudioCtx: AudioContext | null = null;
let pendingBeepLevel: 'warning' | 'critical' | 'success' | null = null;
let audioUnlockAttached = false;

function getOrCreateAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    sharedAudioCtx = new AudioCtx();
  }
  return sharedAudioCtx;
}

function scheduleTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  peakGain: number,
  type: OscillatorType = 'triangle'
) {
  const start = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(peakGain, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

function renderBeepPattern(ctx: AudioContext, level: 'warning' | 'critical' | 'success') {
  if (level === 'critical') {
    scheduleTone(ctx, 880, 0, 0.14, 0.45, 'square');
    scheduleTone(ctx, 660, 0.2, 0.14, 0.45, 'square');
    scheduleTone(ctx, 880, 0.4, 0.24, 0.45, 'square');
  } else if (level === 'warning') {
    scheduleTone(ctx, 660, 0, 0.15, 0.35, 'triangle');
    scheduleTone(ctx, 520, 0.22, 0.22, 0.35, 'triangle');
  } else {
    scheduleTone(ctx, 587.33, 0, 0.13, 0.3, 'sine');
    scheduleTone(ctx, 880, 0.17, 0.22, 0.32, 'sine');
  }
}

function ensureAudioUnlocked() {
  if (typeof window === 'undefined' || audioUnlockAttached) return;
  audioUnlockAttached = true;

  const unlock = () => {
    const ctx = getOrCreateAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx
        .resume()
        .then(() => {
          if (pendingBeepLevel) {
            const level = pendingBeepLevel;
            pendingBeepLevel = null;
            renderBeepPattern(ctx, level);
          }
        })
        .catch(() => {});
    } else if (pendingBeepLevel) {
      const level = pendingBeepLevel;
      pendingBeepLevel = null;
      renderBeepPattern(ctx, level);
    }
  };

  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('touchstart', unlock, { passive: true });
  window.addEventListener('click', unlock, { passive: true });
  window.addEventListener('keydown', unlock, { passive: true });
}

function playAlertBeep(level: 'warning' | 'critical' | 'success') {
  try {
    const ctx = getOrCreateAudioContext();
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      pendingBeepLevel = level;
      ctx
        .resume()
        .then(() => {
          if (ctx.state === 'running' && pendingBeepLevel) {
            const lvl = pendingBeepLevel;
            pendingBeepLevel = null;
            renderBeepPattern(ctx, lvl);
          }
        })
        .catch(() => {});
      return;
    }

    pendingBeepLevel = null;
    renderBeepPattern(ctx, level);
  } catch {}
}

export function useBatteryAlerts(
  pcBattery?: BatteryState,
  onSyncSettings?: (settings: BatteryAlertSettings) => void
) {
  const [settings, setSettingsState] = useState<BatterySettings>(loadSettings);
  const [activeToast, setActiveToast] = useState<BatteryToast | null>(null);
  const [phoneBattery, setPhoneBattery] = useState<{ percent: number; charging: boolean } | null>(null);

  const alertedPcLowRef = useRef(false);
  const alertedPcCriticalRef = useRef(false);
  const alertedPcFullRef = useRef(false);

  const alertedPhoneLowRef = useRef(false);
  const alertedPhoneCriticalRef = useRef(false);
  const alertedPhoneFullRef = useRef(false);

  const toastTimerRef = useRef<number | null>(null);

  // Pre-unlock Web Audio API on first user gesture so background battery alerts can beep
  useEffect(() => {
    ensureAudioUnlocked();
  }, []);

  // Sync settings to PC server whenever they change or on mount
  useEffect(() => {
    onSyncSettings?.({
      enabled: settings.enabled,
      alertLow: settings.alertLow,
      alertFull: settings.alertFull,
    });
  }, [settings.enabled, settings.alertLow, settings.alertFull, onSyncSettings]);

  const updateSettings = useCallback((newSettings: Partial<BatterySettings>) => {
    setSettingsState((prev) => {
      const updated = { ...prev, ...newSettings };
      saveSettings(updated);
      return updated;
    });
  }, []);

  const triggerAlert = useCallback(
    (toast: BatteryToast, ignoreDisabled: boolean = false) => {
      if (!settings.enabled && !ignoreDisabled) return;

      // 1. Show in-app dismissible toast
      setActiveToast(toast);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      toastTimerRef.current = window.setTimeout(() => {
        setActiveToast(null);
      }, 7500);

      // 2. Vibration & clear alert beep on web control
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(toast.level === 'critical' ? [220, 90, 220, 90, 260] : [180, 80, 180]);
      }
      if (settings.soundEnabled) {
        playAlertBeep(toast.level);
      }

      // 3. Browser native notification if supported & granted (requires HTTPS or localhost)
      if (
        settings.systemNotifications &&
        typeof window !== 'undefined' &&
        'Notification' in window &&
        Notification.permission === 'granted'
      ) {
        try {
          new Notification(toast.title, {
            body: toast.message,
            icon: '/icon.svg',
            badge: '/icon.svg',
            tag: `vinttea-battery-${toast.id}`,
          });
        } catch {}
      }
    },
    [settings.enabled, settings.systemNotifications, settings.soundEnabled]
  );

  const testBatteryAlert = useCallback(() => {
    triggerAlert(
      {
        id: 'test-alert',
        title: 'Alerta de Batería Activa',
        message: 'Avisaremos en el celular y en la PC al 20%, 10% o 100%.',
        icon: '🔋',
        level: 'success',
      },
      true
    );
  }, [triggerAlert]);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setActiveToast(null);
  }, []);

  // Monitor Phone / Mobile Battery via Battery Status API
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('getBattery' in navigator)) return;

    let batteryManager: any = null;

    const updatePhoneState = () => {
      if (!batteryManager) return;
      const percent = Math.round(batteryManager.level * 100);
      const charging = Boolean(batteryManager.charging);
      setPhoneBattery({ percent, charging });

      if (!settings.enabled) return;

      if (charging || percent > 25) {
        alertedPhoneLowRef.current = false;
      }
      if (charging || percent > 15) {
        alertedPhoneCriticalRef.current = false;
      }
      if (!charging || percent < 95) {
        alertedPhoneFullRef.current = false;
      }

      if (settings.alertFull && charging && percent >= 100 && !alertedPhoneFullRef.current) {
        alertedPhoneFullRef.current = true;
        triggerAlert({
          id: 'phone-full',
          title: 'Celular Cargado 100%',
          message: 'La batería del teléfono está completamente cargada.',
          icon: '⚡',
          level: 'success',
        });
      }

      if (settings.alertLow && !charging && percent <= 10 && !alertedPhoneCriticalRef.current) {
        alertedPhoneCriticalRef.current = true;
        alertedPhoneLowRef.current = true;
        triggerAlert({
          id: 'phone-critical',
          title: 'Batería de Celular Crítica',
          message: `Nivel al ${percent}%. Conecta el cargador para no interrumpir el control.`,
          icon: '🪫',
          level: 'critical',
        });
      } else if (settings.alertLow && !charging && percent <= 20 && !alertedPhoneLowRef.current) {
        alertedPhoneLowRef.current = true;
        triggerAlert({
          id: 'phone-low',
          title: 'Batería de Celular Baja',
          message: `Nivel al ${percent}%. Te queda poca carga en el teléfono.`,
          icon: '🔋',
          level: 'warning',
        });
      }
    };

    (navigator as any).getBattery().then((bm: any) => {
      batteryManager = bm;
      updatePhoneState();
      bm.addEventListener('levelchange', updatePhoneState);
      bm.addEventListener('chargingchange', updatePhoneState);
    }).catch(() => {});

    return () => {
      if (batteryManager) {
        batteryManager.removeEventListener('levelchange', updatePhoneState);
        batteryManager.removeEventListener('chargingchange', updatePhoneState);
      }
    };
  }, [settings.enabled, settings.alertLow, settings.alertFull, triggerAlert]);

  // Monitor PC / Notebook Battery from server state
  useEffect(() => {
    if (!pcBattery || !pcBattery.hasBattery || !settings.enabled) return;

    const percent = Math.round(pcBattery.percent);
    const charging = Boolean(pcBattery.charging);

    if (charging || percent > 25) {
      alertedPcLowRef.current = false;
    }
    if (charging || percent > 15) {
      alertedPcCriticalRef.current = false;
    }
    if (!charging || percent < 95) {
      alertedPcFullRef.current = false;
    }

    if (settings.alertFull && charging && percent >= 100 && !alertedPcFullRef.current) {
      alertedPcFullRef.current = true;
      triggerAlert({
        id: 'pc-full',
        title: 'Notebook Cargada al 100%',
        message: 'La batería de la PC está al 100%. Podés desconectar el cargador.',
        icon: '⚡',
        level: 'success',
      });
    }

    if (settings.alertLow && !charging && percent <= 10 && !alertedPcCriticalRef.current) {
      alertedPcCriticalRef.current = true;
      alertedPcLowRef.current = true;
      triggerAlert({
        id: 'pc-critical',
        title: 'Batería de Notebook Crítica',
        message: `La PC tiene solo ${percent}% de batería. Conectala para evitar que se apague.`,
        icon: '🪫',
        level: 'critical',
      });
    } else if (settings.alertLow && !charging && percent <= 20 && !alertedPcLowRef.current) {
      alertedPcLowRef.current = true;
      triggerAlert({
        id: 'pc-low',
        title: 'Batería de Notebook Baja',
        message: `La PC tiene ${percent}% de batería restante.`,
        icon: '🔋',
        level: 'warning',
      });
    }
  }, [pcBattery, settings.enabled, settings.alertLow, settings.alertFull, triggerAlert]);

  const requestNotificationPermission = useCallback(async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return false;
    try {
      const res = await Notification.requestPermission();
      const granted = res === 'granted';
      updateSettings({ systemNotifications: granted });
      return granted;
    } catch {
      return false;
    }
  }, [updateSettings]);

  return {
    settings,
    updateSettings,
    activeToast,
    dismissToast,
    phoneBattery,
    requestNotificationPermission,
    testBatteryAlert,
  };
}
