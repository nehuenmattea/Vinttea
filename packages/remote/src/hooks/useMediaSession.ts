import { useEffect, useRef } from 'preact/hooks';
import type { PlayerState, CommandAction } from '@vinttea/shared';

/**
 * Generates a 5-second 8kHz 8-bit mono WAV with an ultra-low-amplitude 20Hz signal
 * Low-level 20Hz audio keeps a media session alive while playback is paused and the
 * remote page is backgrounded by the phone OS.
 */
function createKeepAliveAudioUrl(): string {
  const sampleRate = 8000;
  const numChannels = 1;
  const bitsPerSample = 8;
  const durationSec = 5;
  const dataSize = sampleRate * durationSec;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  // RIFF header
  view.setUint32(0, 0x52494646, false); // 'RIFF'
  view.setUint32(4, 36 + dataSize, true);
  view.setUint32(8, 0x57415645, false); // 'WAVE'
  // fmt subchunk
  view.setUint32(12, 0x666d7420, false); // 'fmt '
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * (bitsPerSample / 8), true);
  view.setUint16(32, numChannels * (bitsPerSample / 8), true);
  view.setUint16(34, bitsPerSample, true);
  // data subchunk
  view.setUint32(36, 0x64617461, false); // 'data'
  view.setUint32(40, dataSize, true);

  const pcmBytes = new Uint8Array(buffer, 44, dataSize);
  for (let i = 0; i < dataSize; i++) {
    // 20Hz sub-audible oscillation (+/- 12 around 128) so Chromium's audibility
    // detector (~-50 dBFS threshold) keeps the lockscreen notification active.
    pcmBytes[i] = 128 + Math.round(Math.sin((2 * Math.PI * 20 * i) / sampleRate) * 12);
  }

  const blob = new Blob([buffer], { type: 'audio/wav' });
  return URL.createObjectURL(blob);
}

/**
 * Generates a real 192x192 PNG data URL fallback for MediaMetadata.artwork.
 * Android MediaSession rejects SVG artwork, so a PNG guarantees notification art renders.
 */
function createFallbackArtworkPng(): string {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 192;
    canvas.height = 192;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '/icon.svg';

    const bgGrad = ctx.createLinearGradient(0, 0, 192, 192);
    bgGrad.addColorStop(0, '#181c2b');
    bgGrad.addColorStop(1, '#0a0c13');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 192, 192);

    const vGrad = ctx.createLinearGradient(44, 48, 148, 148);
    vGrad.addColorStop(0, '#ff3366');
    vGrad.addColorStop(1, '#a855f7');
    ctx.fillStyle = vGrad;
    ctx.beginPath();
    ctx.moveTo(44, 52);
    ctx.lineTo(96, 152);
    ctx.lineTo(148, 52);
    ctx.lineTo(122, 52);
    ctx.lineTo(96, 108);
    ctx.lineTo(70, 52);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(90, 74);
    ctx.lineTo(90, 96);
    ctx.lineTo(108, 85);
    ctx.closePath();
    ctx.fill();

    return canvas.toDataURL('image/png');
  } catch {
    return '/icon.svg';
  }
}

/**
 * Connects the remote page with the native phone notification / lock screen media controls
 * using navigator.mediaSession without tearing down handlers or metadata on every tick.
 */
