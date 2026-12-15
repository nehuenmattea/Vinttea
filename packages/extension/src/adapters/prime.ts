import type { SiteAdapter, PlayerState } from './types';
import {
  simulateKey,
  findInteractiveButton,
  clickElementSafely,
  toggleReliableFullscreen,
} from './utils';
import { GenericAdapter } from './generic';

export class PrimeVideoAdapter extends GenericAdapter implements SiteAdapter {
  id = 'prime';
  name = 'Prime Video';

  matches(url: string): boolean {
    return (
      url.includes('primevideo.com') ||
      url.includes('amazon.com/gp/video') ||
      url.includes('amazon.com/video') ||
      url.includes('amazon.es/gp/video') ||
      url.includes('amazon.co.uk/gp/video')
    );
  }

  override getState(): PlayerState | null {
    const baseState = super.getState();
    if (!baseState) return null;

    // Detect title from Prime Video DOM
    const titleEl = document.querySelector<HTMLElement>(
      '.atvwebplayersdk-title-text, [data-automation-id="title"], h1[class*="Title"], .dv-node-dp-title'
    );
    const subtitleEl = document.querySelector<HTMLElement>(
      '.atvwebplayersdk-subtitle-text, [data-automation-id="subtitle"], [class*="Subtitle"]'
    );

    const title = titleEl?.textContent?.trim() || baseState.title;
    const episode = subtitleEl?.textContent?.trim();

    // Skip intro button in Prime Video
    const skipBtn = findInteractiveButton([
      '.atvwebplayersdk-skipelement-button',
      '[data-automation-id="skip-intro-button"]',
      'button.skipElement',
      'button[aria-label*="skip" i]',
      'button[aria-label*="omitir" i]',
    ]);

    return {
      ...baseState,
      service: 'prime',
      title: title || 'Prime Video',
      episode: episode || baseState.episode,
      skipButton: {
        visible: Boolean(skipBtn),
        text: skipBtn?.textContent?.trim() || 'Omitir intro',
      },
    };
  }

  override toggleFullscreen(forceState?: number): void {
    const video = document.querySelector<HTMLVideoElement>('video');
    const container =
      document.querySelector<HTMLElement>(
        '.webPlayerUIContainer, #dv-web-player, .atvwebplayersdk-overlays-container'
      ) || video?.parentElement;

    toggleReliableFullscreen(
      video,
      container,
      [
        '.atvwebplayersdk-fullscreen-button',
        'button[class*="fullscreen" i]',
        'button[aria-label*="fullscreen" i]',
        'button[aria-label*="pantalla completa" i]',
        'button[title*="fullscreen" i]',
        'button[title*="pantalla completa" i]',
      ],
      forceState
    );
  }

  override skipIntro(): void {
    const skipBtn = findInteractiveButton([
      '.atvwebplayersdk-skipelement-button',
      '[data-automation-id="skip-intro-button"]',
      'button.skipElement',
      'button[aria-label*="skip" i]',
      'button[aria-label*="omitir" i]',
    ]);
    if (skipBtn) {
      clickElementSafely(skipBtn);
    }
  }

  override nextEpisode(): void {
    const nextBtn = findInteractiveButton([
      '[data-automation-id="next-button"]',
      'button.fastForwardButton',
      'button[aria-label*="siguiente" i]',
      'button[aria-label*="next" i]',
    ]);
    if (nextBtn) {
      clickElementSafely(nextBtn);
    } else {
      simulateKey('n', 'KeyN', 78);
    }
  }
}
