import type { BatteryState } from '@vinttea/shared';
import type { BatterySettings } from '../hooks/useBatteryAlerts';

interface BatterySettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: BatterySettings;
  onUpdateSettings: (newSettings: Partial<BatterySettings>) => void;
  pcBattery?: BatteryState;
  phoneBattery?: { percent: number; charging: boolean } | null;
  onRequestPermission: () => Promise<boolean>;
}

export function BatterySettingsModal({
  isOpen,
  onClose,
  settings,
  onUpdateSettings,
  pcBattery,
  phoneBattery,
  onRequestPermission,
}: BatterySettingsModalProps) {
  if (!isOpen) return null;

  const hasSysPermission =
    typeof window !== 'undefined' &&
    'Notification' in window &&
    Notification.permission === 'granted';

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0, 0, 0, 0.75)',
        backdropFilter: 'blur(8px)',
        zIndex: 999999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: '#161924',
          border: '1px solid #2e354a',
          borderRadius: 22,
          padding: 22,
          maxWidth: 380,
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
          boxShadow: '0 12px 40px rgba(0,0,0,0.8)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: '1.4rem' }}>🔋</span>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800 }}>
                Alertas de Batería
              </h3>
              <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                Configuración de avisos para PC y Celular
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              background: '#232838',
              border: 'none',
              color: '#9ca3af',
              width: 30,
              height: 30,
              borderRadius: '50%',
              fontSize: '0.9rem',
              cursor: 'pointer',
            }}
          >
            ✕
          </button>
        </div>

        {/* Current status pill row */}
        <div
          style={{
            display: 'flex',
            gap: 8,
            padding: '10px 12px',
            background: '#1d2232',
            borderRadius: 12,
            border: '1px solid #2a3148',
          }}
        >
          {/* PC status */}
          <div style={{ flex: 1, fontSize: '0.75rem' }}>
            <div style={{ color: '#9ca3af', fontWeight: 600 }}>Notebook / PC</div>
            <div style={{ fontWeight: 800, color: pcBattery?.hasBattery ? '#38bdf8' : '#6b7280' }}>
              {pcBattery?.hasBattery
                ? `${pcBattery.percent}% ${pcBattery.charging ? '⚡ (Cargando)' : ''}`
                : 'Conectado a corriente'}
            </div>
          </div>

          {/* Phone status */}
          <div style={{ flex: 1, fontSize: '0.75rem', borderLeft: '1px solid #2a3148', paddingLeft: 8 }}>
            <div style={{ color: '#9ca3af', fontWeight: 600 }}>Celular</div>
            <div style={{ fontWeight: 800, color: phoneBattery ? '#10b981' : '#6b7280' }}>
              {phoneBattery
                ? `${phoneBattery.percent}% ${phoneBattery.charging ? '⚡ (Cargando)' : ''}`
                : 'No disponible'}
            </div>
          </div>
        </div>

        {/* Toggles */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {/* Master Enable */}
          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              cursor: 'pointer',
              fontSize: '0.86rem',
              fontWeight: 700,
            }}
          >
            <span>Activar avisos de batería</span>
            <input
              type="checkbox"
              checked={settings.enabled}
              onChange={(e) => onUpdateSettings({ enabled: (e.target as HTMLInputElement).checked })}
              style={{ width: 18, height: 18, accentColor: '#38bdf8', cursor: 'pointer' }}
            />
          </label>

          {/* Low Battery Alert */}
          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              cursor: settings.enabled ? 'pointer' : 'default',
              opacity: settings.enabled ? 1 : 0.45,
              fontSize: '0.83rem',
            }}
          >
            <div>
              <div style={{ fontWeight: 600 }}>Aviso de batería baja</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                Avisa al 20% y 10% (una sola vez)
              </div>
            </div>
            <input
              type="checkbox"
              disabled={!settings.enabled}
              checked={settings.alertLow}
              onChange={(e) => onUpdateSettings({ alertLow: (e.target as HTMLInputElement).checked })}
              style={{ width: 18, height: 18, accentColor: '#f59e0b', cursor: 'pointer' }}
            />
          </label>

          {/* Full Battery Alert */}
          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              cursor: settings.enabled ? 'pointer' : 'default',
              opacity: settings.enabled ? 1 : 0.45,
              fontSize: '0.83rem',
            }}
          >
            <div>
              <div style={{ fontWeight: 600 }}>Aviso de batería 100%</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                Avisa cuando se completa la carga
              </div>
            </div>
            <input
              type="checkbox"
              disabled={!settings.enabled}
              checked={settings.alertFull}
              onChange={(e) => onUpdateSettings({ alertFull: (e.target as HTMLInputElement).checked })}
              style={{ width: 18, height: 18, accentColor: '#10b981', cursor: 'pointer' }}
            />
          </label>

          {/* System Notifications */}
          <div
            style={{
              padding: '10px 12px',
              background: '#1d2232',
              borderRadius: 12,
              border: '1px solid #2a3148',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontSize: '0.82rem', fontWeight: 700 }}>Notificaciones nativas</div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                  Avisar en pantalla de bloqueo y barra de estado
                </div>
              </div>
              <input
                type="checkbox"
                disabled={!settings.enabled}
                checked={settings.systemNotifications && hasSysPermission}
                onChange={(e) => {
                  const checked = (e.target as HTMLInputElement).checked;
                  if (checked && !hasSysPermission) {
                    onRequestPermission();
                  } else {
                    onUpdateSettings({ systemNotifications: checked });
                  }
                }}
                style={{ width: 18, height: 18, accentColor: '#6366f1', cursor: 'pointer' }}
              />
            </div>

            {!hasSysPermission && (
              <button
                onClick={onRequestPermission}
                style={{
                  background: 'rgba(99, 102, 241, 0.2)',
                  border: '1px solid rgba(99, 102, 241, 0.4)',
                  color: '#818cf8',
                  padding: '6px 12px',
                  borderRadius: 8,
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  textAlign: 'center',
                }}
              >
                🔔 Solicitar permiso de notificaciones
              </button>
            )}
          </div>
        </div>

        {/* Footer close button */}
        <button
          onClick={onClose}
          style={{
            background: 'var(--card-border)',
            color: '#ffffff',
            border: 'none',
            padding: '10px 16px',
            borderRadius: 12,
            fontSize: '0.85rem',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          Listo
        </button>
      </div>
    </div>
  );
}
