import { defineContentScript } from 'wxt/sandbox';
import { getAdapterForUrl } from '../src/adapters/registry';
import {
  applyViewportFullscreen,
  exitNativeFullscreen,
  findBestPlayerIframe,
  isFullscreenActive,
  preparePlayerFocusForFullscreen,
  requestElementFullscreen,
} from '../src/adapters/utils';
import type { PlayerState, CommandAction } from '../src/adapters/types';

export default defineContentScript({
  matches: ['*://*/*'],
  allFrames: true,
  runAt: 'document_idle',
  main() {
    let lastReportedTime = 0;
    let armedFullscreenUntil = 0;
    let armedFrameRole: 'media' | 'top' = 'media';
    const attachedVideos = new WeakSet<HTMLVideoElement>();

    function getCurrentAdapter() {
      return getAdapterForUrl(window.location.href);
    }

    function sendStateUpdate() {
      // If this frame has no videos, avoid sending empty states
      const videos = document.querySelectorAll('video');
      if (videos.length === 0) return;

      // In iframes, filter out tiny tracking or banner ad videos
      if (window.top !== window.self) {
        const isRealVideo = Array.from(videos).some(
          (v) => (v.offsetWidth > 150 && v.offsetHeight > 100) || v.readyState > 0
        );
        if (!isRealVideo) return;
      }

      const adapter = getCurrentAdapter();
      const state = adapter.getState();
      if (!state) return;

      chrome.runtime
        .sendMessage({
          type: 'vinttea_state_update',
          state,
        })
        .catch(() => {
          // Background script might be temporarily inactive
        });
    }

    function attachListenersToVideo(video: HTMLVideoElement) {
      if (attachedVideos.has(video)) return;
      attachedVideos.add(video);

      const notifyChange = () => {
        sendStateUpdate();
      };

      video.addEventListener('play', notifyChange);
      video.addEventListener('pause', notifyChange);
      video.addEventListener('volumechange', notifyChange);
      video.addEventListener('ended', notifyChange);
      video.addEventListener('loadedmetadata', notifyChange);
      video.addEventListener('durationchange', notifyChange);
      video.addEventListener('canplay', notifyChange);

      video.addEventListener('timeupdate', () => {
        const now = Date.now();
        // Throttle time updates to once per 800ms
        if (now - lastReportedTime > 800) {
          lastReportedTime = now;
          sendStateUpdate();
        }
      });

      // Send immediate report when video is discovered
      notifyChange();
    }

    function scanForVideos() {
      const videos = document.querySelectorAll('video');
      videos.forEach((v) => attachListenersToVideo(v));
    }

    // Scan initial videos
    scanForVideos();

    // Observe DOM mutations to hook newly added videos (SPA navigation)
    const observer = new MutationObserver(() => {
      scanForVideos();
    });

    observer.observe(document.body || document.documentElement, {
      childList: true,
      subtree: true,
    });

    // Listen to SPA navigation events (YouTube, Netflix, Crunchyroll)
    const onNavigate = () => {
      scanForVideos();
      sendStateUpdate();
      setTimeout(() => {
        scanForVideos();
        sendStateUpdate();
      }, 400);
      setTimeout(() => {
        scanForVideos();
        sendStateUpdate();
      }, 1000);
    };

    window.addEventListener('popstate', onNavigate);
    window.addEventListener('hashchange', onNavigate);
    window.addEventListener('yt-navigate-finish', onNavigate);
    window.addEventListener('yt-page-data-updated', onNavigate);
    document.addEventListener('yt-navigate-finish', onNavigate);

    document.addEventListener('fullscreenchange', () => setTimeout(sendStateUpdate, 0));
    document.addEventListener('webkitfullscreenchange', () => setTimeout(sendStateUpdate, 0));

    // Handle trusted OS keydown for native fullscreen user-gesture activation, plus Escape fallback
    window.addEventListener(
      'keydown',
      (e) => {
        if (e.key === 'F8' && Date.now() < armedFullscreenUntil) {
          armedFullscreenUntil = 0;
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();

          if (armedFrameRole === 'top' && document.querySelectorAll('video').length === 0) {
            const iframe = findBestPlayerIframe();
            if (iframe) {
              void requestElementFullscreen(iframe);
            }
          } else {
            const adapter = getCurrentAdapter();
            adapter.toggleFullscreen?.(1);
          }

          setTimeout(sendStateUpdate, 120);
          setTimeout(sendStateUpdate, 400);
          return;
        }

        if (e.key === 'Escape' && isFullscreenActive()) {
          applyViewportFullscreen(false);
          chrome.runtime
            .sendMessage({ type: 'vinttea_window_fullscreen', fullscreen: false })
            .catch(() => {});
          setTimeout(sendStateUpdate, 80);
        }
      },
      true
    );

    // Listen for remote commands from background service worker
    chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
      if (message.type === 'vinttea_arm_fullscreen') {
        armedFrameRole = message.frameRole || 'media';
        armedFullscreenUntil = Date.now() + 2500;
        preparePlayerFocusForFullscreen(armedFrameRole);
        sendResponse({ ok: true });
        return false;
      }

      if (message.type === 'vinttea_exit_fullscreen') {
        armedFullscreenUntil = 0;
        const adapter = getCurrentAdapter();
        if (adapter.toggleFullscreen) {
          adapter.toggleFullscreen(0);
        } else {
          void exitNativeFullscreen();
        }
        setTimeout(() => {
          const state = adapter.getState();
          sendResponse({ ok: true, isFullscreen: isFullscreenActive(), state });
          sendStateUpdate();
        }, 120);
        return true;
      }

      if (message.type === 'vinttea_apply_fullscreen') {
        applyViewportFullscreen(Boolean(message.fullscreen), message.frameRole || 'media');
        setTimeout(() => {
          const adapter = getCurrentAdapter();
          const state = adapter.getState();
          sendResponse({ ok: true, state });
          sendStateUpdate();
        }, 100);
        return true;
      }

      if (message.type === 'vinttea_command') {
        const adapter = getCurrentAdapter();
        const action: CommandAction = message.action;
        const value: number | undefined = message.value;

        switch (action) {
          case 'play':
            adapter.play();
            break;
          case 'pause':
            adapter.pause();
            break;
          case 'togglePlay':
            if (adapter.togglePlay) {
              adapter.togglePlay();
            } else {
              const state = adapter.getState();
              if (state?.playing) adapter.pause();
              else adapter.play();
            }
            break;
          case 'seek':
            adapter.seek(value || 0);
            break;
          case 'seekTo':
            if (adapter.seekTo) {
              adapter.seekTo(value || 0);
            } else {
              adapter.seek(value || 0);
            }
            break;
          case 'setVolume':
            adapter.setVolume(value !== undefined ? value : 1);
            break;
          case 'toggleMute':
            if (adapter.toggleMute) {
              adapter.toggleMute();
            }
            break;
          case 'togglePcCursor': {
            const hidden = value !== undefined
              ? value === 1
              : !document.documentElement.classList.contains('vinttea-pointer-hidden');
            let style = document.getElementById('vinttea-pointer-style') as HTMLStyleElement | null;
            if (!style) {
              style = document.createElement('style');
              style.id = 'vinttea-pointer-style';
              style.textContent = `
                html.vinttea-pointer-hidden, html.vinttea-pointer-hidden * {
                  cursor: none !important;
                }
              `;
              (document.head || document.documentElement).appendChild(style);
            }
            document.documentElement.classList.toggle('vinttea-pointer-hidden', hidden);
            break;
          }
          case 'toggleFullscreen':
            if (adapter.toggleFullscreen) {
              adapter.toggleFullscreen(value);
            }
            break;
          case 'nextEpisode':
            adapter.nextEpisode();
            break;
          case 'prevEpisode':
            adapter.prevEpisode();
            break;
          case 'skipIntro':
            if (adapter.skipIntro) {
              adapter.skipIntro();
            }
            break;
          case 'requestState':
            break;
        }

        // Return updated state after short delay to let video DOM update
        setTimeout(() => {
          const state = adapter.getState();
          sendResponse({ state });
          sendStateUpdate();
        }, 60);

        return true; // Keep sendResponse channel open for async response
      }
    });
  },
});
