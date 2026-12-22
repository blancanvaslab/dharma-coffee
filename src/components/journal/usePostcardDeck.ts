import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';

type Pose = { x: number; y: number; r: number; s: number };
type Dir = 1 | -1; // 1 = next story (card leaves to the left), -1 = previous (leaves to the right)

/** Resting places, front to back. Offsets grow with the card, so the same slivers show at every size. */
function restingPoses(w: number, h: number): Pose[] {
  const small = w < 600;
  const k = small ? 0.5 : 1;
  return [
    { x: 0, y: 0, r: small ? -0.6 : -1, s: 1 },
    { x: w * 0.015 + 18 * k, y: -(h * 0.015 + 8 * k), r: 2 * (small ? 0.75 : 0.9), s: 0.97 },
    { x: -(w * 0.03 + 12 * k), y: -(h * 0.03 + 12 * k), r: -3 * (small ? 0.65 : 0.75), s: 0.94 },
  ];
}

const mix = (a: Pose, b: Pose, t: number): Pose => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
  r: a.r + (b.r - a.r) * t,
  s: a.s + (b.s - a.s) * t,
});

/**
 * Waiting cards show only paper, so no scrap of a picture or a word peeks out around the front one.
 * The print comes up in the first moments of a drag and goes again late, both while still covered.
 */
const ink = (from: number, to: number, t: number) =>
  String(from > 0 && to > 0 ? 0 : from > 0 ? Math.min(1, t * 14) : to > 0 ? Math.min(1, (1 - t) * 6) : 1);

const START = 6; // px before a press becomes a drag
const FLICK = 0.45; // px per ms

/**
 * A stack of postcards on a table. GSAP owns every transform and z-index; React only knows which
 * card is in front. A dragged card swings on a pivot far below the table (radius 7.5 × its width),
 * which gives position, drop and rotation from one number, by hand and in the shuffle alike.
 */
