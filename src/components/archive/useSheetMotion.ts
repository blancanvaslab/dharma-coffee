import { useEffect, useLayoutEffect, useRef } from 'react';
import type { RefObject } from 'react';

/** Stiffness of the movement: a change is half done after about 0.15 s and at rest after about 0.65 s. */
const SPEED = 10.5;

/**
 * Moves the contact sheet. Every frame has one number, how far it is open (0 to 1), and all of them run on
 * one clock as critically damped springs: they start gently, never bounce, and when the choice changes
 * halfway they carry on from where they are at the speed they had. Because the springs are identical the
 * numbers always add up to one, so the sheet never changes width and the gaps never open or close.
 *
 * Only `--p` (this frame) and `--q` (all frames before it) are written, straight to the elements: React
 * does not render during the movement, and the stylesheet turns them into transforms and a clip, not widths.
 */
export function useSheetMotion(strip: RefObject<HTMLDivElement | null>, index: number) {
  const state = useRef<{ x: number[]; v: number[]; scroll: { x: number; v: number } | null; t: number }>({ x: [], v: [], scroll: null, t: 0 });
  const raf = useRef(0);

  useLayoutEffect(() => {
    const el = strip.current!;
    const s = state.current;
    const goal = Array.from(el.children, (_, i) => (i === index ? 1 : 0));

    // On a phone the sheet is wider than the screen: the opened frame also comes to the middle
    const frames = Array.from(el.children) as HTMLElement[];
    const over = el.scrollWidth > el.clientWidth + 1;
    const pitch = over ? measurePitch(frames[0]) : 0;
    const pad = parseFloat(getComputedStyle(el).scrollPaddingLeft) || 0;
    const middle = Math.max(0, Math.min(el.scrollWidth - el.clientWidth, pad + index * pitch - (el.clientWidth - frames[0].offsetWidth) / 2));

    const settle = () => {
      s.x = goal;
      s.v = goal.map(() => 0);
      s.scroll = null;
      s.t = 0;
      write(el, s.x);
      if (over) scrollTo(el, middle);
    };
    if (s.x.length !== goal.length || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      settle();
      return;
    }

    s.scroll = over ? { x: el.scrollLeft, v: s.scroll?.v ?? 0 } : null;
    const step = (now: number) => {
      // `t` outlives a change of mind, so an interrupted movement does not lose a frame; a long pause is not a leap
      const dt = s.t ? Math.min(0.05, (now - s.t) / 1000) : 1 / 60;
      s.t = now;
      const decay = Math.exp(-SPEED * dt);
      const move = (x: number, v: number, to: number): [number, number] => {
        const d = x - to;
        const k = v + SPEED * d;
        return [to + (d + k * dt) * decay, (v - SPEED * k * dt) * decay];
      };
      let rest = true;
      goal.forEach((to, i) => {
        [s.x[i], s.v[i]] = move(s.x[i], s.v[i], to);
        if (Math.abs(s.x[i] - to) > 0.0004) rest = false;
      });
      if (s.scroll) {
        [s.scroll.x, s.scroll.v] = move(s.scroll.x, s.scroll.v, middle);
        scrollTo(el, s.scroll.x);
      }
      if (rest) {
        s.x = goal;
        s.v = goal.map(() => 0);
        s.scroll = null;
        s.t = 0;
        write(el, s.x);
        return;
      }
      write(el, s.x);
      raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf.current);
  }, [index, strip]);

  // A finger on the sheet takes over the sideways movement at once
  useEffect(() => {
    const el = strip.current!;
    const release = () => {
      state.current.scroll = null;
    };
    el.addEventListener('touchstart', release, { passive: true });
    el.addEventListener('wheel', release, { passive: true });
    return () => {
      el.removeEventListener('touchstart', release);
      el.removeEventListener('wheel', release);
    };
  }, [strip]);
}

/** Distance from one closed frame to the next, read from the stylesheet's own numbers. */
function measurePitch(frame: HTMLElement): number {
  const probe = document.createElement('i');
  probe.style.cssText = 'position:absolute;visibility:hidden;width:calc(var(--c) + var(--gap))';
  frame.append(probe);
  const w = probe.getBoundingClientRect().width;
  probe.remove();
  return w;
}

function write(strip: HTMLElement, open: number[]) {
  let before = 0;
  open.forEach((p, i) => {
    const { style } = strip.children[i] as HTMLElement;
    style.setProperty('--p', p.toFixed(5));
    style.setProperty('--q', before.toFixed(5));
    before += p;
  });
}

function scrollTo(strip: HTMLElement, x: number) {
  strip.scrollLeft = x;
}
