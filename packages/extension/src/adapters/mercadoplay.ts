import type { SiteAdapter, PlayerState } from './types';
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

  override getPlayerState(): PlayerState | null {
    const baseState = super.getPlayerState();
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
