import { useEffect, useRef } from 'preact/hooks';
import type { PlayerState, CommandAction } from '@vinttea/shared';

// Minimal 1-sample silent WAV data URI as last-resort fallback if Blob URLs are blocked
const FALLBACK_DATA_WAV =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

/**
 * Generates a 5-second 8kHz 8-bit mono WAV with a sub-audible 20Hz signal.
 * Amplitude (+/- 16 around 128) with volume 0.18 stays comfortably above Chromium's
 * ~-50 dBFS audibility threshold so mobile OSes keep the media session alive
 * in the background and on the lockscreen.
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
    pcmBytes[i] = 128 + Math.round(Math.sin((2 * Math.PI * 20 * i) / sampleRate) * 16);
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

function isSessionActive(state: PlayerState): boolean {
  return Boolean(
    state.playing ||
      (Number.isFinite(state.duration) && state.duration > 0) ||
      (state.title && state.title !== 'Esperando video...')
  );
}

/**
 * Connects the remote page with the native phone notification / lock screen media controls
 * using navigator.mediaSession with a multi-tier keep-alive fallback strategy:
 * 1) Primary: <audio> playing a 20Hz sub-audible PCM WAV Blob URL.
 * 2) Fallback A: Web Audio API AudioContext 20Hz oscillator (also piped to <audio> via MediaStream if supported).
 * 3) Fallback B: Inline base64 WAV data URI on <audio> if Blob URLs are blocked.
 */
export type MediaSecondaryActionMode = 'both' | 'episodes' | 'seek';

