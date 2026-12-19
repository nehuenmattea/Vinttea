/**
 * Helper to simulate realistic keyboard events that modern media players (Netflix, YouTube, Crunchyroll) recognize.
 */
export function simulateKey(
  key: string,
  code: string,
  keyCode: number,
  target?: Element
): void {
  const eventOptions: KeyboardEventInit = {
    key,
    code,
    keyCode,
    which: keyCode,
    bubbles: true,
    cancelable: true,
    composed: true,
  };

  const downEvent = new KeyboardEvent('keydown', eventOptions);
  const upEvent = new KeyboardEvent('keyup', eventOptions);

  const targets = target
    ? [target]
    : [
        document.activeElement || document.body,
        document.querySelector('video') || document.body,
        document.documentElement,
        window,
      ];

  for (const t of targets) {
    if (t && typeof (t as EventTarget).dispatchEvent === 'function') {
      try {
        (t as EventTarget).dispatchEvent(downEvent);
        (t as EventTarget).dispatchEvent(upEvent);
      } catch {
        // ignore
      }
    }
  }
}

/**
 * Wakes up the player control bar (simulating mouse activity over the video area).
 */
export function wakePlayerControls(container?: Element): void {
  const target =
    container ||
    document.querySelector('#vilos, #player0, .video-player, video, #movie_player') ||
    document.body;

  if (target) {
    const moveEvent = new MouseEvent('mousemove', {
      bubbles: true,
      cancelable: true,
      clientX: window.innerWidth / 2,
      clientY: window.innerHeight / 2,
    });
    target.dispatchEvent(moveEvent);
  }
}

/**
 * Safely clicks an element, even if the player controls are visually faded out.
 */
export function clickElementSafely(el: HTMLElement): void {
  wakePlayerControls(el);
  try {
    el.click();
  } catch {}
  try {
    el.dispatchEvent(
      new MouseEvent('click', {
        bubbles: true,
        cancelable: true,
        view: window,
      })
    );
  } catch {}
}

/**
 * Checks whether a skip intro/recap button is genuinely active on screen.
 */
export function isSkipButtonTrulyActive(btn: HTMLElement | null): boolean {
  if (!btn || !btn.isConnected) return false;

  if (btn.getAttribute('aria-hidden') === 'true') return false;
  if (btn.hasAttribute('disabled')) return false;

  const className = (btn.className || '').toLowerCase();
  if (
    className.includes('hidden') ||
    className.includes('fade-out') ||
    className.includes('is-hidden') ||
    className.includes('inactive')
  ) {
    return false;
  }

  const style = window.getComputedStyle(btn);
  if (style.display === 'none' || style.visibility === 'hidden') return false;
  if (style.pointerEvents === 'none') return false;
  const opacity = parseFloat(style.opacity || '1');
  if (opacity < 0.1) return false;

  const rect = btn.getBoundingClientRect();
  if (rect.width < 10 || rect.height < 10) return false;

  let parent = btn.parentElement;
  while (parent && parent !== document.body && parent !== document.documentElement) {
    const pStyle = window.getComputedStyle(parent);
    if (pStyle.display === 'none' || pStyle.visibility === 'hidden') return false;
    const pOpacity = parseFloat(pStyle.opacity || '1');
    if (pOpacity < 0.05) return false;
    parent = parent.parentElement;
  }

  return true;
}

/**
 * Searches for an interactive button matching selectors.
 */
export function findInteractiveButton(
  selectors: string[],
  includeFadedControls: boolean = false
): HTMLElement | null {
  for (const selector of selectors) {
    const elements = document.querySelectorAll<HTMLElement>(selector);
    for (const el of elements) {
      if (!el.isConnected) continue;

      if (includeFadedControls) {
        const style = window.getComputedStyle(el);
        if (style.display !== 'none' && style.visibility !== 'hidden') {
          return el;
        }
      } else {
        if (isElementVisible(el)) {
          return el;
        }
      }
    }
  }
  return null;
}

/**
 * Checks whether an element is fully visible (not faded, not hidden).
 */
export function isElementVisible(el: HTMLElement): boolean {
  if (!el || !el.isConnected) return false;
  const style = window.getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
    return false;
  }
  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

