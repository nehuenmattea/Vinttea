export function formatTime(secs: number, referenceDuration?: number): string {
  if (!secs || isNaN(secs) || secs < 0) secs = 0;
  const totalSeconds = Math.floor(secs);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const hasHours = hours > 0 || (referenceDuration !== undefined && referenceDuration >= 3600);
  if (hasHours) {
    return `${hours}:${minutes < 10 ? '0' : ''}${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
  }
  return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
}

export interface ServiceConfig {
  name: string;
  badgeBg: string;
  badgeColor: string;
  accent: string;
}

export const SERVICE_CONFIGS: Record<string, ServiceConfig> = {
  netflix: {
    name: 'Netflix',
    badgeBg: 'rgba(229, 9, 20, 0.18)',
    badgeColor: '#e50914',
    accent: '#e50914',
  },
  crunchyroll: {
    name: 'Crunchyroll',
    badgeBg: 'rgba(255, 100, 10, 0.18)',
    badgeColor: '#ff640a',
    accent: '#ff640a',
  },
  youtube: {
    name: 'YouTube',
    badgeBg: 'rgba(255, 0, 0, 0.18)',
    badgeColor: '#ff2d2d',
    accent: '#ff0000',
  },
  youtubemusic: {
    name: 'YouTube Music',
    badgeBg: 'rgba(255, 0, 51, 0.22)',
    badgeColor: '#ff0033',
    accent: '#ff0033',
  },
  prime: {
    name: 'Prime Video',
    badgeBg: 'rgba(0, 168, 225, 0.18)',
    badgeColor: '#00a8e1',
    accent: '#00a8e1',
  },
  mercadoplay: {
    name: 'Mercado Play',
    badgeBg: 'rgba(255, 230, 0, 0.18)',
    badgeColor: '#ffe600',
    accent: '#ffe600',
  },
  generic: {
    name: '',
    badgeBg: 'transparent',
    badgeColor: '#818cf8',
    accent: '#6366f1',
  },
};

export interface AnimeTheme {
  name: string;
  badge: string;
  accent: string;
  icon: 'dragonball' | 'onepiece' | 'naruto' | 'kimetsu' | 'shingeki';
}

export function getAnimeTheme(title: string = '', series: string = ''): AnimeTheme | null {
  const combined = `${title} ${series}`.toLowerCase();

  if (/dragon\s*ball|dbz|goku|vegeta/i.test(combined)) {
    return {
      name: 'Dragon Ball',
      badge: '🐉 DRAGON BALL',
      accent: '#f59e0b',
      icon: 'dragonball',
    };
  }
  if (/one\s*piece|luffy|zoro|mugiwara/i.test(combined)) {
    return {
      name: 'One Piece',
      badge: '🏴‍☠️ MUGIWARA',
      accent: '#eab308',
      icon: 'onepiece',
    };
  }
  if (/naruto|boruto|shippuden/i.test(combined)) {
    return {
      name: 'Naruto',
      badge: '🍥 ALDEA DE LA HOJA',
      accent: '#f97316',
      icon: 'naruto',
    };
  }
  if (/kimetsu|demon\s*slayer|tanjiro/i.test(combined)) {
    return {
      name: 'Demon Slayer',
      badge: '⚔️ DEMON SLAYER',
      accent: '#0d9488',
      icon: 'kimetsu',
    };
  }
  if (/shingeki|attack\s*on\s*titan|eren/i.test(combined)) {
    return {
      name: 'Attack on Titan',
      badge: '🛡️ LEGIÓN',
      accent: '#10b981',
      icon: 'shingeki',
    };
  }

  return null;
}
