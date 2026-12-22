import Arrow from '../Arrow';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent } from 'react';
import { gsap } from 'gsap';

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const reduce = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const DEG = 180 / Math.PI;
/** marks per coffee on the scale: one long, the rest short */
const DIVISIONS = 6;
/** pool of marks, recycled as the scale turns */
const MARKS = 96;

type Props = {
  names: string[];
  label: string;
  start: number;
  /** turn the scale into place the first time it is seen */
  intro: boolean;
  /** called when the dial has (all but) come to rest on a coffee */
  onSettle: (index: number) => void;
};

/**
 * The tuning dial. A shallow arc of a very large wheel: the needle stays put, the scale and the
 * names travel under it. One continuous position `pos` places everything; React only re-renders
 * when another coffee is chosen. No autoplay, and vertical page scrolling is never intercepted.
 */
export default function RotarySelector({ names, label, start, intro, onSettle }: Props) {
  const n = names.length;
  const loop = n >= 7; // enough coffees that no name is ever on the arc twice
  const [index, setIndex] = useState(start);
  const root = useRef<HTMLDivElement>(null);
  const arc = useRef<SVGPathElement>(null);
  const needle = useRef<SVGPathElement>(null);
  const marks = useRef<Array<SVGLineElement | null>>([]);
  const labels = useRef<Array<HTMLButtonElement | null>>([]);
  const pos = useRef({ v: start });
  const target = useRef(start);
  const settled = useRef(start);
  const geo = useRef({ cx: 0, cy: 0, r: 1, step: 0.1, gap: 200, reach: 2, drop: 40 });
  const drag = useRef<{ x: number; y: number; from: number; on: boolean; trail: Array<[number, number]> } | null>(null);
  const dragged = useRef(false);
  const settle = useRef(onSettle);
  useEffect(() => {
    settle.current = onSettle;
  });

  const mod = (i: number) => ((i % n) + n) % n;

  const render = () => {
    const { cx, cy, r, step, reach, drop } = geo.current;
    const p = pos.current.v;

    // the scale: marks are spread around the needle and slide with the fraction of a division
    const base = Math.round(p * DIVISIONS);
    for (let k = 0; k < MARKS; k++) {
      const line = marks.current[k];
      if (!line) continue;
      const at = base + k - MARKS / 2;
      const a = (at / DIVISIONS - p) * step;
      const major = at % DIVISIONS === 0 && (loop || (at >= 0 && at <= (n - 1) * DIVISIONS));
      const len = major ? 15 : 7;
      const s = Math.sin(a);
      const c = Math.cos(a);
      line.setAttribute('x1', (cx + s * r).toFixed(2));
      line.setAttribute('y1', (cy - c * r).toFixed(2));
      line.setAttribute('x2', (cx + s * (r - len)).toFixed(2));
      line.setAttribute('y2', (cy - c * (r - len)).toFixed(2));
      line.style.strokeWidth = major ? '2' : '1';
    }

    for (let i = 0; i < n; i++) {
      const el = labels.current[i];
      if (!el) continue;
      let d = i - p;
      if (loop) d = ((((d + n / 2) % n) + n) % n) - n / 2;
      const far = Math.abs(d);
      const near = clamp(1 - far, 0, 1);
      // names beyond the arc wait just past its edge
      const a = clamp(d, -reach - 1, reach + 1) * step;
      const x = cx + Math.sin(a) * (r - drop);
      const y = cy - Math.cos(a) * (r - drop);
      const opacity = far <= reach ? 1 : clamp(1 - (far - reach) * 2.2, 0, 1);
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translateX(-50%) rotate(${(a * DEG * 0.55).toFixed(2)}deg) scale(${(0.8 + 0.2 * near).toFixed(3)})`;
      el.style.opacity = opacity.toFixed(3);
      el.style.pointerEvents = opacity < 0.3 ? 'none' : 'auto';
    }
  };

  /** Fits the wheel to the width at hand, and the spacing to the longest name */
  const layout = () => {
    const el = root.current;
    if (!el) return;
    const w = el.clientWidth;
    if (!w) return;
    const narrow = w < 768;
    const sag = clamp(w * 0.05, 26, 76);
    const r = (w * w) / (8 * sag) + sag / 2;
    const cx = w / 2;
    const top = 14;
    const cy = top + r;
    const longest = Math.max(...labels.current.map((b) => b?.offsetWidth ?? 0));
    const fit = (perView: number) => Math.max(Math.min(w / perView, 290), longest * 0.9 + (narrow ? 8 : 30));
    // five names where they fit whole, otherwise three
    const reach = !narrow && 4 * fit(5.3) + longest * 0.8 < w ? 2 : 1;
    const gap = fit(reach === 2 ? 5.3 : 3.05);
    geo.current = { cx, cy, r, step: gap / r, gap, reach, drop: narrow ? 38 : 44 };
    arc.current?.setAttribute('d', `M ${cx - w * 0.52} ${cy - Math.sqrt(r * r - (w * 0.52) ** 2)} A ${r} ${r} 0 0 1 ${cx + w * 0.52} ${cy - Math.sqrt(r * r - (w * 0.52) ** 2)}`);
    needle.current?.setAttribute('d', `M ${cx - 1.5} ${top - 10} h 3 v 34 l -1.5 6 l -1.5 -6 z`);
    render();
  };

  const report = (i: number) => {
    if (settled.current === i) return;
    settled.current = i;
    settle.current(i);
  };

  const go = (to: number, duration = 0.6) => {
    const next = loop ? to : clamp(to, 0, n - 1);
    target.current = next;
    setIndex(mod(next));
    if (reduce()) duration = 0;
    gsap.to(pos.current, {
      v: next,
      duration,
      ease: 'power3.out',
      overwrite: true,
      onUpdate: () => {
        render();
        if (Math.abs(pos.current.v - next) < 0.06) report(mod(next));
      },
      onComplete: () => report(mod(next)),
    });
  };

  /** Shortest way round to a given coffee */
  const goItem = (i: number) => {
    let d = i - mod(target.current);
    if (loop && d > n / 2) d -= n;
    if (loop && d < -n / 2) d += n;
    go(target.current + d, 0.6 + Math.min(Math.abs(d), 6) * 0.05);
  };

  useLayoutEffect(() => {
    layout();
    const ro = new ResizeObserver(layout);
    if (root.current) ro.observe(root.current);
    // widths change once the webfont is in
    let live = true;
    document.fonts?.ready.then(() => live && layout());
    return () => {
      live = false;
      ro.disconnect();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const el = root.current;
    const p = pos.current;
    const stop = () => gsap.killTweensOf(p);
    if (!el || !intro || !loop || reduce()) return stop;
    p.v = start - 2;
    render();
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        go(target.current, 1.2);
      },
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      stop();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    dragged.current = false;
    if (e.button !== 0 || !e.isPrimary || n < 2 || (e.target as HTMLElement).closest('.dial__nav')) return;
    drag.current = { x: e.clientX, y: e.clientY, from: pos.current.v, on: false, trail: [] };
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (!d.on) {
      if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(e.clientY - d.y)) return;
      gsap.killTweensOf(pos.current);
      d.on = true;
      d.from = pos.current.v;
      d.x = e.clientX;
      dragged.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      e.currentTarget.dataset.dragging = 'true';
      return;
    }
    let v = d.from - dx / geo.current.gap;
    // a short scale has end stops, with a little give
    if (!loop) v = v < 0 ? v * 0.25 : v > n - 1 ? n - 1 + (v - (n - 1)) * 0.25 : v;
    pos.current.v = v;
    d.trail.push([e.timeStamp, v]);
    if (d.trail.length > 6) d.trail.shift();
    render();
  };
  const onUp = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    drag.current = null;
    if (!d?.on) return;
    delete e.currentTarget.dataset.dragging;
    // momentum: carry on by the speed of the last moments, never more than a few coffees
    const first = d.trail[0];
    const last = d.trail[d.trail.length - 1];
    const dt = first && last ? last[0] - first[0] : 0;
    const speed = dt > 0 && e.timeStamp - last[0] < 80 ? (last[1] - first[1]) / dt : 0;
    const carry = clamp(speed * 260, -3, 3);
    go(Math.round(pos.current.v + carry), 0.55 + Math.abs(carry) * 0.18);
  };

  const onKey = (e: KeyboardEvent) => {
    const map: Record<string, () => void> = {
      ArrowRight: () => go(target.current + 1),
      ArrowLeft: () => go(target.current - 1),
      Home: () => goItem(0),
      End: () => goItem(n - 1),
    };
    if (!map[e.key]) return;
    e.preventDefault();
    map[e.key]();
    // one tab stop: focus stays with the chosen name
    if ((e.target as HTMLElement).classList.contains('dial__name')) labels.current[mod(target.current)]?.focus({ preventScroll: true });
  };

  return (
    <div
      ref={root}
      className="dial"
      role="group"
      aria-label={`${label}, choose a coffee. Drag, or use the left and right arrow keys.`}
      onKeyDown={onKey}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
    >
      <svg className="dial__scale" aria-hidden="true" focusable="false">
        <path ref={arc} className="dial__arc" />
        {Array.from({ length: MARKS }, (_, k) => (
          <line
            key={k}
            ref={(el) => {
              marks.current[k] = el;
            }}
          />
        ))}
        <path ref={needle} className="dial__needle" />
      </svg>

      {names.map((name, i) => (
        <button
          key={name}
          ref={(el) => {
            labels.current[i] = el;
          }}
          type="button"
          className="dial__name"
          aria-current={i === index || undefined}
          tabIndex={i === index ? 0 : -1}
          onClick={() => !dragged.current && goItem(i)}
        >
          {name}
        </button>
      ))}

      {n > 1 && (
        <div className="dial__nav">
          <button type="button" className="round-btn" aria-label="Previous coffee" disabled={!loop && index === 0} onClick={() => go(target.current - 1)}>
            <Arrow to="left" />
          </button>
          <button type="button" className="round-btn" aria-label="Next coffee" disabled={!loop && index === n - 1} onClick={() => go(target.current + 1)}>
            <Arrow to="right" />
          </button>
        </div>
      )}
    </div>
  );
}