function ensureFsStyle(): void {
  if (document.getElementById('vinttea-fs-style')) return;
  const style = document.createElement('style');
  style.id = 'vinttea-fs-style';
  style.textContent = `
    html.vinttea-fs-body-lock,
    body.vinttea-fs-body-lock {
      overflow: hidden !important;
      margin: 0 !important;
      padding: 0 !important;
      width: 100vw !important;
      height: 100vh !important;
      background: #000 !important;
    }

    html.vinttea-fs-body-lock #masthead-container,
    html.vinttea-fs-body-lock ytd-miniplayer,
    html.vinttea-fs-body-lock [class*="sticky-header" i],
    html.vinttea-fs-body-lock header[class*="erc-header" i] {
      display: none !important;
    }

    .vinttea-fs-ancestor {
      transform: none !important;
      filter: none !important;
      perspective: none !important;
      contain: none !important;
      clip-path: none !important;
      will-change: auto !important;
      overflow: visible !important;
      z-index: auto !important;
      opacity: 1 !important;
      max-width: none !important;
      max-height: none !important;
    }

    video.vinttea-video-fullscreen,
    .vinttea-video-fullscreen,
    .vinttea-player-fullscreen,
    iframe.vinttea-player-fullscreen {
      position: fixed !important;
      top: 0 !important;
      left: 0 !important;
      right: 0 !important;
      bottom: 0 !important;
      width: 100vw !important;
      height: 100vh !important;
      max-width: 100vw !important;
      max-height: 100vh !important;
      min-width: 100vw !important;
      min-height: 100vh !important;
      object-fit: contain !important;
      background: #000 !important;
      z-index: 2147483647 !important;
      margin: 0 !important;
      padding: 0 !important;
      border: none !important;
      transform: none !important;
    }

    .vinttea-player-fullscreen .html5-video-container {
      width: 100% !important;
      height: 100% !important;
      position: relative !important;
    }

    .vinttea-player-fullscreen video {
      position: absolute !important;
      top: 0 !important;
      left: 0 !important;
      width: 100% !important;
      height: 100% !important;
      max-width: 100vw !important;
      max-height: 100vh !important;
      object-fit: contain !important;
    }

    .vinttea-player-fullscreen canvas,
    .vinttea-player-fullscreen [class*="captions" i],
    .vinttea-player-fullscreen [class*="subtitles" i],
    .vinttea-player-fullscreen [class*="renderer" i] {
      z-index: 2147483647 !important;
    }
  `;
  (document.head || document.documentElement).appendChild(style);
}

export function isFullscreenActive(): boolean {
  const displayModeFs =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(display-mode: fullscreen)').matches;

  const crossOriginIframeFullscreen =
    window !== window.top &&
    (displayModeFs ||
      (window.innerWidth >= window.screen.width - 20 &&
        window.innerHeight >= window.screen.height - 20));

  return Boolean(
    document.fullscreenElement ||
      (document as Document & { webkitFullscreenElement?: Element | null }).webkitFullscreenElement ||
      displayModeFs ||
      crossOriginIframeFullscreen ||
      document.querySelector(
        '.vinttea-video-fullscreen, .vinttea-player-fullscreen, #movie_player.ytp-fullscreen, #vilos .fullscreen, .watch-video--player-view.fullscreen'
      )
  );
}

function removeVirtualFullscreen(): void {
  document
    .querySelectorAll('.vinttea-video-fullscreen, .vinttea-player-fullscreen, .vinttea-fs-ancestor')
    .forEach((el) => {
      el.classList.remove(
        'vinttea-video-fullscreen',
        'vinttea-player-fullscreen',
        'vinttea-fs-ancestor'
      );
    });
  document.documentElement.classList.remove('vinttea-fs-body-lock');
  document.body?.classList.remove('vinttea-fs-body-lock');
}

function findBestVideo(): HTMLVideoElement | null {
  const videos = Array.from(document.querySelectorAll<HTMLVideoElement>('video'));
  if (videos.length === 0) return null;

  const playing = videos.find((v) => !v.paused && v.readyState > 1);
  if (playing) return playing;

  return videos.sort((a, b) => {
    const aRect = a.getBoundingClientRect();
    const bRect = b.getBoundingClientRect();
    return bRect.width * bRect.height - aRect.width * aRect.height;
  })[0];
}

