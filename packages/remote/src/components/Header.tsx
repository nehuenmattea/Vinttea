import type { BatteryState } from '@vinttea/shared';
import type { ServiceConfig, AnimeTheme } from '../types/theme';
import { IconCursor } from '../icons';

interface HeaderProps {
  currentService: ServiceConfig;
  animeTheme: AnimeTheme | null;
  activeAccent: string;
  serverConnected: boolean;
  extensionConnected: boolean;
  battery?: BatteryState;
  onOpenBatterySettings?: () => void;
  batteryAlertsEnabled?: boolean;
  pcCursorHidden?: boolean;
  onTogglePcCursor?: () => void;
}

export function Header({
  currentService,
  animeTheme,
  activeAccent,
  serverConnected,
  extensionConnected,
  battery,
  onOpenBatterySettings,
  batteryAlertsEnabled = true,
  pcCursorHidden = false,
  onTogglePcCursor,
}: HeaderProps) {
  // Battery color & icon logic
  const renderBatteryPill = () => {
    if (!battery || !battery.hasBattery) return null;

    const percent = Math.max(0, Math.min(100, battery.percent));
    const isCharging = battery.charging;
    const isLow = percent <= 20;

    const batteryColor = isCharging
      ? '#38bdf8'
      : isLow
      ? '#ef4444'
      : percent <= 40
      ? '#f59e0b'
      : '#10b981';

    return (
      <button
        onClick={onOpenBatterySettings}
        className="battery-pill"
        title={
          isCharging
            ? `Batería de PC: ${percent}% (Cargando) - Clic para configurar`
            : `Batería de PC: ${percent}% - Clic para configurar`
        }
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 5,
          padding: '4px 10px',
          borderRadius: 9999,
          fontSize: '0.72rem',
          fontWeight: 700,
          background: 'var(--card)',
          border: `1px solid ${batteryColor}44`,
          color: batteryColor,
          boxShadow: isCharging ? `0 0 10px ${batteryColor}33` : 'none',
          cursor: onOpenBatterySettings ? 'pointer' : 'default',
        }}
      >
        <span style={{ fontSize: '0.85rem' }}>{isCharging ? '⚡' : '🔋'}</span>
        <span>{percent}%</span>
      </button>
    );
  };

  return (
    <header
      className="remote-header"
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '6px 2px',
        gap: 8,
      }}
    >
      <div className="remote-brand" style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, flexWrap: 'wrap' }}>
        <span className="remote-logo" style={{ fontSize: '1.45rem', fontWeight: 900, letterSpacing: '-0.5px' }}>
          Vint<span style={{ color: activeAccent }}>tea</span>
        </span>
        {currentService.name ? (
          <span
            className="service-badge"
            style={{
              padding: '3px 8px',
              borderRadius: 6,
              fontSize: '0.68rem',
              fontWeight: 800,
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
              background: currentService.badgeBg,
              color: currentService.badgeColor,
              border: `1px solid ${currentService.badgeColor}33`,
            }}
          >
            {currentService.name}
          </span>
        ) : null}
        {animeTheme && (
          <span
            className="anime-badge"
            style={{
              padding: '3px 8px',
              borderRadius: 6,
              fontSize: '0.68rem',
              fontWeight: 800,
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
              background: `${animeTheme.accent}22`,
              color: animeTheme.accent,
              border: `1px solid ${animeTheme.accent}55`,
            }}
          >
            {animeTheme.badge}
          </span>
        )}
      </div>

      <div className="remote-header-actions" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        {renderBatteryPill()}

        {onTogglePcCursor && (
          <button
            type="button"
            onClick={onTogglePcCursor}
            title={pcCursorHidden ? 'Mostrar cursor del mouse en la PC' : 'Ocultar cursor del mouse en la PC'}
            aria-label={pcCursorHidden ? 'Mostrar mouse' : 'Ocultar mouse'}
            style={{
              background: pcCursorHidden ? 'rgba(129, 140, 248, 0.2)' : 'var(--card)',
              border: `1px solid ${pcCursorHidden ? 'rgba(129, 140, 248, 0.55)' : 'var(--card-border)'}`,
              borderRadius: 9999,
              height: 30,
              padding: '0 10px',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 5,
              cursor: 'pointer',
              color: pcCursorHidden ? '#c7d2fe' : 'var(--text-muted)',
              fontSize: '0.72rem',
              fontWeight: 700,
              whiteSpace: 'nowrap',
            }}
          >
            <IconCursor size={15} hidden={pcCursorHidden} />
            <span>{pcCursorHidden ? 'Mouse oculto' : 'Ocultar mouse'}</span>
          </button>
        )}

        {/* Battery / Notification settings button */}
        {onOpenBatterySettings && (
          <button
            onClick={onOpenBatterySettings}
            title="Configuración de alertas de batería"
            style={{
              background: 'var(--card)',
              border: '1px solid var(--card-border)',
              borderRadius: 9999,
              width: 30,
              height: 30,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '0.85rem',
              cursor: 'pointer',
              color: batteryAlertsEnabled ? '#38bdf8' : 'var(--text-muted)',
              position: 'relative',
            }}
          >
            <span>🔔</span>
            {batteryAlertsEnabled && (
              <span
                style={{
                  position: 'absolute',
                  top: 5,
                  right: 5,
                  width: 6,
                  height: 6,
                  borderRadius: '50%',
                  background: '#38bdf8',
                }}
              />
            )}
          </button>
        )}

        {/* Connection status pill */}
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '5px 11px',
            borderRadius: 9999,
            fontSize: '0.74rem',
            fontWeight: 600,
            background: 'var(--card)',
            border: '1px solid var(--card-border)',
          }}
        >
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              background:
                serverConnected && extensionConnected
                  ? 'var(--success)'
                  : serverConnected
                  ? 'var(--warning)'
                  : '#ef4444',
            }}
          />
          <span>
            {serverConnected && extensionConnected
              ? 'PC Conectada'
              : serverConnected
              ? 'Extensión Offline'
              : 'Desconectado'}
          </span>
        </div>
      </div>
    </header>
  );
}
