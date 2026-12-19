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
  padding: '6px 10px',
  fontSize: '0.76rem',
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
      {/* Quick actions: Player Mute & Fullscreen */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <button
          onClick={onToggleMute}
          style={{
            ...btnStyle,
            background: muted ? 'rgba(239, 68, 68, 0.14)' : '#1d2232',
            borderColor: muted ? 'rgba(239, 68, 68, 0.45)' : 'var(--card-border)',
          }}
        >
          {muted ? <IconVolumeMute size={22} color="#f87171" /> : <IconVolume size={22} />}
          <span style={{ ...btnLabelStyle, color: muted ? '#fca5a5' : 'var(--text-muted)' }}>
            {muted ? 'Video silenciado' : 'Silenciar video'}
          </span>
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

      {/* Player Volume Slider */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
          padding: '10px 12px',
          background: '#12151f',
          borderRadius: 14,
          border: '1px solid var(--card-border)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontSize: '0.73rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Volumen del reproductor
          </span>
          <span style={{ fontSize: '0.75rem', fontWeight: 800, color: muted ? '#f87171' : activeAccent }}>
            {muted ? 'Mute' : `${Math.round(volume * 100)}%`}
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ display: 'flex', color: muted ? '#f87171' : 'var(--text-muted)' }}>
            {muted ? <IconVolumeMute size={17} /> : <IconVolume size={17} />}
          </span>
          <input
            type="range"
            min="0"
            max="100"
            value={muted ? 0 : Math.round(volume * 100)}
            onInput={(e) => onSetVolume(Number((e.target as HTMLInputElement).value) / 100)}
            style={{ flex: 1, accentColor: activeAccent, cursor: 'pointer', height: 6 }}
          />
        </div>
      </div>

      {/* PC Master Volume (Windows) */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          padding: '12px',
          background: '#12151f',
          borderRadius: 14,
          border: '1px solid var(--card-border)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: '0.9rem' }}>🖥️</span>
            <span style={{ fontSize: '0.73rem', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Volumen de la PC
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              onClick={() => onPcVolumeDelta(-0.05)}
              title="Bajar volumen de la PC (-5%)"
              style={pcMiniBtnStyle}
            >
              -5%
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
              {pcMuted ? 'Muteado' : 'Mute'}
            </button>

            <button
              onClick={() => onPcVolumeDelta(0.05)}
              title="Subir volumen de la PC (+5%)"
              style={pcMiniBtnStyle}
            >
              +5%
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ display: 'flex', color: pcMuted ? '#f87171' : '#38bdf8' }}>
            {pcMuted ? <IconVolumeMute size={17} /> : <IconVolume size={17} />}
          </span>
          <input
            type="range"
            min="0"
            max="100"
            value={pcPercent}
            onInput={(e) => handlePcSliderInput(Number((e.target as HTMLInputElement).value))}
            onChange={(e) => handlePcSliderCommit(Number((e.target as HTMLInputElement).value))}
            style={{
              flex: 1,
              accentColor: pcMuted ? '#ef4444' : '#38bdf8',
              cursor: 'pointer',
              height: 6,
            }}
          />
          <span
            style={{
              minWidth: 38,
              textAlign: 'right',
              color: pcMuted ? '#f87171' : '#38bdf8',
              fontSize: '0.75rem',
              fontWeight: 800,
            }}
          >
            {pcVolume === undefined && draggingPcVol === null ? '--' : pcMuted ? 'Mute' : `${pcPercent}%`}
          </span>
        </div>
      </div>
    </div>
  );
}