export function findBestPlayerIframe(): HTMLIFrameElement | null {
  const iframes = Array.from(document.querySelectorAll<HTMLIFrameElement>('iframe'));
  if (iframes.length === 0) return null;

  const preferred = iframes.find((f) => {
    const meta = ((f.src || '') + ' ' + (f.id || '') + ' ' + (f.className || '')).toLowerCase();
    return (
      meta.includes('vilos') ||
      meta.includes('crunchyroll') ||
      meta.includes('player') ||
      meta.includes('video') ||
      meta.includes('embed')
    );
  });
  if (preferred) return preferred;

  return iframes
    .filter((f) => {
      const r = f.getBoundingClientRect();
      return r.width > 200 && r.height > 120;
    })
    .sort((a, b) => {
      const aR = a.getBoundingClientRect();
      const bR = b.getBoundingClientRect();
      return bR.width * bR.height - aR.width * aR.height;
    })[0] || null;
}

function findPlayerContainerForCurrentSite(video: HTMLVideoElement | null): HTMLElement | null {
  const siteContainers = [
    '#movie_player',
    'ytd-player',
    '.watch-video--player-view',
    '[data-uia="player"]',
    '#vilos',
    '#vilos-player',
    '.velocity-player-package',
    '#player0',
    '[data-testid="player-wrapper"]',
    '.webPlayerUIContainer',
    '.atvwebplayersdk-overlays-container',
    '#dv-web-player',
    '[class*="video-player" i]',
    '[class*="player-container" i]',
    '[class*="player-wrapper" i]',
  ];

  for (const sel of siteContainers) {
    const el = document.querySelector<HTMLElement>(sel);
    if (el && (!video || el.contains(video))) {
      return el;
    }
  }

  if (!video) return null;

  const vRect = video.getBoundingClientRect();
  let candidate: HTMLElement | null = video.parentElement;
  let best: HTMLElement = video.parentElement || video;

  for (let i = 0; i < 4 && candidate; i++) {
    if (candidate === document.body || candidate === document.documentElement) break;
    const cRect = candidate.getBoundingClientRect();
    if (
      cRect.width > 0 &&
      cRect.height > 0 &&
      cRect.width <= Math.max(vRect.width * 1.15, vRect.width + 40) &&
      cRect.height <= Math.max(vRect.height * 1.25, vRect.height + 80)
    ) {
      best = candidate;
    }
    candidate = candidate.parentElement;
  }

  return best;
}

function unlockAncestors(target: Element): void {
  let parent = target.parentElement;
  while (parent && parent !== document.documentElement) {
    parent.classList.add('vinttea-fs-ancestor');
    parent = parent.parentElement;
  }
}

/**
 * Applies or removes edge-to-edge viewport fullscreen in the current frame.
 * Coordinated with chrome.windows.update({ state: 'fullscreen' }) in background.ts
 * so it works 100% of the time without requiring browser user-gesture activation.
 */
export function applyViewportFullscreen(
  enter: boolean,
  frameRole: 'media' | 'top' = 'media'
): void {
  if (!enter) {
    removeVirtualFullscreen();
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else if (
      (document as Document & { webkitFullscreenElement?: Element | null }).webkitFullscreenElement
    ) {
      (document as Document & { webkitExitFullscreen?: () => void }).webkitExitFullscreen?.();
    }
    window.dispatchEvent(new Event('resize'));
    return;
  }

  removeVirtualFullscreen();
  ensureFsStyle();

  let targetEl: HTMLElement | null = null;
  if (frameRole === 'top') {
    targetEl = findBestPlayerIframe();
    if (!targetEl) {
      const video = findBestVideo();
      targetEl = findPlayerContainerForCurrentSite(video);
    }
  } else {
    const video = findBestVideo();
    targetEl = findPlayerContainerForCurrentSite(video);
    if (!targetEl && video) {
      targetEl = video;
    }
  }

  if (!targetEl) return;

  document.documentElement.classList.add('vinttea-fs-body-lock');
  document.body?.classList.add('vinttea-fs-body-lock');

  if (targetEl instanceof HTMLVideoElement) {
    targetEl.classList.add('vinttea-video-fullscreen');
  } else {
    targetEl.classList.add('vinttea-player-fullscreen');
  }

  unlockAncestors(targetEl);
  window.dispatchEvent(new Event('resize'));
  setTimeout(() => window.dispatchEvent(new Event('resize')), 180);
}