export function usePostcardDeck(count: number, start = 0) {
  const deck = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(start);
  const st = useRef({ active: start, x: 0, busy: null as gsap.core.Timeline | null, returning: null as gsap.core.Tween | null, queued: 0 as Dir | 0 });

  const again = useRef<(dir: Dir) => void>(() => {});

  const cards = () => Array.from(deck.current?.children ?? []) as HTMLElement[];
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  const size = () => ({ w: deck.current!.offsetWidth, h: deck.current!.offsetHeight });
  const put = (el: HTMLElement, p: Pose, z?: number) =>
    gsap.set(el, { x: p.x, y: p.y, rotation: p.r, scale: p.s, ...(z === undefined ? {} : { zIndex: z }) });

  /** The front card at horizontal distance x from rest. */
  const swing = (x: number, w: number, front: Pose): Pose => {
    const R = w * 7.5;
    return { x: front.x + x, y: front.y + (x * x) / (2 * R), r: front.r + (x / R) * 57.3, s: 1 };
  };

  /** Where the waiting cards stand when the change in direction `dir` is `t` complete. */
  const advance = useCallback(
    (dir: Dir, t: number) => {
      const { w, h } = size();
      const rest = restingPoses(w, h);
      const at = (d: number) => rest[Math.min(d, rest.length - 1)];
      cards().forEach((el, i) => {
        const from = (i - st.current.active + count) % count;
        if (from === 0) return;
        const to = (from - dir + count) % count; // forward: one place up. Back: the last comes to the front, the rest go one down
        put(el, mix(at(from), at(to), t), 24 - to * 2);
        el.style.setProperty('--ink', ink(from, to, t));
      });
    },
    [count],
  );

  const settle = useCallback(() => {
    if (!deck.current) return;
    const { w, h } = size();
    const rest = restingPoses(w, h);
    cards().forEach((el, i) => {
      const d = (i - st.current.active + count) % count;
      put(el, rest[Math.min(d, rest.length - 1)], d === 0 ? 30 : 24 - d * 2);
      el.style.setProperty('--lift', '0');
      el.style.setProperty('--ink', ink(d, d, 1));
    });
    st.current.x = 0;
  }, [count]);

  const follow = useCallback(
    (x: number) => {
      const s = st.current;
      const { w, h } = size();
      const el = cards()[s.active];
      s.x = x;
      put(el, swing(x, w, restingPoses(w, h)[0]), 30);
      el.style.setProperty('--lift', String(Math.min(1, Math.abs(x) / (w * 0.25))));
      advance(x > 0 ? -1 : 1, Math.min(1, Math.abs(x) / w) * 0.75);
    },
    [advance],
  );

  const go = useCallback(
    (dir: Dir, speed = 0) => {
      const s = st.current;
      if (count < 2 || !deck.current) return;
      if (s.busy) {
        // one more change may wait its turn; the running one hurries up
        s.queued = dir;
        s.busy.timeScale(2);
        return;
      }
      s.returning?.kill();
      const all = cards();
      const out = all[s.active];
      const hadFocus = out.contains(document.activeElement);
      const next = (s.active + dir + count) % count;
      const { w, h } = size();
      const rest = restingPoses(w, h);
      const place = dir === 1 ? count - 1 : 1; // where the outgoing card ends up
      const done = () => {
        s.active = next;
        s.busy = null;
        settle();
        if (s.queued) {
          const q = s.queued;
          s.queued = 0;
          again.current(q);
        }
      };
      setActive(next);
      if (hadFocus) requestAnimationFrame(() => all[next].querySelector('a')?.focus({ preventScroll: true }));

      if (reduced()) {
        done();
        gsap.fromTo(all[next], { opacity: 0.4 }, { opacity: 1, duration: 0.2, clearProps: 'opacity' });
        return;
      }

      const m = { x: s.x, t: s.x * dir < 0 ? Math.min(1, -s.x * dir / w) * 0.75 : 0, back: 0 };
      const edge = -dir * w * 1.03; // clear of the stack, so it can change level unseen
      const left = Math.abs(edge - s.x) / w;
      const thrown = Math.abs(s.x) > 1;
      const outTime = thrown ? gsap.utils.clamp(0.2, 0.34, left / Math.max(2.6, speed * 1000 / w)) : 0.38;
      const paint = () => {
        const p = swing(m.x, w, rest[0]);
        put(out, m.back ? mix(p, rest[Math.min(place, rest.length - 1)], m.back) : p);
        out.style.setProperty('--lift', String((1 - m.back) * Math.min(1, Math.abs(m.x) / (w * 0.25))));
        out.style.setProperty('--ink', ink(0, m.back ? place : 0, m.back));
        advance(dir, m.t);
      };
      s.busy = gsap
        .timeline({ onUpdate: paint, onComplete: done })
        .to(m, { x: edge, duration: outTime, ease: thrown ? 'power1.out' : 'sine.inOut' }, 0)
        .set(out, { zIndex: dir === 1 ? 1 : 23 }, outTime)
        .to(m, { t: 1, duration: outTime + 0.22, ease: thrown ? 'power2.out' : 'power2.inOut' }, 0)
        .to(m, { back: 1, duration: 0.4, ease: 'power2.inOut' }, outTime);
      gsap.set(out, { zIndex: 30 });
    },
    [advance, count, settle],
  );

  useLayoutEffect(() => {
    again.current = go;
  }, [go]);

  useLayoutEffect(() => {
    settle();
    const ro = new ResizeObserver(() => {
      if (!st.current.busy && !st.current.x) settle();
    });
    ro.observe(deck.current!);
    const s = st.current;
    return () => {
      ro.disconnect();
      s.busy?.kill();
      s.returning?.kill();
      s.busy = null;
    };
  }, [settle]);

  /* ---- By hand ---- */
  useEffect(() => {
    const el = deck.current;
    if (!el || count < 2) return;
    let id = -1;
    let x0 = 0;
    let y0 = 0;
    let base = 0;
    let dragging = false;
    let dropClick = false;
    let trail: { x: number; t: number }[] = [];
    const s = st.current;

    const down = (e: PointerEvent) => {
      if (id !== -1 || !e.isPrimary || e.button !== 0) return;
      id = e.pointerId;
      x0 = e.clientX;
      y0 = e.clientY;
      dragging = false;
      dropClick = false;
      trail = [{ x: x0, t: e.timeStamp }];
    };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      const dx = e.clientX - x0;
      if (!dragging) {
        if (Math.abs(dx) < START || Math.abs(dx) < Math.abs(e.clientY - y0)) return;
        dragging = true;
        dropClick = true;
        el.setPointerCapture(id);
        el.classList.add('is-dragging');
        s.returning?.kill();
        base = s.x; // a card caught on its way back is picked up where it is
        x0 = e.clientX - Math.sign(dx);
      }
      trail.push({ x: e.clientX, t: e.timeStamp });
      trail = trail.filter((p) => e.timeStamp - p.t < 90);
      if (s.busy) {
        base = 0;
        return;
      }
      follow(base + e.clientX - x0);
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      id = -1;
      if (!dragging) return;
      dragging = false;
      el.classList.remove('is-dragging');
      const first = trail[0];
      const v = (e.clientX - first.x) / Math.max(16, e.timeStamp - first.t);
      const x = s.busy ? e.clientX - x0 : s.x;
      const flick = Math.abs(v) > FLICK && Math.sign(v) === Math.sign(x) && Math.abs(x) > 16;
      const far = Math.abs(x) > el.offsetWidth * 0.24 && !(Math.abs(v) > FLICK && Math.sign(v) !== Math.sign(x));
      if (e.type === 'pointerup' && (flick || far)) return go(x < 0 ? 1 : -1, Math.abs(v));
      if (s.busy) return;
      const m = { x: s.x };
      s.returning = gsap.to(m, {
        x: 0,
        duration: reduced() ? 0 : 0.45,
        ease: 'power3.out',
        onUpdate: () => follow(m.x),
        onComplete: settle,
      });
    };
    const click = (e: MouseEvent) => {
      if (!dropClick) return;
      dropClick = false;
      e.preventDefault();
      e.stopPropagation();
    };
    const noGhost = (e: Event) => e.preventDefault();

    el.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    el.addEventListener('click', click, true);
    el.addEventListener('dragstart', noGhost);
    return () => {
      el.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      el.removeEventListener('click', click, true);
      el.removeEventListener('dragstart', noGhost);
    };
  }, [count, follow, go, settle]);

  return { deck, active, go };
}
