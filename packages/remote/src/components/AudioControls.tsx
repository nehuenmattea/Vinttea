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
  const pcPercent = Math.round(effectivePcVolume * 100);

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
      {/* Player mute and fullscreen controls */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <button onClick={onToggleMute} style={btnStyle}>
          {muted ? <IconVolumeMute size={22} color="#f87171" /> : <IconVolume size={22} />}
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

      {/* Separate but visually matched sliders for platform and system audio */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', background: '#12151f', borderRadius: 12, border: '1px solid var(--card-border)' }}>
          <span style={{ width: 72, color: 'var(--text-muted)', fontSize: '0.74rem', fontWeight: 700 }}>Plataforma</span>
          <span style={{ display: 'flex', color: 'var(--text-muted)' }}>{muted ? <IconVolumeMute size={17} /> : <IconVolume size={17} />}</span>
          <input type="range" min="0" max="100" value={muted ? 0 : Math.round(volume * 100)}
            onInput={(e) => onSetVolume(Number((e.target as HTMLInputElement).value) / 100)}
            style={{ flex: 1, accentColor: activeAccent, cursor: 'pointer', height: 6 }} />
          <span style={{ minWidth: 36, textAlign: 'right', color: activeAccent, fontSize: '0.75rem', fontWeight: 700 }}>
            {muted ? '0%' : `${Math.round(volume * 100)}%`}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', background: '#12151f', borderRadius: 12, border: '1px solid var(--card-border)' }}>
          <span style={{ width: 72, color: 'var(--text-muted)', fontSize: '0.74rem', fontWeight: 700 }}>Sistema</span>
          <span style={{ display: 'flex', color: pcMuted ? '#f87171' : 'var(--text-muted)' }}>{pcMuted ? <IconVolumeMute size={17} /> : <IconVolume size={17} />}</span>
          <input type="range" min="0" max="100" value={pcPercent}
            onInput={(e) => handlePcSliderInput(Number((e.target as HTMLInputElement).value))}
            onChange={(e) => handlePcSliderCommit(Number((e.target as HTMLInputElement).value))}
            style={{ flex: 1, accentColor: '#38bdf8', cursor: 'pointer', height: 6 }} />
          <span style={{ minWidth: 36, textAlign: 'right', color: '#38bdf8', fontSize: '0.75rem', fontWeight: 700 }}>
            {pcVolume === undefined && draggingPcVol === null ? '--' : `${pcPercent}%`}
          </span>
        </div>
      </div>
    </div>
  );
}
