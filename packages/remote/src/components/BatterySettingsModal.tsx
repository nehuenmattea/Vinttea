import type { BatteryState } from '@vinttea/shared';
import type { BatterySettings } from '../hooks/useBatteryAlerts';
import type { KeepAliveStatus, MediaSecondaryActionMode } from '../hooks/useMediaSession';

interface BatterySettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: BatterySettings;
  mediaControlsEnabled: boolean;
  onMediaControlsEnabledChange: (enabled: boolean) => void;
  mediaSecondaryMode: MediaSecondaryActionMode;
  onMediaSecondaryModeChange: (mode: MediaSecondaryActionMode) => void;
  mediaSessionStatus?: KeepAliveStatus;
  onUpdateSettings: (newSettings: Partial<BatterySettings>) => void;
  pcBattery?: BatteryState;
  phoneBattery?: { percent: number; charging: boolean } | null;
  onRequestPermission: () => Promise<boolean>;
  onTestAlert?: () => void;
}

export function BatterySettingsModal({
  isOpen,
  onClose,
  settings,
  mediaControlsEnabled,
  onMediaControlsEnabledChange,
  mediaSecondaryMode,
  onMediaSecondaryModeChange,
  mediaSessionStatus,
  onUpdateSettings,
  pcBattery,
  phoneBattery,
  onRequestPermission,
  onTestAlert,
}: BatterySettingsModalProps) {
  if (!isOpen) return null;

  const isSecureContext = typeof window !== 'undefined' && window.isSecureContext;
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
                Configuración del control
              </h3>
              <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                Alertas de batería y controles del celular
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
          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              padding: '10px 12px',
              background: '#1d2232',
              borderRadius: 12,
              border: '1px solid #2a3148',
              cursor: 'pointer',
              fontSize: '0.83rem',
            }}
          >
            <div>
              <div style={{ fontWeight: 700 }}>Controles multimedia del celular</div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                Mostrar controles de reproducción en la pantalla de bloqueo y notificaciones
              </div>
            </div>
            <input
              type="checkbox"
              checked={mediaControlsEnabled}
              onChange={(e) => onMediaControlsEnabledChange((e.target as HTMLInputElement).checked)}
              style={{ width: 18, height: 18, accentColor: '#6366f1', cursor: 'pointer', flexShrink: 0 }}
            />
          </label>

          {mediaControlsEnabled && (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
                padding: '10px 12px',
                background: '#171b29',
                borderRadius: 12,
                border: '1px solid #262c42',
                fontSize: '0.78rem',
              }}
            >
              <div style={{ fontWeight: 700, color: '#e5e7eb' }}>
                Botones secundarios en notificación
              </div>
              {mediaSessionStatus && (
                <div style={{ fontSize: '0.68rem', color: '#9ca3af' }}>
                  Estado:{' '}
                  <span style={{ color: mediaSessionStatus.startsWith('audio') || mediaSessionStatus === 'web-audio' ? '#10b981' : '#fbbf24', fontWeight: 700 }}>
                    {mediaSessionStatus === 'audio-wav'
                      ? 'Activo (Audio WAV)'
                      : mediaSessionStatus === 'audio-data'
                      ? 'Activo (Data URI)'
                      : mediaSessionStatus === 'web-audio'
                      ? 'Activo (Web Audio)'
                      : mediaSessionStatus === 'waiting-gesture'
                      ? 'Esperando toque en pantalla'
                      : mediaSessionStatus === 'unsupported'
                      ? 'No soportado por el navegador'
                      : 'Desactivado'}
                  </span>
                </div>
              )}
              <div style={{ display: 'flex', gap: 6 }}>
                {(
                  [
                    { id: 'both', label: 'Ambos' },
                    { id: 'episodes', label: 'Episodios' },
                    { id: 'seek', label: '±10 seg' },
                  ] as const
                ).map((opt) => {
                  const active = mediaSecondaryMode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onMediaSecondaryModeChange(opt.id)}
                      style={{
                        flex: 1,
                        padding: '6px 8px',
                        borderRadius: 8,
                        border: active ? '1px solid #6366f1' : '1px solid #2a3148',
                        background: active ? 'rgba(99, 102, 241, 0.22)' : '#1d2232',
                        color: active ? '#c7d2fe' : '#9ca3af',
                        fontWeight: 700,
                        fontSize: '0.74rem',
                        cursor: 'pointer',
                      }}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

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

          {/* Web Sound Beep Alert */}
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
              <div style={{ fontWeight: 600 }}>Pitido en el control web</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                Suena una alerta en el celular además de la PC
              </div>
            </div>
            <input
              type="checkbox"
              disabled={!settings.enabled}
              checked={settings.soundEnabled}
              onChange={(e) => onUpdateSettings({ soundEnabled: (e.target as HTMLInputElement).checked })}
              style={{ width: 18, height: 18, accentColor: '#38bdf8', cursor: 'pointer' }}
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

            {!isSecureContext && (
              <div style={{ fontSize: '0.7rem', color: '#9ca3af', lineHeight: 1.35 }}>
                Por conexión WiFi local (HTTP), el navegador del celular no habilita notificaciones del sistema operativo, pero verás el aviso en pantalla y la app de la PC notificará en Windows.
              </div>
            )}

            {isSecureContext && !hasSysPermission && (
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

        {/* Footer buttons */}
        <div style={{ display: 'flex', gap: 10 }}>
          {onTestAlert && (
            <button
              onClick={onTestAlert}
              style={{
                flex: 1,
                background: 'rgba(56, 189, 248, 0.14)',
                color: '#38bdf8',
                border: '1px solid rgba(56, 189, 248, 0.35)',
                padding: '10px 12px',
                borderRadius: 12,
                fontSize: '0.82rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Probar alerta
            </button>
          )}
          <button
            onClick={onClose}
            style={{
              flex: 1,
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
    </div>
  );
}
