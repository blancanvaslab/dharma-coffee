import { useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { articleNow, loadArticle } from './pages/loadArticle';
import { backTarget, place, rememberHere } from './place';
import type { Place } from './place';

/**
 * A very small history router: three routes do not need a library.
 *   /                 home
 *   /journal          archive
 *   /journal/:slug    article
 * Internal links stay plain <a href>, so they work without JavaScript and open in new tabs normally.
 */

const EVT = 'dharma:route';
type Nav = { kind: 'push' | 'pop' | 'initial'; hash: string };
let last: Nav = { kind: 'initial', hash: location.hash.slice(1) };

const cleanPath = () => location.pathname.replace(/\/+$/, '') || '/';
let shownPath = cleanPath();

const subscribe = (cb: () => void) => {
  window.addEventListener(EVT, cb);
  return () => window.removeEventListener(EVT, cb);
};

/** Renders the page the address now names. */
function show() {
  shownPath = cleanPath();
  window.dispatchEvent(new Event(EVT));
}

window.addEventListener('popstate', () => {
  last = { kind: 'pop', hash: location.hash.slice(1) };
  const card = returning;
  returning = '';
  if (card) void closeStory(card);
  else show();
});

export function usePath(): string {
  return useSyncExternalStore(subscribe, () => shownPath);
}

/** How the current page was reached: used to restore scroll on Back, or to land on a #chapter. */
export const lastNavigation = () => last;

export function navigate(to: string, link?: Element | null) {
  // The page we leave keeps its place; the new one knows where it was opened from
  rememberHere(link); // may also bring the address up to date
  const from = location.pathname + location.search;
  history.pushState({ y: 0, from, steps: 1 } satisfies Place, '', to);
  last = { kind: 'push', hash: new URL(to, location.href).hash.slice(1) };
  show();
}

/** A jump to a chapter on the same page is a history entry of its own, one step further from where we came. */
export function pushHash(id: string) {
  const p = place();
  history.pushState({ ...p, ...(p.steps ? { steps: p.steps + 1 } : {}) } satisfies Place, '', `#${id}`);
}

/** Runs `fn` once the new page and all its effects are in place, and before anything of it is painted. */
export function onLanding(fn: () => void): () => void {
  let live = true;
  queueMicrotask(() => live && fn());
  return () => {
    live = false;
  };
}

/** The page change itself, for use inside a View Transition: resolves once the new page has landed. */
async function changePage(change: () => void) {
  flushSync(change);
  await Promise.resolve();
}

/** What stands for a story on this page: its postcard, or its picture in the archive (the one best in view, if it is in both halves). */
function cardOf(slug: string, within: ParentNode = document): HTMLElement | null {
  const all = Array.from(within.querySelectorAll<HTMLElement>(`[data-story-card="${slug}"]`));
  const post = document.querySelector(`main .post a[href="/journal/${slug}"]`)?.closest<HTMLElement>('.post');
  const seen = (el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    return Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0);
  };
  return post ?? all.sort((a, b) => seen(b) - seen(a))[0] ?? null;
}

let opening = false;

/**
 * A postcard or story card becomes the letter it announces: the paper straightens and grows into
 * the reading surface and the picture travels to its place (styles in components/article/article.css). Everything about the
 * navigation itself stays the same, and without View Transitions, with reduced motion or on a slow
 * connection it is a plain page change.
 */
async function openStory(to: string, card: HTMLElement, link: Element) {
  if (opening) return;
  opening = true;
  await Promise.race([loadArticle(), new Promise((r) => setTimeout(r, 300))]).catch(() => {});
  if (!articleNow() || !card.isConnected) {
    opening = false;
    navigate(to, link);
    return;
  }
  const root = document.documentElement;
  const picture = card.querySelector<HTMLElement>('.jcover, [data-cover]');
  root.classList.add('vt');
  card.style.viewTransitionName = 'story-card';
  if (picture) picture.style.viewTransitionName = 'story-cover';
  const change = document.startViewTransition(async () => {
    await changePage(() => navigate(to, link));
    root.classList.add('vt-story');
    const img = document.querySelector<HTMLImageElement>('.cover__photo img');
    if (img) await Promise.race([img.decode().catch(() => {}), new Promise((r) => setTimeout(r, 250))]);
  });
  change.ready.catch(() => {});
  await change.finished.catch(() => {});
  root.classList.remove('vt', 'vt-story');
  opening = false;
}

