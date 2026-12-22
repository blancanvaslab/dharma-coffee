import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import type { RefObject } from 'react';
import { gsap } from 'gsap';
import { place, rememberHere } from '../../place';
import { BATCH } from './hooks';

/**
 * The list keeps the height of its first five titles: anything further is reached by scrolling inside it,
 * so the page around it never moves. Not used on phones, where the list simply grows.
 * Returns a function that brings the title at `index` to the top of the list.
 */
export function useListWindow(list: RefObject<HTMLOListElement | null>, count: number, on: boolean) {
  const restore = useRef(place().list ?? 0);

  useLayoutEffect(() => {
    const el = list.current!;
    if (!on) return;
    const fit = () => {
      setHeight(el);
      // Back or a refresh: the same titles in view, also after a late font has changed their height
      if (restore.current) scroll(el, restore.current);
    };
    fit();
    const ro = new ResizeObserver(fit);
    for (const row of Array.from(el.children).slice(0, BATCH)) ro.observe(row);
    return () => {
      ro.disconnect();
      el.style.removeProperty('--window');
    };
  }, [list, count, on]);

  useEffect(() => {
    const el = list.current!;
    let timer = 0;
    // The visitor's own hand always wins over a movement in progress
    const hand = () => {
      restore.current = 0;
      gsap.killTweensOf(el);
    };
    const onScroll = () => {
      clearTimeout(timer);
      timer = window.setTimeout(() => rememberHere(), 200);
    };
    const inputs = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const;
    inputs.forEach((e) => el.addEventListener(e, hand, { passive: true }));
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      clearTimeout(timer);
      gsap.killTweensOf(el);
      inputs.forEach((e) => el.removeEventListener(e, hand));
      el.removeEventListener('scroll', onScroll);
    };
  }, [list]);

  return useCallback(
    (index: number) => {
      const el = list.current!;
      const rows = el.children as HTMLCollectionOf<HTMLElement>;
      if (!rows[index]) return;
      restore.current = 0;
      const top = Math.min(rows[index].offsetTop - rows[0].offsetTop, el.scrollHeight - el.clientHeight);
      const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
      gsap.to(el, { scrollTop: top, duration: still ? 0 : 0.56, ease: 'power3.out', overwrite: true });
    },
    [list],
  );
}

function setHeight(el: HTMLElement) {
  const rows = el.children as HTMLCollectionOf<HTMLElement>;
  const last = rows[Math.min(BATCH, rows.length) - 1];
  el.style.setProperty('--window', `${last.offsetTop + last.offsetHeight - rows[0].offsetTop}px`);
}

function scroll(el: HTMLElement, top: number) {
  el.scrollTop = top;
}
