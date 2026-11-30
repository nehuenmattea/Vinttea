import { useEffect, useRef } from 'preact/hooks';
import type { PlayerState, CommandAction } from '@vinttea/shared';

/**
 * Creates a valid 5-second 8kHz 8-bit mono silent PCM WAV Blob URL.
 * Having real duration (5.0s) and continuous loop prevents mobile OS (Android/iOS)
 * from dropping audio focus and suspending media controls when the screen locks.
 */
function createSilentAudioUrl(): string {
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
  view.setUint32(16, 16, true); // Subchunk1Size (16 for PCM)
  view.setUint16(20, 1, true); // AudioFormat 1 = PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * (bitsPerSample / 8), true); // ByteRate
  view.setUint16(32, numChannels * (bitsPerSample / 8), true); // BlockAlign
  view.setUint16(34, bitsPerSample, true);
  // data subchunk
  view.setUint32(36, 0x64617461, false); // 'data'
  view.setUint32(40, dataSize, true);

  // 8-bit PCM center / silence value is 128 (0x80)
  const pcmBytes = new Uint8Array(buffer, 44, dataSize);
  pcmBytes.fill(128);

  const blob = new Blob([buffer], { type: 'audio/wav' });
  return URL.createObjectURL(blob);
}

/**
 * Connects the remote page with the native phone notification / lock screen media controls
 * using navigator.mediaSession.
 *
 * Features:
 * - Alternates play/pause buttons accurately.
 * - Interactive timeline seekbar (seekto, seekbackward, seekforward).
 * - Next & previous track controls.
 * - Keeps background session alive when device screen is locked.
 */
export function useMediaSession(
  state: PlayerState,
  sendCommand: (action: CommandAction, value?: number) => void
) {
  const silentAudioRef = useRef<HTMLAudioElement | null>(null);
  const audioBlobUrlRef = useRef<string | null>(null);

  // Initialize background audio loop to keep Media Session active through lockscreen
  useEffect(() => {
    if (typeof window === 'undefined' || !('mediaSession' in navigator)) return;

    const audioUrl = createSilentAudioUrl();
    audioBlobUrlRef.current = audioUrl;

    const audio = new Audio(audioUrl);
    audio.loop = true;
    audio.volume = 0.001; // nearly silent so it doesn't interfere
    silentAudioRef.current = audio;

    const unlockAudio = () => {
      if (silentAudioRef.current && silentAudioRef.current.paused) {
        silentAudioRef.current.play().catch(() => {});
      }
    };

    window.addEventListener('click', unlockAudio);
    window.addEventListener('touchstart', unlockAudio);

    return () => {
      window.removeEventListener('click', unlockAudio);
      window.removeEventListener('touchstart', unlockAudio);
      if (silentAudioRef.current) {
        silentAudioRef.current.pause();
        silentAudioRef.current = null;
      }
      if (audioBlobUrlRef.current) {
        URL.revokeObjectURL(audioBlobUrlRef.current);
        audioBlobUrlRef.current = null;
      }
    };
  }, []);

  // Update Media Session metadata, playback state, and action handlers
  useEffect(() => {
    if (typeof window === 'undefined' || !('mediaSession' in navigator)) return;

    try {
      const titleText = state.episode || state.title || 'Vinttea Remote';
      const artistText = state.series || (state.service ? state.service.toUpperCase() : 'Vinttea');
      const albumText = state.season || 'Streaming';

      const artworkList: MediaImage[] = [];
      if (state.thumbnail) {
        artworkList.push(
          { src: state.thumbnail, sizes: '96x96', type: 'image/jpeg' },
          { src: state.thumbnail, sizes: '128x128', type: 'image/jpeg' },
          { src: state.thumbnail, sizes: '256x256', type: 'image/jpeg' },
          { src: state.thumbnail, sizes: '512x512', type: 'image/jpeg' }
        );
      } else {
        artworkList.push({ src: '/icon.svg', sizes: '512x512', type: 'image/svg+xml' });
      }

      navigator.mediaSession.metadata = new MediaMetadata({
        title: titleText,
        artist: artistText,
        album: albumText,
        artwork: artworkList,
      });

      // Synchronize play/pause state with both mediaSession and audio element
      if (state.playing) {
        navigator.mediaSession.playbackState = 'playing';
        if (silentAudioRef.current && silentAudioRef.current.paused) {
          silentAudioRef.current.play().catch(() => {});
        }
      } else {
        navigator.mediaSession.playbackState = 'paused';
        if (silentAudioRef.current && !silentAudioRef.current.paused) {
          silentAudioRef.current.pause();
        }
      }

      // Update native timeline position state for scrubber on lockscreen
      if ('setPositionState' in navigator.mediaSession && state.duration > 0) {
        const clampedPosition = Math.min(Math.max(0, state.position || 0), state.duration);
        navigator.mediaSession.setPositionState({
          duration: state.duration,
          playbackRate: state.playbackRate || 1,
          position: clampedPosition,
        });
      }

      // 1. Play action
      navigator.mediaSession.setActionHandler('play', () => {
        sendCommand('play');
        if (silentAudioRef.current) {
          silentAudioRef.current.play().catch(() => {});
        }
        navigator.mediaSession.playbackState = 'playing';
      });

      // 2. Pause action
      navigator.mediaSession.setActionHandler('pause', () => {
        sendCommand('pause');
        if (silentAudioRef.current) {
          silentAudioRef.current.pause();
        }
        navigator.mediaSession.playbackState = 'paused';
      });

      // 3. Next Track / Episode
      navigator.mediaSession.setActionHandler('nexttrack', () => {
        sendCommand('nextEpisode');
      });

      // 4. Previous Track / Episode
      navigator.mediaSession.setActionHandler('previoustrack', () => {
        sendCommand('prevEpisode');
      });

      // 5. Timeline scrubber (seekto)
      navigator.mediaSession.setActionHandler('seekto', (details) => {
        if (details.seekTime !== undefined && details.seekTime !== null) {
          sendCommand('seekTo', Math.round(details.seekTime));
        }
      });

      // 6. Fast seek backwards (10s)
      navigator.mediaSession.setActionHandler('seekbackward', (details) => {
        const offset = details.seekOffset || 10;
        sendCommand('seek', -offset);
      });

      // 7. Fast seek forwards (10s)
      navigator.mediaSession.setActionHandler('seekforward', (details) => {
        const offset = details.seekOffset || 10;
        sendCommand('seek', offset);
      });

    } catch (err) {
      console.warn('[Vinttea] MediaSession error:', err);
    }
  }, [
    state.playing,
    state.title,
    state.episode,
    state.series,
    state.season,
    state.thumbnail,
    state.position,
    state.duration,
    state.playbackRate,
    sendCommand,
  ]);
}