/** Slug of the story whose Back button was pressed, until the browser reports that it has gone back. */
let returning = '';

/** Back from a story: the same history entry it was opened from, never a new one. */
function goBack(steps: number) {
  const slug = cleanPath().split('/').pop() ?? '';
  if (!reduce() && 'startViewTransition' in document && !opening) returning = slug;
  history.go(-steps);
}

/** The letter folds back into the postcard or card it was opened from: openStory in reverse. */
async function closeStory(slug: string) {
  opening = true;
  const root = document.documentElement;
  let card: HTMLElement | null = null;
  let picture: HTMLElement | null = null;
  root.classList.add('vt', 'vt-story');
  const change = document.startViewTransition(async () => {
    await changePage(show);
    root.classList.remove('vt-story');
    card = cardOf(slug);
    picture = card?.querySelector<HTMLElement>('.jcover, [data-cover]') ?? null;
    if (card) card.style.viewTransitionName = 'story-card';
    if (picture) picture.style.viewTransitionName = 'story-cover';
  });
  change.ready.catch(() => {});
  await change.finished.catch(() => {});
  root.classList.remove('vt', 'vt-story');
  (card as HTMLElement | null)?.style.removeProperty('view-transition-name');
  (picture as HTMLElement | null)?.style.removeProperty('view-transition-name');
  opening = false;
}

const reduce = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Glide to a chapter (instant with reduced motion) and move focus there. Returns false if it is not on this page. */
export function scrollToId(id: string, smooth = true): boolean {
  const target = id === 'top' || id === '' ? document.body : document.getElementById(id);
  if (!target) return false;
  const behavior: ScrollBehavior = smooth && !reduce() ? 'smooth' : 'auto';
  if (target === document.body) window.scrollTo({ top: 0, behavior });
  else {
    // a chapter inside a scrubbed timeline knows its own scroll position
    const at = (target as HTMLElement & { scrollTarget?: () => number }).scrollTarget?.();
    if (at === undefined) target.scrollIntoView({ behavior, block: 'start' });
    else window.scrollTo({ top: at, behavior });
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  }
  return true;
}

/** One document-level click handler for every internal link. */
export function installLinkHandler() {
  // Told through GSAP, which would otherwise hand scroll restoration back to the browser after every refresh
  ScrollTrigger.clearScrollMemory('manual');
  history.scrollRestoration = 'manual';
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as Element).closest?.('a[href]') as HTMLAnchorElement | null;
    if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin) return;
    if (a.hasAttribute('data-back')) {
      const { steps } = backTarget();
      if (steps) {
        e.preventDefault();
        goBack(steps);
        return;
      }
    }
    const here = cleanPath();
    const there = url.pathname.replace(/\/+$/, '') || '/';

    if (here === there) {
      if (!url.hash) {
        e.preventDefault();
        scrollToId('top');
        return;
      }
      const id = url.hash.slice(1);
      if (scrollToId(id)) {
        e.preventDefault();
        pushHash(id);
      }
      return;
    }
    e.preventDefault();
    const to = url.pathname + url.search + url.hash;
    const slug = /^\/journal\/([a-z0-9-]+)$/.exec(there)?.[1];
    const card = slug && (a.closest<HTMLElement>('.post') ?? (a.closest('[data-place]') && cardOf(slug, a.closest('[data-place]')!)));
    if (card && !reduce() && 'startViewTransition' in document) void openStory(to, card, a);
    else navigate(to, a);
  });
}
