import { ScrollTrigger } from 'gsap/ScrollTrigger';

/**
 * What the site remembers about each page the visitor has been on. It lives in that page's own browser
 * history entry, so ten stories in a row keep ten separate places, a refresh keeps them, URLs stay
 * clean, and a new tab or a shared link starts with nothing.
 */
export type Place = {
  /** Scroll position, in pixels. */
  y?: number;
  /** The postcard stack or part of the archive on screen, and where its middle stood as a share of the window's height. */
  at?: { key: string; mid: number };
  /** Slug of the postcard on top of the stack. */
  card?: string;
  /** Archive: the open frame of the contact sheet, the title chosen in the index and how many titles were on show. Search, category and order are in the address. */
  panel?: string;
  pick?: string;
  shown?: number;
  /** How far that list was scrolled inside its own window. */
  list?: number;
  /** The page a link on this site was followed from (path and query), and how many entries back it is. */
  from?: string;
  steps?: number;
};

export const place = (): Place => (history.state as Place | null) ?? {};

/* Changes that come in a stream (pointing along a list, typing) wait here for a moment: browsers limit how often history may be written */
let waiting: { path: string; more: Place; url: string } | null = null;
let timer = 0;

/** Adds to what this history entry remembers. */
export function remember(more: Place) {
  const w = waiting?.path === location.pathname ? waiting : null;
  waiting = null;
  clearTimeout(timer);
  try {
    history.replaceState({ ...place(), ...w?.more, ...more }, '', w?.url);
  } catch {
    // Safari refuses after 100 changes in half a minute: the next one gets through
  }
}

/** The same, a moment later and with the page's new address. Leaving the page writes it at once. */
export function rememberSoon(more: Place, url: string) {
  const path = location.pathname;
  waiting = { path, more, url };
  clearTimeout(timer);
  timer = window.setTimeout(() => {
    if (waiting?.path === location.pathname) remember({});
  }, 200);
}

/* ---- Where on the page ---- */

const keyOf = (el: Element) => (el as HTMLElement).dataset.place ?? 'stack';
const marks = () => Array.from(document.querySelectorAll('main .browse, main [data-place]'));

/** The scroll position now, also tied to the stack or part of the archive in the middle of the window (or to the one opened). */
function here(opened?: Element | null): Place {
  const h = window.innerHeight;
  const el =
    opened?.closest('.browse, [data-place]') ??
    marks().find((m) => {
      const r = m.getBoundingClientRect();
      return r.top <= h / 2 && r.bottom >= h / 2;
    });
  const r = el?.getBoundingClientRect();
  const list = document.querySelector('main [data-list]')?.scrollTop;
  return { y: window.scrollY, list, at: el && r ? { key: keyOf(el), mid: (r.top + r.height / 2) / h } : undefined };
}

export const rememberHere = (opened?: Element | null) => remember(here(opened));

/** Measured on that part when there is one, so a new window size still lands on it. */
function target({ y = 0, at }: Place): number {
  const el = at && marks().find((m) => keyOf(m) === at.key);
  if (!at || !el) return y;
  const r = el.getBoundingClientRect();
  return Math.max(0, window.scrollY + r.top + r.height / 2 - at.mid * window.innerHeight);
}

/**
 * Puts the page back where this history entry left it, in one step. The pins are measured first and
 * entrances already seen are not played again. If the page then grows or shrinks (a font, a picture),
 * the position is corrected until the visitor scrolls. Returns the clean-up.
 */
export function restorePlace(): () => void {
  const p = place();
  const jump = () => {
    window.scrollTo({ top: target(p), behavior: 'instant' });
    return window.scrollY;
  };
  let at = jump();
  const seen = ScrollTrigger.getAll().filter((t) => t.vars.once && t.start <= at);
  const entrances = seen.map((t) => t.animation);
  ScrollTrigger.update();
  entrances.forEach((a) => a?.progress(1));

  const ro = new ResizeObserver(() => {
    if (Math.abs(window.scrollY - at) > 2) stop();
    else at = jump();
  });
  const inputs = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const;
  const stop = () => {
    ro.disconnect();
    inputs.forEach((e) => window.removeEventListener(e, stop));
  };
  ro.observe(document.body);
  inputs.forEach((e) => window.addEventListener(e, stop, { passive: true }));
  return stop;
}

/** Keeps the place up to date while the visitor scrolls, for Back, Forward and a refresh. Returns the clean-up. */
export function trackPlace(): () => void {
  const path = location.pathname;
  let timer = 0;
  const onScroll = () => {
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      if (location.pathname === path) rememberHere();
    }, 200);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  return () => {
    clearTimeout(timer);
    window.removeEventListener('scroll', onScroll);
  };
}

/* ---- The Back button of a story ---- */

export type BackTarget = { href: string; label: string; steps: number };

/** Where Back leads from this history entry. Only this site's own pages count; anything else means the archive. */
export function backTarget(): BackTarget {
  const { from = '', steps = 0 } = place();
  const path = from.split('?')[0];
  const known = steps > 0 && history.length > steps;
  if (known && path === '/') return { href: '/#journal', label: 'Back to Beyond the Cup', steps };
  if (known && path === '/journal') return { href: from, label: 'Back to Journal', steps };
  if (known && /^\/journal\/[a-z0-9-]+$/.test(path)) return { href: path, label: 'Previous Story', steps };
  return { href: '/journal', label: 'Back to Journal', steps: 0 };
}
