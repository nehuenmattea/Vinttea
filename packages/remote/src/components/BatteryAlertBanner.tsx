import type { BatteryToast } from '../hooks/useBatteryAlerts';

interface BatteryAlertBannerProps {
  toast: BatteryToast | null;
  onDismiss: () => void;
  onOpenSettings: () => void;
}

export function BatteryAlertBanner({ toast, onDismiss, onOpenSettings }: BatteryAlertBannerProps) {
  if (!toast) return null;

  const bgGradient =
    toast.level === 'critical'
      ? 'linear-gradient(135deg, #ef4444, #991b1b)'
      : toast.level === 'warning'
      ? 'linear-gradient(135deg, #f59e0b, #b45309)'
      : 'linear-gradient(135deg, #10b981, #047857)';

  return (
    <div
      style={{
        position: 'fixed',
        top: 14,
        left: '50%',
        transform: 'translateX(-50%)',
        width: 'calc(100% - 28px)',
        maxWidth: 440,
        zIndex: 999999,
        background: bgGradient,
        color: '#ffffff',
        padding: '12px 14px',
        borderRadius: 16,
        boxShadow: '0 8px 30px rgba(0, 0, 0, 0.55)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        animation: 'slideDown 0.25s ease-out',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
        <span style={{ fontSize: '1.4rem', lineHeight: 1 }}>{toast.icon}</span>
        <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
          <span style={{ fontSize: '0.86rem', fontWeight: 800, letterSpacing: '-0.2px' }}>
            {toast.title}
          </span>
          <span
            style={{
              fontSize: '0.75rem',
              opacity: 0.92,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {toast.message}
          </span>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
        <button
          onClick={onOpenSettings}
          title="Configuración de alertas"
          style={{
            background: 'rgba(255, 255, 255, 0.2)',
            border: 'none',
            color: '#fff',
            padding: '5px 8px',
            borderRadius: 8,
            fontSize: '0.72rem',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          ⚙️
        </button>
        <button
          onClick={onDismiss}
          title="Cerrar"
          style={{
            background: 'rgba(255, 255, 255, 0.25)',
            border: 'none',
            color: '#fff',
            width: 26,
            height: 26,
            borderRadius: '50%',
            fontSize: '0.8rem',
            fontWeight: 800,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
          }}
        >
          ✕
        </button>
      </div>
    </div>
  );
}
