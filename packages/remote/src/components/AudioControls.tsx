import { useState, useEffect, useRef } from 'preact/hooks';
import { IconVolume, IconVolumeMute, IconFullscreen } from '../icons';

interface AudioControlsProps {
  volume: number;
  muted: boolean;
  pcVolume?: number;
  pcMuted?: boolean;
  fullscreen?: boolean;
  activeAccent: string;
  onToggleMute: () => void;
  onToggleFullscreen: () => void;
  onSetVolume: (volume: number) => void;
  onSetPcVolume: (volume: number) => void;
  onPcVolumeDelta: (delta: number) => void;
  onTogglePcMute: () => void;
}

const btnStyle = {
  background: '#1d2232',
  border: '1px solid var(--card-border)',
  color: '#f3f4f6',
  borderRadius: 14,
  padding: '14px 10px',
  cursor: 'pointer',
  display: 'flex',
  flexDirection: 'column' as const,
  alignItems: 'center',
  justifyContent: 'center',
  gap: 6,
  userSelect: 'none' as const,
  transition: 'transform 0.1s, background 0.15s, border-color 0.15s',
};

const btnLabelStyle = {
  fontSize: '0.78rem',
  color: 'var(--text-muted)',
  fontWeight: 600,
};

const pcMiniBtnStyle = {
  background: '#1a1e2d',
  border: '1px solid var(--card-border)',
  color: '#e2e8f0',
  borderRadius: 10,
  padding: '7px 12px',
  fontSize: '0.8rem',
  fontWeight: 700,
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 4,
  transition: 'background 0.15s, border-color 0.15s',
};