export function useMediaSession(
  state: PlayerState,
  sendCommand: (action: CommandAction, value?: number) => void,
  enabled = true
) {
  const silentAudioRef = useRef<HTMLAudioElement | null>(null);
  const audioBlobUrlRef = useRef<string | null>(null);
  const fallbackArtRef = useRef<string | null>(null);
  const unlockedRef = useRef(false);

  const sendCommandRef = useRef(sendCommand);
  sendCommandRef.current = sendCommand;

  const stateRef = useRef(state);
  stateRef.current = state;

  // 1. Initialize keep-alive audio & register MediaSession action handlers ONCE
  useEffect(() => {
    if (typeof window === 'undefined' || !('mediaSession' in navigator) || !enabled) return;

    const audioUrl = createKeepAliveAudioUrl();
    audioBlobUrlRef.current = audioUrl;

    const audio = document.createElement('audio');
    audio.src = audioUrl;
    audio.loop = true;
    audio.preload = 'auto';
    // Keep a clear audio focus on Android while remaining very quiet.
    audio.volume = 0.16;
    audio.setAttribute('playsinline', '');
    audio.style.display = 'none';
    document.body.appendChild(audio);
    silentAudioRef.current = audio;

    const recoverKeepAliveAudio = () => {
      if (!unlockedRef.current || !silentAudioRef.current?.paused) return;
      silentAudioRef.current.play().catch(() => {});
    };
    audio.addEventListener('pause', recoverKeepAliveAudio);

    const unlockAndSyncAudio = () => {
      const el = silentAudioRef.current;
      if (!el) return;

      if (unlockedRef.current) {
        if (stateRef.current.playing && el.paused) {
          el.play().catch(() => {});
        }
        return;
      }

      el.play()
        .then(() => {
          unlockedRef.current = true;
        })
        .catch(() => {});
    };

    const handleVisibilityResume = () => {
      if (document.visibilityState === 'visible' && unlockedRef.current) {
        const el = silentAudioRef.current;
        if (el && el.paused) {
          el.play().catch(() => {});
        }
      }
    };

    window.addEventListener('pointerdown', unlockAndSyncAudio, { passive: true });
    window.addEventListener('touchstart', unlockAndSyncAudio, { passive: true });
    window.addEventListener('click', unlockAndSyncAudio, { passive: true });
    window.addEventListener('keydown', unlockAndSyncAudio, { passive: true });
    document.addEventListener('visibilitychange', handleVisibilityResume);

    const safeSetHandler = (
      action: MediaSessionAction,
      handler: MediaSessionActionHandler | null
    ) => {
      try {
        navigator.mediaSession.setActionHandler(action, handler);
      } catch {
        // Unsupported action on this browser
      }
    };

    safeSetHandler('play', () => {
      sendCommandRef.current('play');
      silentAudioRef.current?.play().catch(() => {});
      try {
        navigator.mediaSession.playbackState = 'playing';
      } catch {}
    });

    safeSetHandler('pause', () => {
      sendCommandRef.current('pause');
      try {
        navigator.mediaSession.playbackState = 'paused';
      } catch {}
    });

    safeSetHandler('stop', () => {
      sendCommandRef.current('pause');
      try {
        navigator.mediaSession.playbackState = 'paused';
      } catch {}
    });

    safeSetHandler('nexttrack', () => {
      sendCommandRef.current('nextEpisode');
    });

    safeSetHandler('previoustrack', () => {
      sendCommandRef.current('prevEpisode');
    });

    safeSetHandler('seekto', (details) => {
      if (details.seekTime !== undefined && details.seekTime !== null) {
        const target = Math.max(0, Math.round(details.seekTime));
        sendCommandRef.current('seekTo', target);
      }
    });

    safeSetHandler('seekbackward', (details) => {
      const offset = details.seekOffset || 10;
      sendCommandRef.current('seek', -offset);
    });

    safeSetHandler('seekforward', (details) => {
      const offset = details.seekOffset || 10;
      sendCommandRef.current('seek', offset);
    });

    return () => {
      window.removeEventListener('pointerdown', unlockAndSyncAudio);
      window.removeEventListener('touchstart', unlockAndSyncAudio);
      window.removeEventListener('click', unlockAndSyncAudio);
      window.removeEventListener('keydown', unlockAndSyncAudio);
      document.removeEventListener('visibilitychange', handleVisibilityResume);
      audio.removeEventListener('pause', recoverKeepAliveAudio);

      const actions: MediaSessionAction[] = [
        'play',
        'pause',
        'stop',
        'nexttrack',
        'previoustrack',
        'seekto',
        'seekbackward',
        'seekforward',
      ];
      actions.forEach((a) => safeSetHandler(a, null));

      if (silentAudioRef.current) {
        silentAudioRef.current.pause();
        silentAudioRef.current.remove();
        silentAudioRef.current = null;
      }
      if (audioBlobUrlRef.current) {
        URL.revokeObjectURL(audioBlobUrlRef.current);
        audioBlobUrlRef.current = null;
      }
    };
  }, [enabled]);

  // 2. Update MediaMetadata ONLY when track/video info changes
  useEffect(() => {
    if (typeof window === 'undefined' || !('mediaSession' in navigator)) return;

    if (!enabled) {
      try {
        navigator.mediaSession.metadata = null;
        navigator.mediaSession.playbackState = 'none';
      } catch {}
      return;
    }

    try {
      const titleText = state.episode || state.title || 'Vinttea Remote';
      const artistText = state.series || (state.service ? state.service.toUpperCase() : 'Vinttea');
      const albumText = state.season || 'Vinttea Streaming';

      if (!fallbackArtRef.current) {
        fallbackArtRef.current = createFallbackArtworkPng();
      }

      const artworkList: MediaImage[] = state.thumbnail
        ? [
            { src: state.thumbnail, sizes: '96x96', type: 'image/jpeg' },
            { src: state.thumbnail, sizes: '128x128', type: 'image/jpeg' },
            { src: state.thumbnail, sizes: '256x256', type: 'image/jpeg' },
            { src: state.thumbnail, sizes: '512x512', type: 'image/jpeg' },
          ]
        : [{ src: fallbackArtRef.current, sizes: '192x192', type: 'image/png' }];

      navigator.mediaSession.metadata = new MediaMetadata({
        title: titleText,
        artist: artistText,
        album: albumText,
        artwork: artworkList,
      });
    } catch (err) {
      console.warn('[Vinttea] MediaMetadata error:', err);
    }
  }, [enabled, state.title, state.episode, state.series, state.season, state.thumbnail, state.service]);

  // 3. Keep the audio session alive while paused so the phone retains lock-screen controls.
  useEffect(() => {
    if (typeof window === 'undefined' || !('mediaSession' in navigator)) return;
    if (!enabled) return;

    try {
      if (state.playing) {
        navigator.mediaSession.playbackState = 'playing';
        if (silentAudioRef.current && silentAudioRef.current.paused) {
          silentAudioRef.current
            .play()
            .then(() => {
              unlockedRef.current = true;
            })
            .catch(() => {});
        }
      } else {
        navigator.mediaSession.playbackState = 'paused';
        if (unlockedRef.current && silentAudioRef.current?.paused) {
          silentAudioRef.current.play().catch(() => {});
        }
      }
    } catch {}
  }, [enabled, state.playing]);

  // 4. Update timeline scrubber position independently
  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      !('mediaSession' in navigator) ||
      !enabled ||
      !('setPositionState' in navigator.mediaSession)
    ) {
      return;
    }

    const duration = Number(state.duration);
    if (!Number.isFinite(duration) || duration <= 0) return;

    const rawPos = Number(state.position || 0);
    const clampedPosition = Number.isFinite(rawPos)
      ? Math.min(Math.max(0, rawPos), duration)
      : 0;
    const rate =
      state.playbackRate && Number.isFinite(state.playbackRate) && state.playbackRate > 0
        ? state.playbackRate
        : 1;

    try {
      navigator.mediaSession.setPositionState({
        duration,
        playbackRate: rate,
        position: clampedPosition,
      });
    } catch {}
  }, [enabled, state.position, state.duration, state.playbackRate]);
}
