import { useState, useRef, useEffect } from 'preact/hooks';
import { useVintteaSocket } from './hooks/useVintteaSocket';
import { useMediaSession, type MediaSecondaryActionMode } from './hooks/useMediaSession';
import { useBatteryAlerts } from './hooks/useBatteryAlerts';
import { SERVICE_CONFIGS, getAnimeTheme } from './types/theme';
import { Header } from './components/Header';
import { NowPlayingCard } from './components/NowPlayingCard';
import { EpisodePreviews } from './components/EpisodePreviews';
import { SkipButton } from './components/SkipButton';
import { PlaybackControls } from './components/PlaybackControls';
import { AudioControls } from './components/AudioControls';
import { ShutdownBanner, ShutdownModal } from './components/ShutdownModal';
import { AnimeExplosion } from './components/AnimeExplosion';
import { BatteryAlertBanner } from './components/BatteryAlertBanner';
import { BatterySettingsModal } from './components/BatterySettingsModal';
import { IconPower } from './icons';

export function App() {
  const { serverConnected, extensionConnected, state, sendCommand, syncBatterySettings } = useVintteaSocket();
  const [showShutdownModal, setShowShutdownModal] = useState(false);
  const [showBatterySettings, setShowBatterySettings] = useState(false);
  const [mediaControlsEnabled, setMediaControlsEnabled] = useState(() => {
    try {
      return window.localStorage.getItem('vinttea-media-controls-enabled') !== 'false';
    } catch {
      return true;
    }
  });
  const [mediaSecondaryMode, setMediaSecondaryMode] = useState<MediaSecondaryActionMode>(() => {
    try {
      const saved = window.localStorage.getItem('vinttea-media-secondary-mode');
      if (saved === 'episodes' || saved === 'seek' || saved === 'both') return saved;
    } catch {}
    return 'both';
  });
  const [showExplosion, setShowExplosion] = useState(false);
  const explosionTimerRef = useRef<number | null>(null);

  // Hook for lockscreen & phone notification media controls (play/pause, seek, next, prev)
  const { status: mediaSessionStatus } = useMediaSession(
    state,
    sendCommand,
    mediaControlsEnabled,
    mediaSecondaryMode
  );

  const updateMediaControlsEnabled = (enabled: boolean) => {
    setMediaControlsEnabled(enabled);
    try {
      window.localStorage.setItem('vinttea-media-controls-enabled', String(enabled));
    } catch {}
  };

  const updateMediaSecondaryMode = (mode: MediaSecondaryActionMode) => {
    setMediaSecondaryMode(mode);
    try {
      window.localStorage.setItem('vinttea-media-secondary-mode', mode);
    } catch {}
  };

  // Hook for PC & Phone battery alerts (deduplicated, configurable)
  const {
    settings: batterySettings,
    updateSettings: updateBatterySettings,
    activeToast: batteryToast,
    dismissToast: dismissBatteryToast,
    phoneBattery,
    requestNotificationPermission,
    testBatteryAlert,
  } = useBatteryAlerts(state.battery, syncBatterySettings);

  const currentService = SERVICE_CONFIGS[state.service || 'generic'] || SERVICE_CONFIGS.generic;
  const animeTheme = getAnimeTheme(state.title, state.series);
  const activeAccent = animeTheme ? animeTheme.accent : currentService.accent;

  const isSkipVisible = !!state.skipButton?.visible;
  const skipText = state.skipButton?.text || 'Omitir intro';

  const triggerAnimeExplosion = () => {
    setShowExplosion(true);
    if (navigator.vibrate) {
      navigator.vibrate([40, 60, 100]);
    }
    if (explosionTimerRef.current !== null) {
      window.clearTimeout(explosionTimerRef.current);
    }
    explosionTimerRef.current = window.setTimeout(() => setShowExplosion(false), 1600);
  };

  const handleSkipIntro = () => {
    sendCommand('skipIntro');
    if (animeTheme?.icon === 'dragonball') {
      triggerAnimeExplosion();
    }
  };

  useEffect(() => {
    return () => {
      if (explosionTimerRef.current !== null) {
        window.clearTimeout(explosionTimerRef.current);
      }
    };
  }, []);

  return (
    <div
      className="remote-panel"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
        paddingBottom: 48,
      }}
    >
      {/* Floating Battery Alert Toast */}
      <BatteryAlertBanner
        toast={batteryToast}
        onDismiss={dismissBatteryToast}
        onOpenSettings={() => setShowBatterySettings(true)}
      />

      {/* Top Navigation & Status Bar */}
      <Header
        currentService={currentService}
        animeTheme={animeTheme}
        activeAccent={activeAccent}
        serverConnected={serverConnected}
        extensionConnected={extensionConnected}
        battery={state.battery}
        pcCursorHidden={state.pcCursorHidden}
        onTogglePcCursor={() => sendCommand('togglePcCursor')}
        onOpenBatterySettings={() => setShowBatterySettings(true)}
        batteryAlertsEnabled={batterySettings.enabled}
      />

      {/* Anime Explosion Particle Effect (Easter Egg) */}
      {showExplosion && animeTheme?.icon === 'dragonball' && <AnimeExplosion />}

      {/* Floating Shutdown Alert Banner (if active) */}
      <ShutdownBanner
        secondsLeft={state.shutdownSecondsLeft}
        onCancel={() => sendCommand('cancelShutdown')}
      />

      {/* Main Now-Playing Media Card with Cover / Thumbnail & Scrubbable Timeline */}
      <NowPlayingCard
        state={state}
        activeAccent={activeAccent}
        animeTheme={animeTheme}
        onSeek={(targetSeconds) => sendCommand('seekTo', targetSeconds)}
        onTriggerExplosion={triggerAnimeExplosion}
      />

      {/* Episode Previews Strip (Capítulo Anterior & Siguiente con portadas) */}
      <EpisodePreviews
        prevPreview={state.prevPreview}
        nextPreview={state.nextPreview}
        activeAccent={activeAccent}
        onPrev={() => sendCommand('prevEpisode')}
        onNext={() => sendCommand('nextEpisode')}
      />

      {/* Dynamic Persistent Omitir Intro / Resumen Button */}
      <SkipButton
        isSkipVisible={isSkipVisible}
        skipText={skipText}
        activeAccent={activeAccent}
        isDragonBall={animeTheme?.icon === 'dragonball'}
        onSkip={handleSkipIntro}
      />

      {/* Primary Playback Controls (-10s, Play/Pause, +10s, Prev, Next) */}
      <PlaybackControls
        playing={state.playing}
        activeAccent={activeAccent}
        isDragonBall={animeTheme?.icon === 'dragonball'}
        onSeekRelative={(seconds) => sendCommand('seek', seconds)}
        onTogglePlay={() => sendCommand('togglePlay')}
        onPrev={() => sendCommand('prevEpisode')}
        onNext={() => sendCommand('nextEpisode')}
      />

      {/* Audio & True Edge-to-Edge Fullscreen + PC Master Volume */}
      <AudioControls
        volume={state.volume}
        muted={state.muted}
        pcVolume={state.pcVolume}
        pcMuted={state.pcMuted}
        fullscreen={state.fullscreen}
        activeAccent={activeAccent}
        onToggleMute={() => sendCommand('toggleMute')}
        onToggleFullscreen={() => sendCommand('toggleFullscreen')}
        onSetVolume={(vol) => sendCommand('setVolume', vol)}
        onSetPcVolume={(vol) => sendCommand('setPcVolume', vol)}
        onPcVolumeDelta={(delta) => sendCommand('pcVolumeDelta', delta)}
        onTogglePcMute={() => sendCommand('togglePcMute')}
      />

      {/* PC Power Off Trigger */}
      <div style={{ display: 'flex', justifyContent: 'center', marginTop: 6 }}>
        <button
          onClick={() => setShowShutdownModal(true)}
          style={{
            background: 'rgba(239, 68, 68, 0.08)',
            border: '1px solid rgba(239, 68, 68, 0.35)',
            color: '#f87171',
            borderRadius: 14,
            padding: '12px 20px',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 10,
            fontSize: '0.9rem',
            fontWeight: 700,
            cursor: 'pointer',
            transition: 'all 0.2s ease',
          }}
        >
          <IconPower size={18} color="#f87171" />
          <span>Apagar la PC desde aquí</span>
        </button>
      </div>

      {/* Confirmation Modal for PC Shutdown */}
      <ShutdownModal
        isOpen={showShutdownModal}
        onClose={() => setShowShutdownModal(false)}
        onConfirm={(seconds) => sendCommand('shutdownPC', seconds)}
      />

      {/* Modal for Battery Alert Configuration */}
      <BatterySettingsModal
        isOpen={showBatterySettings}
        onClose={() => setShowBatterySettings(false)}
        settings={batterySettings}
        mediaControlsEnabled={mediaControlsEnabled}
        onMediaControlsEnabledChange={updateMediaControlsEnabled}
        mediaSecondaryMode={mediaSecondaryMode}
        onMediaSecondaryModeChange={updateMediaSecondaryMode}
        mediaSessionStatus={mediaSessionStatus}
        onUpdateSettings={updateBatterySettings}
        pcBattery={state.battery}
        phoneBattery={phoneBattery}
        onRequestPermission={requestNotificationPermission}
        onTestAlert={testBatteryAlert}
      />
    </div>
  );
}
