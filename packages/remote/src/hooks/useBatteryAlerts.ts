import { useState, useEffect, useRef, useCallback } from 'preact/hooks';
import type { BatteryState } from '@vinttea/shared';

export interface BatterySettings {
  enabled: boolean;
  alertLow: boolean;
  alertFull: boolean;
  systemNotifications: boolean;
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

export function useBatteryAlerts(pcBattery?: BatteryState) {
  const [settings, setSettingsState] = useState<BatterySettings>(loadSettings);
  const [activeToast, setActiveToast] = useState<BatteryToast | null>(null);
  const [phoneBattery, setPhoneBattery] = useState<{ percent: number; charging: boolean } | null>(null);

  // Alert tracking flags to prevent duplicate / overlapping notifications
  const alertedPcLowRef = useRef(false);
  const alertedPcCriticalRef = useRef(false);
  const alertedPcFullRef = useRef(false);

  const alertedPhoneLowRef = useRef(false);
  const alertedPhoneCriticalRef = useRef(false);
  const alertedPhoneFullRef = useRef(false);

  const toastTimerRef = useRef<number | null>(null);

  const updateSettings = useCallback((newSettings: Partial<BatterySettings>) => {
    setSettingsState((prev) => {
      const updated = { ...prev, ...newSettings };
      saveSettings(updated);
      return updated;
    });
  }, []);

  const triggerAlert = useCallback(
    (toast: BatteryToast) => {
      if (!settings.enabled) return;

      // 1. Show in-app dismissible toast
      setActiveToast(toast);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      toastTimerRef.current = window.setTimeout(() => {
        setActiveToast(null);
      }, 7000);

      // 2. Gentle vibration on phone
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate([180, 80, 180]);
      }

      // 3. System notification if granted and enabled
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
    [settings.enabled, settings.systemNotifications]
  );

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

      // Reset alert flags when conditions clear
      if (charging || percent > 25) {
        alertedPhoneLowRef.current = false;
      }
      if (charging || percent > 15) {
        alertedPhoneCriticalRef.current = false;
      }
      if (!charging || percent < 95) {
        alertedPhoneFullRef.current = false;
      }

      // Alert Phone Full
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

      // Alert Phone Critical (<=10%)
      if (settings.alertLow && !charging && percent <= 10 && !alertedPhoneCriticalRef.current) {
        alertedPhoneCriticalRef.current = true;
        alertedPhoneLowRef.current = true; // suppress lower priority
        triggerAlert({
          id: 'phone-critical',
          title: 'Batería de Celular Crítica',
          message: `Nivel al ${percent}%. Conecta el cargador para no interrumpir el control.`,
          icon: '🪫',
          level: 'critical',
        });
      }
      // Alert Phone Low (<=20%)
      else if (settings.alertLow && !charging && percent <= 20 && !alertedPhoneLowRef.current) {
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

    // Reset flags when charging or battery level recovers
    if (charging || percent > 25) {
      alertedPcLowRef.current = false;
    }
    if (charging || percent > 15) {
      alertedPcCriticalRef.current = false;
    }
    if (!charging || percent < 95) {
      alertedPcFullRef.current = false;
    }

    // Alert Notebook Full (100%)
    if (settings.alertFull && charging && percent >= 100 && !alertedPcFullRef.current) {
      alertedPcFullRef.current = true;
      triggerAlert({
        id: 'pc-full',
        title: 'Notebook Cargada al 100%',
        message: 'La batería de la PC está al 100%. Puedes desconectar el cargador.',
        icon: '⚡',
        level: 'success',
      });
    }

    // Alert Notebook Critical (<=10%)
    if (settings.alertLow && !charging && percent <= 10 && !alertedPcCriticalRef.current) {
      alertedPcCriticalRef.current = true;
      alertedPcLowRef.current = true;
      triggerAlert({
        id: 'pc-critical',
        title: 'Batería de Notebook Crítica',
        message: `La PC tiene solo ${percent}% de batería. Conéctala para evitar que se apague.`,
        icon: '🪫',
        level: 'critical',
      });
    }
    // Alert Notebook Low (<=20%)
    else if (settings.alertLow && !charging && percent <= 20 && !alertedPcLowRef.current) {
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
  };
}
