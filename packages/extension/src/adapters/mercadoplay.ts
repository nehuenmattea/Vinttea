import type { SiteAdapter, PlayerState } from './types';
import { toggleReliableFullscreen } from './utils';
import { GenericAdapter } from './generic';

export class MercadoPlayAdapter extends GenericAdapter implements SiteAdapter {
  id = 'mercadoplay';
  name = 'Mercado Play';

  matches(url: string): boolean {
    return (
      url.includes('play.mercadolibre.com') ||
      url.includes('mercadolibre.com/play') ||
      url.includes('mercadolibre.com.ar/play') ||
      url.includes('mercadolibre.com.mx/play') ||
      url.includes('mercadolibre.cl/play') ||
      url.includes('mercadolibre.com.co/play') ||
      url.includes('mercadoplay.com')
    );
  }

  override toggleFullscreen(forceState?: number): void {
    const video = document.querySelector<HTMLVideoElement>('video');
    const container =
      (video?.closest('[class*="player" i], [data-testid*="player" i]') as HTMLElement | null) ||
      video?.parentElement;

    toggleReliableFullscreen(
      video,
      container,
      [
        'button[data-testid*="fullscreen" i]',
        'button[class*="fullscreen" i]',
        'button[aria-label*="fullscreen" i]',
        'button[aria-label*="pantalla completa" i]',
        'button[title*="fullscreen" i]',
        'button[title*="pantalla completa" i]',
      ],
      forceState
    );
  }

  override getState(): PlayerState | null {
    const baseState = super.getState();
    if (!baseState) return null;

    // Detect title from Mercado Play DOM
    const titleEl = document.querySelector<HTMLElement>(
      'h1, [class*="title" i], [data-testid="player-title"], [class*="player__title"], [class*="movie-title"]'
    );
    const subtitleEl = document.querySelector<HTMLElement>(
      '[class*="subtitle" i], [class*="player__subtitle"], [class*="episode-info"]'
    );

    const title = titleEl?.textContent?.trim() || baseState.title;
    const episode = subtitleEl?.textContent?.trim();

    return {
      ...baseState,
      service: 'mercadoplay',
      title: title || 'Mercado Play',
      episode: episode || baseState.episode,
    };
  }
}
