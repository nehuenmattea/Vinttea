// Modern, clean minimalist SVG icons for Vinttea Remote

export function IconPlay({ size = 28, color = 'currentColor' }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
      <path d="M8 5.14v14.72a1 1 0 0 0 1.5.86l11.04-7.36a1 1 0 0 0 0-1.72L9.5 4.28a1 1 0 0 0-1.5.86z" />
    </svg>
  );
}

export function IconPause({ size = 28, color = 'currentColor' }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
      <path d="M6 5h4v14H6V5zm8 0h4v14h-4V5z" />
    </svg>
  );
}

export function IconRewind10({ size = 26, color = 'currentColor' }: { size?: number; color?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
    >
      {/* Balanced counter-clockwise arc */}
      <path
        d="M 12 3.5 A 8.5 8.5 0 1 0 20.5 12 A 8.5 8.5 0 0 0 16 4.6"
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
        fill="none"
      />
      {/* Arrow tip at top */}
      <polygon points="12.5,0.8 12.5,6.2 7.5,3.5" fill={color} />
      {/* Centered vector digit 1 */}
      <path
        d="M 8.0 11.2 L 9.5 9.8 L 9.5 15.2 M 7.8 15.2 L 11.2 15.2"
        stroke={color}
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      {/* Centered vector digit 0 */}
      <rect
        x="12.2"
        y="9.8"
        width="4.2"
        height="5.4"
        rx="2.1"
        stroke={color}
        strokeWidth="1.7"
        fill="none"
      />
    </svg>
  );
}

export function IconForward10({ size = 26, color = 'currentColor' }: { size?: number; color?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
    >
      {/* Balanced clockwise arc */}
      <path
        d="M 12 3.5 A 8.5 8.5 0 1 1 3.5 12 A 8.5 8.5 0 0 1 8 4.6"
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
        fill="none"
      />
      {/* Arrow tip at top */}
      <polygon points="11.5,0.8 11.5,6.2 16.5,3.5" fill={color} />
      {/* Centered vector digit 1 */}
      <path
        d="M 8.0 11.2 L 9.5 9.8 L 9.5 15.2 M 7.8 15.2 L 11.2 15.2"
        stroke={color}
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      {/* Centered vector digit 0 */}
      <rect
        x="12.2"
        y="9.8"
        width="4.2"
        height="5.4"
        rx="2.1"
        stroke={color}
        strokeWidth="1.7"
        fill="none"
      />
    </svg>
  );
}

export function IconPower({ size = 20, color = 'currentColor' }: { size?: number; color?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 2v10" />
      <path d="M18.36 6.64a9 9 0 1 1-12.73 0" />
    </svg>
  );
}

export function IconSkipBack({ size = 22, color = 'currentColor' }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="19 20 9 12 19 4 19 20" fill={color} stroke="none" />
      <line x1="5" y1="19" x2="5" y2="5" />
    </svg>
  );
}

export function IconSkipForward({ size = 22, color = 'currentColor' }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="5 4 15 12 5 20 5 4" fill={color} stroke="none" />
      <line x1="19" y1="5" x2="19" y2="19" />
    </svg>
  );
}

export function IconVolume({ size = 20, color = 'currentColor' }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
      <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07" />
    </svg>
  );
}

export function IconVolumeMute({ size = 20, color = 'currentColor' }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
      <line x1="23" y1="9" x2="17" y2="15" />
      <line x1="17" y1="9" x2="23" y2="15" />
    </svg>
  );
}

export function IconFullscreen({ size = 20, color = 'currentColor' }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
    </svg>
  );
}

export function IconVisibility({ size = 18, color = 'currentColor', hidden = false }: { size?: number; color?: string; hidden?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2.5 12s3.4-6 9.5-6 9.5 6 9.5 6-3.4 6-9.5 6-9.5-6-9.5-6Z" />
      {!hidden && <circle cx="12" cy="12" r="2.5" />}
      {hidden && <path d="m4 4 16 16" />}
    </svg>
  );
}

export function IconFastForward({ size = 18, color = 'currentColor' }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="13 19 22 12 13 5 13 19" fill={color} stroke="none" />
      <polygon points="2 19 11 12 2 5 2 19" fill={color} stroke="none" />
    </svg>
  );
}

export function IconCursor({ size = 17, color = 'currentColor', hidden = false }: { size?: number; color?: string; hidden?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 3l14 9-6.2 1.6L10 19.5 5 3z" />
      {hidden && <path d="M3 21L21 3" stroke="#f87171" strokeWidth="2.2" />}
    </svg>
  );
}