export function AudioControls({
  volume,
  muted,
  pcVolume,
  pcMuted,
  fullscreen,
  activeAccent,
  onToggleMute,
  onToggleFullscreen,
  onSetVolume,
  onSetPcVolume,
  onPcVolumeDelta,
  onTogglePcMute,
}: AudioControlsProps) {
  const [draggingPcVol, setDraggingPcVol] = useState<number | null>(null);
  const lastPcSendRef = useRef(0);

  useEffect(() => {
    if (draggingPcVol !== null && pcVolume !== undefined) {
      // Clear optimistic drag once server confirms or after a short settle
      const t = window.setTimeout(() => setDraggingPcVol(null), 350);
      return () => window.clearTimeout(t);
    }
  }, [pcVolume, draggingPcVol]);

  const effectivePcVolume =
    draggingPcVol !== null ? draggingPcVol : pcVolume !== undefined ? pcVolume : 1;
  const pcPercent = pcMuted ? 0 : Math.round(effectivePcVolume * 100);

  const handlePcSliderInput = (rawPercent: number) => {
    const level = Math.max(0, Math.min(1, rawPercent / 100));
    setDraggingPcVol(level);
    const now = Date.now();
    if (now - lastPcSendRef.current >= 45) {
      lastPcSendRef.current = now;
      onSetPcVolume(level);
    }
  };

  const handlePcSliderCommit = (rawPercent: number) => {
    const level = Math.max(0, Math.min(1, rawPercent / 100));
    setDraggingPcVol(level);
    onSetPcVolume(level);
  };

  return (
    <div
      style={{
        background: 'var(--card)',
        border: '1px solid var(--card-border)',
        borderRadius: 20,
        padding: 16,
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
      }}
    >
      {/* Top Row: Video Mute & Fullscreen */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <button onClick={onToggleMute} style={btnStyle}>
          {muted ? (
            <IconVolumeMute size={22} color="#f87171" />
          ) : (
            <IconVolume size={22} />
          )}
          <span style={btnLabelStyle}>{muted ? 'Silenciado' : 'Mute'}</span>
        </button>

        <button
          className="fullscreen-button"
          onClick={onToggleFullscreen}
          style={{
            ...btnStyle,
            background: fullscreen ? 'rgba(99, 102, 241, 0.25)' : '#1d2232',
            borderColor: fullscreen ? '#818cf8' : 'var(--card-border)',
            boxShadow: fullscreen ? '0 0 16px rgba(99, 102, 241, 0.35)' : 'none',
          }}
        >
          <IconFullscreen size={22} color={fullscreen ? '#818cf8' : '#f3f4f6'} />
          <span
            style={{
              ...btnLabelStyle,
              color: fullscreen ? '#818cf8' : '#f3f4f6',
              fontWeight: 700,
            }}
          >
            {fullscreen ? 'Salir pantalla' : 'Pantalla compl.'}
          </span>
        </button>
      </div>

      {/* Video Volume Slider */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          padding: '6px 10px',
          background: '#12151f',
          borderRadius: 12,
          border: '1px solid var(--card-border)',
        }}
      >
        <span style={{ display: 'flex', color: 'var(--text-muted)' }}>
          <IconVolume size={18} />
        </span>
        <input
          type="range"
          min="0"
          max="100"
          value={muted ? 0 : Math.round(volume * 100)}
          onInput={(e) => {
            const target = e.target as HTMLInputElement;
            onSetVolume(Number(target.value) / 100);
          }}
          style={{
            flex: 1,
            accentColor: activeAccent,
            cursor: 'pointer',
            height: 6,
          }}
        />
        <span
          style={{
            fontSize: '0.75rem',
            fontWeight: 700,
            minWidth: 34,
            textAlign: 'right',
            color: 'var(--text-muted)',
          }}
        >
          {muted ? '0%' : `${Math.round(volume * 100)}%`}
        </span>
      </div>

      {/* PC Master Volume Section (Windows Master Volume) */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          paddingTop: 12,
          borderTop: '1px solid rgba(255, 255, 255, 0.07)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: '0.9rem' }}>🖥️</span>
            <span
              style={{
                fontSize: '0.78rem',
                fontWeight: 800,
                color: 'var(--text-muted)',
                textTransform: 'uppercase',
              }}
            >
              Audio PC
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              onClick={() => onPcVolumeDelta(-0.05)}
              title="Bajar volumen de la PC (-5%)"
              style={pcMiniBtnStyle}
            >
              <span>🔉</span>
              <span>-5%</span>
            </button>

            <button
              onClick={onTogglePcMute}
              title="Silenciar / Reactivar audio de la PC"
              style={{
                ...pcMiniBtnStyle,
                background: pcMuted ? 'rgba(239, 68, 68, 0.2)' : '#1a1e2d',
                borderColor: pcMuted ? '#ef4444' : 'var(--card-border)',
                color: pcMuted ? '#fca5a5' : '#e2e8f0',
              }}
            >
              <span>{pcMuted ? '🔇' : '🔊'}</span>
              <span>{pcMuted ? 'Muteado' : 'Mute'}</span>
            </button>

            <button
              onClick={() => onPcVolumeDelta(0.05)}
              title="Subir volumen de la PC (+5%)"
              style={pcMiniBtnStyle}
            >
              <span>🔊</span>
              <span>+5%</span>
            </button>
          </div>
        </div>

        {/* PC Master Volume Slider */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '6px 10px',
            background: '#12151f',
            borderRadius: 12,
            border: '1px solid var(--card-border)',
          }}
        >
          <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            {pcMuted ? '🔇' : '🖥️'}
          </span>
          <input
            type="range"
            min="0"
            max="100"
            value={pcPercent}
            onInput={(e) => {
              const target = e.target as HTMLInputElement;
              handlePcSliderInput(Number(target.value));
            }}
            onChange={(e) => {
              const target = e.target as HTMLInputElement;
              handlePcSliderCommit(Number(target.value));
            }}
            style={{
              flex: 1,
              accentColor: pcMuted ? '#ef4444' : '#38bdf8',
              cursor: 'pointer',
              height: 6,
            }}
          />
          <span
            style={{
              fontSize: '0.75rem',
              fontWeight: 700,
              minWidth: 38,
              textAlign: 'right',
              color: pcMuted ? '#f87171' : '#38bdf8',
            }}
          >
            {pcVolume === undefined && draggingPcVol === null ? '--' : `${pcPercent}%`}
          </span>
        </div>
      </div>
    </div>
  );
}