function findFullscreenButton(selectors: string[]): HTMLElement | null {
  for (const selector of selectors) {
    const el = document.querySelector<HTMLElement>(selector);
    if (!el) continue;
    const style = window.getComputedStyle(el);
    if (style.display === 'none') continue;
    const isDisabled =
      el.hasAttribute('disabled') || el.getAttribute('aria-disabled') === 'true';
    if (!isDisabled) {
      return el;
    }
  }
  return null;
}

export async function requestElementFullscreen(el: Element | null): Promise<boolean> {
  if (!el) return false;
  try {
    if (typeof el.requestFullscreen === 'function') {
      await el.requestFullscreen();
      return true;
    }
    const webkitEl = el as Element & { webkitRequestFullscreen?: () => Promise<void> | void };
    if (typeof webkitEl.webkitRequestFullscreen === 'function') {
      await webkitEl.webkitRequestFullscreen();
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

export async function exitNativeFullscreen(): Promise<boolean> {
  removeVirtualFullscreen();
  let exited = false;
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
      exited = true;
    } else {
      const webkitDoc = document as Document & {
        webkitFullscreenElement?: Element | null;
        webkitExitFullscreen?: () => void;
      };
      if (webkitDoc.webkitFullscreenElement && webkitDoc.webkitExitFullscreen) {
        webkitDoc.webkitExitFullscreen();
        exited = true;
      }
    }
  } catch {
    // Ignore exit errors
  }
  window.dispatchEvent(new Event('resize'));
  return exited;
}

export function preparePlayerFocusForFullscreen(frameRole: 'media' | 'top' = 'media'): void {
  const active = document.activeElement as HTMLElement | null;
  if (
    active &&
    (active.tagName === 'INPUT' ||
      active.tagName === 'TEXTAREA' ||
      active.isContentEditable)
  ) {
    active.blur();
  }

  try {
    window.focus();
  } catch {}

  if (frameRole === 'top') {
    const iframe = findBestPlayerIframe();
    if (iframe) {
      try {
        iframe.focus();
      } catch {}
      return;
    }
  }

  const video = findBestVideo();
  const container = findPlayerContainerForCurrentSite(video);
  const focusTarget = container || video || document.body;
  if (focusTarget) {
    if (!focusTarget.hasAttribute('tabindex')) {
      focusTarget.setAttribute('tabindex', '-1');
    }
    try {
      focusTarget.focus({ preventScroll: true });
    } catch {}
  }
}

/**
 * Toggles native platform fullscreen (button click or requestFullscreen).
 * When called during a valid user activation (e.g. trusted F8 keydown), enters real native fullscreen.
 * When exiting, uses document.exitFullscreen() (no user gesture required) or the exit button.
 */
export function toggleReliableFullscreen(
  videoEl: HTMLVideoElement | null,
  containerEl?: HTMLElement | null,
  fsBtnSelectors: string[] = [],
  forceState?: number
): void {
  const isCurrentlyFs = isFullscreenActive();
  const shouldEnter = forceState !== undefined ? forceState === 1 : !isCurrentlyFs;

  if (!shouldEnter) {
    void exitNativeFullscreen().then((exited) => {
      if (!exited && isFullscreenActive()) {
        const exitBtn = findFullscreenButton(fsBtnSelectors);
        if (exitBtn) {
          clickElementSafely(exitBtn);
        }
      }
    });
    return;
  }

  const btn = findFullscreenButton(fsBtnSelectors);
  if (btn) {
    clickElementSafely(btn);
    return;
  }

  const target = containerEl || findPlayerContainerForCurrentSite(videoEl) || videoEl;
  void requestElementFullscreen(target).then((ok) => {
    if (!ok && videoEl && target !== videoEl) {
      void requestElementFullscreen(videoEl);
    }
  });
}
