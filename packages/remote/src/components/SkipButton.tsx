import { IconFastForward } from '../icons';

interface SkipButtonProps {
  isSkipVisible: boolean;
  skipText: string;
  activeAccent: string;
  isDragonBall?: boolean;
  onSkip: () => void;
}

export function SkipButton({
  isSkipVisible,
  skipText,
  activeAccent,
  isDragonBall = false,
  onSkip,
}: SkipButtonProps) {
  return (
    <div style={{ width: '100%', position: 'relative' }}>
      <button
        className={`skip-intro-button${isDragonBall ? (isSkipVisible ? ' ssj-skip-active' : ' ssj-skip-idle') : ''}`}
        onClick={onSkip}
        disabled={!isSkipVisible}
        style={{
          width: '100%',
          padding: '14px 16px',
          borderRadius: 14,
          border: isSkipVisible
            ? `1.5px solid ${isDragonBall ? '#fde047' : activeAccent}`
            : isDragonBall
            ? '1px solid rgba(251, 191, 36, 0.32)'
            : '1px solid var(--card-border)',
          background: isSkipVisible
            ? isDragonBall
              ? 'linear-gradient(135deg, rgba(245, 158, 11, 0.35), rgba(234, 88, 12, 0.5))'
              : `linear-gradient(135deg, ${activeAccent}22, ${activeAccent}44)`
            : '#161924',
          color: isSkipVisible ? '#ffffff' : isDragonBall ? '#fcd34d' : '#6b7280',
          fontWeight: 700,
          fontSize: '0.95rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 10,
          cursor: isSkipVisible ? 'pointer' : 'default',
          opacity: isSkipVisible ? 1 : isDragonBall ? 0.65 : 0.4,
          transition: 'all 0.25s ease',
          boxShadow: isSkipVisible
            ? isDragonBall
              ? '0 0 24px rgba(251, 191, 36, 0.55)'
              : `0 0 18px ${activeAccent}44`
            : 'none',
        }}
      >
        {isDragonBall && (
          <div className="ssj-ki-layer ssj-ki-layer-compact" aria-hidden="true">
            <div className="ssj-flame-glow" />
            <span className="ssj-flame-tongue t1" />
            <span className="ssj-flame-tongue t2" />
            <span className="ssj-flame-tongue t3" />
            <span className="ssj-ki-spark s1" />
            <span className="ssj-ki-spark s2" />
          </div>
        )}
        <span className="skip-intro-content" style={{ position: 'relative', zIndex: 2 }}>
          <IconFastForward size={20} color={isSkipVisible ? (isDragonBall ? '#fde047' : activeAccent) : isDragonBall ? '#fbbf24' : '#6b7280'} />
          <span>{skipText}</span>
        </span>
        {isSkipVisible && (
          <span
            className="skip-available-badge"
            style={{
              fontSize: '0.65rem',
              padding: '2px 6px',
              borderRadius: 4,
              background: isDragonBall ? '#f59e0b' : activeAccent,
              color: '#fff',
              fontWeight: 800,
              zIndex: 2,
            }}
          >
            DISPONIBLE
          </span>
        )}
      </button>
    </div>
  );
}