export function useMediaSession(
  state: PlayerState,
  sendCommand: (action: CommandAction, value?: number) => void,
  enabled = true,
  secondaryActionMode: MediaSecondaryActionMode = 'both'
) {
  const silentAudioRef = useRef<HTMLAudioElement | null>(null);
  const audioBlobUrlRef = useRef<string | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const oscRef = useRef<OscillatorNode | null>(null);
  const fallbackArtRef = useRef<string | null>(null);
  const unlockedRef = useRef(false);

  const sendCommandRef = useRef(sendCommand);
  sendCommandRef.current = sendCommand;

  const stateRef = useRef(state);
  stateRef.current = state;

  const syncPlaybackState = () => {
    try {
      navigator.mediaSession.playbackState = stateRef.current.playing ? 'playing' : 'paused';
    } catch {}
  };

  const startWebAudioFallback = async (): Promise<boolean> => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return false;

      if (!audioCtxRef.current) {
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = 20;
        gain.gain.value = 0.015;
        osc.connect(gain);
        gain.connect(ctx.destination);

        // Also pipe into <audio> via MediaStream if supported so the browser registers an active media element
        if (typeof ctx.createMediaStreamDestination === 'function' && silentAudioRef.current) {
          try {
            const streamDest = ctx.createMediaStreamDestination();
            gain.connect(streamDest);
            if (silentAudioRef.current.paused) {
              silentAudioRef.current.srcObject = streamDest.stream;
              silentAudioRef.current.play().catch(() => {});
            }
          } catch {}
        }

        osc.start();
        audioCtxRef.current = ctx;
        oscRef.current = osc;
      }

      if (audioCtxRef.current.state === 'suspended') {
        await audioCtxRef.current.resume();
      }
      return audioCtxRef.current.state === 'running';
    } catch {
      return false;
    }
  };

  const ensureKeepAlivePlaying = async (): Promise<boolean> => {
    const el = silentAudioRef.current;

    // Tier 1: Primary <audio> element with WAV Blob URL
    if (el) {
      if (!el.paused) {
        syncPlaybackState();
        return true;
      }
      try {
        await el.play();
        unlockedRef.current = true;
        syncPlaybackState();
        return true;
      } catch {
        // Tier 1 failed; try Tier 3 inline data URI on <audio> if Blob URL failed to load
        if (el.error || !el.src) {
          try {
            el.srcObject = null;
            el.src = FALLBACK_DATA_WAV;
            await el.play();
            unlockedRef.current = true;
            syncPlaybackState();
            return true;
          } catch {}
        }
      }
    }

    // Tier 2: Web Audio API fallback
    const webAudioOk = await startWebAudioFallback();
    if (webAudioOk) {
      unlockedRef.current = true;
      syncPlaybackState();
      return true;
    }

    return false;
  };

  // 1. Initialize keep-alive audio & register MediaSession action handlers ONCE
  useEffect(() => {
    if (typeof window === 'undefined' || !('mediaSession' in navigator) || !enabled) return;

    let audioUrl: string | null = null;
    try {
      audioUrl = createKeepAliveAudioUrl();
      audioBlobUrlRef.current = audioUrl;
    } catch {
      audioBlobUrlRef.current = null;
    }

    const audio = document.createElement('audio');
    audio.src = audioUrl || FALLBACK_DATA_WAV;
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = 0.18;
    audio.setAttribute('playsinline', '');
    audio.setAttribute('webkit-playsinline', '');
    audio.style.display = 'none';
    document.body.appendChild(audio);
    silentAudioRef.current = audio;

    const unlockAndSyncAudio = () => {
      if (!isSessionActive(stateRef.current) && unlockedRef.current) return;
      ensureKeepAlivePlaying();
    };

    const handleVisibilityChange = () => {
      if (!unlockedRef.current || !isSessionActive(stateRef.current)) return;
      // Keep session alive both when backgrounding ('hidden') and returning ('visible')
      ensureKeepAlivePlaying();
    };

    window.addEventListener('pointerdown', unlockAndSyncAudio, { passive: true });
    window.addEventListener('touchstart', unlockAndSyncAudio, { passive: true });
    window.addEventListener('click', unlockAndSyncAudio, { passive: true });
    window.addEventListener('keydown', unlockAndSyncAudio, { passive: true });
    document.addEventListener('visibilitychange', handleVisibilityChange);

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
      ensureKeepAlivePlaying();
      try {
        navigator.mediaSession.playbackState = 'playing';
      } catch {}
    });

    safeSetHandler('pause', () => {
      sendCommandRef.current('pause');
      // Keep the silent audio running so mobile OSes do not drop the notification
      // or suspend the tab while paused in the background.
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

    const updatePositionOptimistic = (targetSeconds: number) => {
      const duration = Number(stateRef.current.duration);
      if (!Number.isFinite(duration) || duration <= 0) return;
      if (!('setPositionState' in navigator.mediaSession)) return;
      const clamped = Math.min(Math.max(0, targetSeconds), duration);
      const rate =
        stateRef.current.playbackRate &&
        Number.isFinite(stateRef.current.playbackRate) &&
        stateRef.current.playbackRate > 0
          ? stateRef.current.playbackRate
          : 1;
      stateRef.current = { ...stateRef.current, position: clamped };
      try {
        navigator.mediaSession.setPositionState({
          duration,
          playbackRate: rate,
          position: clamped,
        });
      } catch {}
    };

    safeSetHandler('seekto', (details) => {
      if (details.seekTime !== undefined && details.seekTime !== null) {
        const target = Math.max(0, Math.round(details.seekTime));
        sendCommandRef.current('seekTo', target);
        updatePositionOptimistic(target);
      }
    });

    return () => {
      window.removeEventListener('pointerdown', unlockAndSyncAudio);
      window.removeEventListener('touchstart', unlockAndSyncAudio);
      window.removeEventListener('click', unlockAndSyncAudio);
      window.removeEventListener('keydown', unlockAndSyncAudio);
      document.removeEventListener('visibilitychange', handleVisibilityChange);

      const actions: MediaSessionAction[] = [
        'play',
        'pause',
        'stop',
        'seekto',
      ];
      actions.forEach((a) => safeSetHandler(a, null));

      if (silentAudioRef.current) {
        silentAudioRef.current.pause();
        silentAudioRef.current.srcObject = null;
        silentAudioRef.current.remove();
        silentAudioRef.current = null;
      }
      if (audioBlobUrlRef.current) {
        URL.revokeObjectURL(audioBlobUrlRef.current);
        audioBlobUrlRef.current = null;
      }
      if (oscRef.current) {
        try {
          oscRef.current.stop();
          oscRef.current.disconnect();
        } catch {}
        oscRef.current = null;
      }
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, [enabled]);

  // 1b. Register secondary notification buttons (episodes, 10s seek, or both)
  useEffect(() => {
    if (typeof window === 'undefined' || !('mediaSession' in navigator) || !enabled) return;

    const safeSetHandler = (
      action: MediaSessionAction,
      handler: MediaSessionActionHandler | null
    ) => {
      try {
        navigator.mediaSession.setActionHandler(action, handler);
      } catch {}
    };

    const updatePositionOptimistic = (targetSeconds: number) => {
      const duration = Number(stateRef.current.duration);
      if (!Number.isFinite(duration) || duration <= 0) return;
      if (!('setPositionState' in navigator.mediaSession)) return;
      const clamped = Math.min(Math.max(0, targetSeconds), duration);
      const rate =
        stateRef.current.playbackRate &&
        Number.isFinite(stateRef.current.playbackRate) &&
        stateRef.current.playbackRate > 0
          ? stateRef.current.playbackRate
          : 1;
      stateRef.current = { ...stateRef.current, position: clamped };
      try {
        navigator.mediaSession.setPositionState({
          duration,
          playbackRate: rate,
          position: clamped,
        });
      } catch {}
    };

    const enableEpisodes = secondaryActionMode === 'episodes' || secondaryActionMode === 'both';
    const enableSeek = secondaryActionMode === 'seek' || secondaryActionMode === 'both';

    safeSetHandler(
      'nexttrack',
      enableEpisodes ? () => sendCommandRef.current('nextEpisode') : null
    );
    safeSetHandler(
      'previoustrack',
      enableEpisodes ? () => sendCommandRef.current('prevEpisode') : null
    );
    safeSetHandler(
      'seekbackward',
      enableSeek
        ? (details) => {
            const offset = details.seekOffset || 10;
            sendCommandRef.current('seek', -offset);
            updatePositionOptimistic((Number(stateRef.current.position) || 0) - offset);
          }
        : null
    );
    safeSetHandler(
      'seekforward',
      enableSeek
        ? (details) => {
            const offset = details.seekOffset || 10;
            sendCommandRef.current('seek', offset);
            updatePositionOptimistic((Number(stateRef.current.position) || 0) + offset);
          }
        : null
    );

    return () => {
      safeSetHandler('nexttrack', null);
      safeSetHandler('previoustrack', null);
      safeSetHandler('seekbackward', null);
      safeSetHandler('seekforward', null);
    };
  }, [enabled, secondaryActionMode]);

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

  // 3. Synchronize playbackState & keep-alive audio when playing or session activity changes
  useEffect(() => {
    if (typeof window === 'undefined' || !('mediaSession' in navigator)) return;
    if (!enabled) return;

    try {
      if (state.playing) {
        navigator.mediaSession.playbackState = 'playing';
        ensureKeepAlivePlaying();
      } else {
        navigator.mediaSession.playbackState = 'paused';
        // Keep the keep-alive audio running while a video session is active so the
        // notification and WebSocket stay alive when the phone screen locks or the
        // browser is backgrounded.
        if (unlockedRef.current && isSessionActive(state)) {
          ensureKeepAlivePlaying();
        }
      }
    } catch {}
  }, [enabled, state.playing, state.duration, state.title]);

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
