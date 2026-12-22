import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { story } from '../../content';
import { atlas } from '../../data/atlas';
import { clamp01, formatCoord, kmPerUnit, lerp, project, unproject, type Pt } from './geo';
import { mapLabels } from './labels';
import { leader, placeCard, type Box, type Obstacle, type Placement } from './placement';
import { createDive } from './dive';

gsap.registerPlugin(ScrollTrigger);

/*
 * The Journey of Dharma: one scrubbed timeline, u from 0 to 1, drives every frame.
 * render(u) is pure: the same u always draws the same frame, so scrolling back plays it in
 * reverse and a fast scroll can never leave two cards on screen.
 *
 *   0.00–0.05  intro: headline and intro, the atlas framed as a plate beside them
 *   0.05–0.20  the plate opens to full bleed while the camera flies to Cimahi
 *   0.20–0.35  1915 Cimahi: arrive, read, depart
 *   0.355–0.45 travel: the route draws to Semarang
 *   0.45–0.59  1924 Semarang
 *   0.595–0.70 the camera drops to street level in Semarang
 *   0.70–0.85  1926 Wotgandul Barat No. 14
 *   0.85–1.00  Today: the same checkpoint, the card turns into the visit card
 */
const MOVES: [number, number][] = [
  [0.07, 0.2],
  [0.355, 0.45],
  [0.595, 0.7],
  // 1926 → Today: the same checkpoint. On phones the taller visit card nudges the framing up.
  [0.836, 0.852],
];
const CARDS = [
  { a: 0.2, l: 0.33 },
  { a: 0.45, l: 0.575 },
  { a: 0.7, l: 0.836 },
  { a: 0.85, l: 2 },
];
/** Where each chapter reads best: the target for the chapter buttons */
const READ = [0.27, 0.515, 0.77, 0.95];
/** When the chapter buttons switch to the next chapter */
const ACTIVE_FROM = [0.12, 0.36, 0.6, 0.845];
const ROUTE_DRAW: [number, number] = [0.355, 0.45];

const P = story.places;
const at = (k: keyof typeof P) => project(P[k].lon, P[k].lat);
const CIMAHI = at('cimahi');
const SEMARANG = at('semarang');
const NO14 = at('no14');
const N = story.milestones.length;
const anchorOf = (i: number) => (i === 0 ? CIMAHI : i === 1 ? SEMARANG : NO14);

// Spans are written in "legacy units": 1000 = 48 degrees of longitude, the archipelago width.
const U = atlas.scale * (Math.PI / 180);
const LEGACY = 1000 / 48;
const toUnits = (legacy: number) => (legacy * U) / LEGACY;
const toLegacy = (units: number) => (units * LEGACY) / U;
// Map units per metre near No. 14, matching scripts/build-city.mjs (local Web Mercator)
const UPM = atlas.scale / (6378137 * Math.cos((P.no14.lat * Math.PI) / 180));
const KM_U = kmPerUnit(P.no14.lat);

// The connection between Cimahi and Semarang, as a gentle arc over north Java
const ROUTE: Pt[] = [CIMAHI, project(108.35, -6.42), project(109.55, -6.48), SEMARANG];

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const easeOut = (t: number) => 1 - (1 - t) ** 3;
const range = (u: number, a: number, b: number) => clamp01((u - a) / (b - a));
const bezier = (p: Pt[], t: number): [number, number] => {
  const m = 1 - t;
  const a = m * m * m;
  const b = 3 * m * m * t;
  const c = 3 * m * t * t;
  const d = t * t * t;
  return [a * p[0][0] + b * p[1][0] + c * p[2][0] + d * p[3][0], a * p[0][1] + b * p[1][1] + c * p[2][1] + d * p[3][1]];
};

const window01 = (v: number, min: number, max: number) => {
  const a = min > 0 ? clamp01((v - min) / (min * 0.45)) : 1;
  const b = Number.isFinite(max) ? clamp01((max - v) / (max * 0.3)) : 1;
  return a * b;
};

const niceKm = (km: number) => {
  const p = 10 ** Math.floor(Math.log10(km));
  const n = km / p;
  return (n >= 5 ? 5 : n >= 2 ? 2 : 1) * p;
};

/** A camera: map point c appears at screen point f, at k pixels per map unit */
type Key = { c: Pt; k: number; f: Pt };
type View = Key & { s: number };
type CityLabel = { el: HTMLElement; x: number; y: number; angle: number; home: boolean; crowded: boolean };

export function createJourney(root: HTMLElement) {
  const q = <E extends Element>(sel: string) => root.querySelector<E>(sel);
  const qa = <E extends Element>(sel: string) => [...root.querySelectorAll<E>(sel)];

  const pin = q<HTMLElement>('[data-story-pin]');
  const map = q<HTMLElement>('[data-map]');
  const cam = q<SVGGElement>('[data-cam]');
  const cityG = q<SVGGElement>('[data-city]');
  const citySvg = q<SVGSVGElement>('[data-city-svg]');
  const route = q<SVGPathElement>('[data-route]');
  const routeMask = q<SVGPathElement>('[data-route-mask]');
  const traveller = q<HTMLElement>('[data-traveller]');
  const grid = q<SVGPathElement>('[data-grid]');
  const intro = q<HTMLElement>('[data-intro]');
  const frame = q<HTMLElement>('[data-frame]');
  const navWrap = q<HTMLElement>('[data-nav-bar-wrap]');
  const gridLabels = qa<HTMLElement>('[data-grid-label]');
  const labels = qa<HTMLElement>('[data-label]');
  const markers = qa<HTMLElement>('[data-marker]');
  const cards = qa<HTMLElement>('[data-card]');
  const leaders = qa<SVGGElement>('[data-leader]');
  const chrome = qa<HTMLElement | SVGElement>('[data-chrome]');
  const scaleBar = q<HTMLElement>('[data-scale-bar]');
  const scaleText = q<HTMLElement>('[data-scale-text]');
  const routeNote = q<HTMLElement>('[data-route-note]');
  const osm = q<HTMLElement>('[data-osm]');
  const region = q<HTMLElement>('[data-region]');
  const prev = q<HTMLButtonElement>('[data-story-prev]');
  const next = q<HTMLButtonElement>('[data-story-next]');
  const navBar = q<HTMLElement>('[data-nav-bar]');
  if (!pin || !map || !cam || !route || !routeMask) return () => {};
  // Hero and atlas are stacked on one stage, so a single pin carries both
  const stage = root.closest<HTMLElement>('.opening__stage') ?? pin;
  const dive = createDive(stage.querySelector<HTMLElement>('[data-hero]'));

  let streets: SVGPathElement[] = [];
  let cityLabels: CityLabel[] = [];
  const collectCity = () => {
    streets = qa<SVGPathElement>('[data-street]');
    cityLabels = qa<HTMLElement>('[data-city-label]').map((el) => ({
      el,
      x: Number(el.dataset.x),
      y: Number(el.dataset.y),
      angle: Number(el.dataset.angle),
      home: el.dataset.home === 'true',
      crowded: false,
    }));
  };

  /** Where a city label is drawn on screen, as an upright box around its rotated text */
  const cityLabelBox = (l: CityLabel, v: View): Box => {
    const o = screen(v)(NO14);
    const inner = l.el.firstElementChild as HTMLElement | null;
    const w = inner?.offsetWidth ?? 80;
    const h = inner?.offsetHeight ?? 14;
    const a = (l.angle * Math.PI) / 180;
    const bw = Math.abs(w * Math.cos(a)) + Math.abs(h * Math.sin(a));
    const bh = Math.abs(w * Math.sin(a)) + Math.abs(h * Math.cos(a));
    let cx = o[0] + l.x * UPM * v.k;
    let cy = o[1] + l.y * UPM * v.k;
    // the home label is set beside the checkpoint, along its street (see Story.css)
    if (l.home) {
      cx -= Math.cos(a) * (w / 2 + 30);
      cy -= Math.sin(a) * (w / 2 + 30);
    }
    return { x: cx - bw / 2, y: cy - bh / 2, w: bw, h: bh };
  };

  /** City labels that would collide at street level: the checkpoint's own street wins, then water, streets, districts */
  const hideCrowdedCityLabels = (v: View) => {
    const o = screen(v)(NO14);
    const rank = (l: CityLabel) => (l.home ? 0 : l.el.classList.contains('story__street-label--water') ? 1 : l.el.classList.contains('story__street-label') ? 2 : 3);
    const m = map.getBoundingClientRect();
    const taken: Box[] = [
      { x: o[0] - 26, y: o[1] - 26, w: 52, h: 52 },
      // the region name, compass and legend
      ...chrome.map((el) => {
        const r = el.getBoundingClientRect();
        return { x: r.left - m.left, y: r.top - m.top, w: r.width, h: r.height };
      }),
    ];
    [...cityLabels]
      .sort((a, b) => rank(a) - rank(b))
      .forEach((l) => {
        const r = cityLabelBox(l, v);
        const box = { x: r.x - 4, y: r.y - 4, w: r.w + 8, h: r.h + 8 };
        const hit = !l.home && taken.some((t) => box.x < t.x + t.w && box.x + box.w > t.x && box.y < t.y + t.h && box.y + box.h > t.y);
        l.crowded = hit;
        if (!hit) taken.push(box);
      });
  };
  collectCity();

  let W = 1;
  let H = 1;
  let compact = false;
  let journeyOn = false;
  let K: Key[] = [];
  let introFrame: Box = { x: 0, y: 0, w: 1, h: 1 };
  let safe: Box = { x: 0, y: 0, w: 1, h: 1 };
  let place: Placement[] = [];
  let size: { w: number; h: number }[] = [];
  let navH = 0;
  let uNow = 0;
  let active = -2;
  const interactive = cards.map(() => true);

  const mastH = () => parseFloat(getComputedStyle(root).getPropertyValue('--mast-h')) || 64;

  // ------------------------------------------------------------------ camera
  const camera = (u: number): View => {
    let i = 0;
    while (i < MOVES.length && u >= MOVES[i][1]) i++;
    if (i >= MOVES.length) {
      const last = K[K.length - 1];
      return { ...last, s: toLegacy(W / last.k) };
    }
    const e = ease(range(u, MOVES[i][0], MOVES[i][1]));
    const A = K[i];
    const B = K[i + 1];
    const k = Math.exp(lerp(Math.log(A.k), Math.log(B.k), e));
    // Keep the focus steady: when zooming in, the destination glides in at a steady screen speed;
    // when zooming out, the place we leave drifts away at a steady screen speed.
    const c: Pt =
      B.k >= A.k
        ? [B.c[0] - ((1 - e) * (B.c[0] - A.c[0]) * A.k) / k, B.c[1] - ((1 - e) * (B.c[1] - A.c[1]) * A.k) / k]
        : [A.c[0] - (e * (A.c[0] - B.c[0]) * B.k) / k, A.c[1] - (e * (A.c[1] - B.c[1]) * B.k) / k];
    const f: Pt = [lerp(A.f[0], B.f[0], e), lerp(A.f[1], B.f[1], e)];
    return { c, k, f, s: toLegacy(W / k) };
  };

  const staticView = (): View => {
    const c = project((P.cimahi.lon + P.semarang.lon) / 2, P.semarang.lat + 0.05);
    const k = W / toUnits(compact ? 96 : 140);
    return { c, k, f: [W / 2, H / 2], s: toLegacy(W / k) };
  };

  const screen =
    (v: View) =>
    (p: Pt): [number, number] => [(p[0] - v.c[0]) * v.k + v.f[0], (p[1] - v.c[1]) * v.k + v.f[1]];

  // ------------------------------------------------------------------ measure
  const measure = () => {
    W = map.clientWidth || 1;
    H = map.clientHeight || 1;
    compact = W < 700;
    const mh = mastH();
    const gutter = compact ? 12 : Math.max(24, Math.min(64, W * 0.04));
    navH = journeyOn ? (navWrap?.offsetHeight ?? 0) : 0;
    size = cards.map((c) => ({ w: c.offsetWidth, h: c.offsetHeight }));
    safe = { x: gutter, y: mh + 12, w: W - gutter * 2, h: H - navH - mh - 28 };

    if (!journeyOn) {
      K = [];
      place = [];
      return;
    }

    // The plate the atlas sits in during the intro, beside (or above) the headline
    // Phones and portrait tablets stack the plate above the headline (see Story.css)
    const stacked = compact || (W < 1024 && H > W);
    if (stacked) {
      const bottom = intro ? intro.offsetTop - 24 : H * 0.45;
      introFrame = { x: gutter, y: mh + 12, w: W - gutter * 2, h: Math.max(140, bottom - mh - 12) };
    } else {
      const x = Math.max(W * 0.5, intro ? intro.offsetLeft + intro.offsetWidth + 56 : 0);
      introFrame = { x, y: mh + 32, w: W - gutter - x, h: H - navH - 32 - (mh + 32) };
    }

    // Where each checkpoint sits on screen while its card is open
    const focus = (i: number, fx: number, fy = 0.5): Pt => {
      if (!compact) return [W * fx, mh + (H - navH - mh) * fy];
      const top = H - navH - 12 - (size[i]?.h ?? 0);
      return [W * fx, mh + (top - mh) * 0.5];
    };
    // Street level: about 5 km across a wide screen; tall screens frame closer so the plan
    // never reaches the coast or the edge of the street data
    const cityK = compact ? W / toUnits(0.42) : Math.max(W, H * 1.5) / toUnits(0.94);
    K = [
      {
        c: project(compact ? 112 : 118.6, compact ? -3.2 : -1.6),
        k: introFrame.w / toUnits(compact ? 560 : 1000),
        f: [introFrame.x + introFrame.w / 2, introFrame.y + introFrame.h / 2],
      },
      { c: CIMAHI, k: W / toUnits(compact ? 40 : 64), f: focus(0, compact ? 0.5 : 0.4) },
      // Semarang sits on the north coast: frame it high, with Central Java open below for the card
      { c: SEMARANG, k: W / toUnits(compact ? 96 : 112), f: focus(1, compact ? 0.72 : 0.58, 0.36) },
      { c: NO14, k: cityK, f: focus(2, compact ? 0.5 : W < 1024 ? 0.3 : 0.4) },
      { c: NO14, k: cityK, f: focus(3, compact ? 0.5 : W < 1024 ? 0.3 : 0.4) },
    ];

    hideCrowdedCityLabels(camera(READ[3]));
    if (compact) {
      place = cards.map(() => ({ dx: 0, dy: 0, side: 'sheet' }));
      return;
    }

    // Choose a place for every card, at the camera it is read with
    const gap = W < 1024 ? 64 : 96;
    const m = map.getBoundingClientRect();
    const furniture: Obstacle[] = chrome.map((el) => {
      const r = el.getBoundingClientRect();
      return { x: r.left - m.left, y: r.top - m.top, w: r.width, h: r.height, weight: 30 };
    });
    const obstaclesAt = (v: View, i: number) => {
      const sx = screen(v);
      const list: Obstacle[] = [...furniture];
      labels.forEach((el, j) => {
        const L = mapLabels[j];
        if (window01(v.s, L.min, L.max) < 0.4) return;
        const [x, y] = sx(project(L.lon, L.lat));
        const inner = el.firstElementChild as HTMLElement | null;
        const w = inner?.offsetWidth ?? 80;
        const h = inner?.offsetHeight ?? 16;
        list.push({ x: x - w / 2, y: y - h / 2, w, h, weight: 4 });
      });
      if (i >= 2) {
        for (const l of cityLabels) {
          if (l.crowded) continue;
          list.push({ ...cityLabelBox(l, v), weight: l.home ? 12 : 1 });
        }
      }
      markers.forEach((el) => {
        const lab = el.querySelector<HTMLElement>('.story__marker-label');
        const key = el.dataset.marker as keyof typeof P;
        if (!lab || (key === 'semarang' && v.s < 20)) return;
        const [x, y] = sx(at(key));
        const w = lab.offsetWidth;
        list.push({ x: key === 'cimahi' ? x - 22 - w : x + 22, y: y - 10, w, h: 20, weight: 20 });
      });
      return list;
    };

    place = cards.map((_, i) => {
      const v = camera(READ[i]);
      const sx = screen(v);
      const routePts: [number, number][] = [];
      const points: [number, number][] = [];
      if (i === 1) {
        const r = ROUTE.map((p) => sx(p) as Pt);
        for (let t = 0; t <= 1.0001; t += 1 / 32) routePts.push(bezier(r, t));
        points.push(sx(CIMAHI));
      }
      return placeCard({ anchor: sx(anchorOf(i)), w: size[i].w, h: size[i].h, safe, gap, route: routePts, points, obstacles: obstaclesAt(v, i) });
    });
    // 1926 and Today share a checkpoint: Today takes the best side, and 1926 opens on the same
    // side so that one card turns into the other in place.
    const v2 = camera(READ[2]);
    const same = placeCard({
      anchor: screen(v2)(NO14),
      w: size[2].w,
      h: size[2].h,
      safe,
      gap,
      obstacles: obstaclesAt(v2, 2),
      only: place[3].side,
    });
    if (same.ok) place[2] = same;
  };

  // ------------------------------------------------------------------ chapter state
  const setInteractive = (i: number, on: boolean) => {
    if (interactive[i] === on) return;
    interactive[i] = on;
    const el = cards[i];
    el.inert = !on;
    if (on) el.removeAttribute('aria-hidden');
    else el.setAttribute('aria-hidden', 'true');
  };

  const setActive = (a: number) => {
    if (a === active) return;
    active = a;
    root.dataset.active = String(a);
    if (prev) prev.disabled = a <= -1;
    if (next) next.disabled = a >= N - 1;
    qa<HTMLElement>('[data-nav]').forEach((b, i) => {
      b.dataset.state = i < a ? 'done' : i === a ? 'active' : 'next';
      if (i === a) b.setAttribute('aria-current', 'step');
      else b.removeAttribute('aria-current');
    });
  };

  // ------------------------------------------------------------------ render
  const render = (u: number) => {
    uNow = u;
    if (journeyOn && !K.length) return;
    const v = journeyOn ? camera(u) : staticView();
    const { c, k, f, s } = v;
    const sx = screen(v);
    const sU = W / k;

    cam.setAttribute('transform', `translate(${(f[0] - c[0] * k).toFixed(2)} ${(f[1] - c[1] * k).toFixed(2)}) scale(${k.toFixed(5)})`);

    // Intro: the plate opens to full bleed as the headline leaves
    if (journeyOn) {
      const open = ease(range(u, 0.05, 0.16));
      const fr = introFrame;
      const top = lerp(fr.y, 0, open);
      const left = lerp(fr.x, 0, open);
      const right = lerp(W - fr.x - fr.w, 0, open);
      const bottom = lerp(H - fr.y - fr.h, 0, open);
      map.style.clipPath = open >= 1 ? '' : `inset(${top.toFixed(1)}px ${right.toFixed(1)}px ${bottom.toFixed(1)}px ${left.toFixed(1)}px)`;
      if (frame) {
        frame.style.visibility = open >= 1 ? 'hidden' : 'visible';
        if (open < 1) {
          frame.style.transform = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px)`;
          frame.style.width = `${(W - left - right).toFixed(1)}px`;
          frame.style.height = `${(H - top - bottom).toFixed(1)}px`;
          frame.style.opacity = (1 - open).toFixed(3);
        }
      }
      if (intro) {
        const out = easeOut(range(u, 0.045, 0.12));
        intro.style.opacity = (1 - out).toFixed(3);
        intro.style.transform = `translate3d(0, ${(-48 * out).toFixed(1)}px, 0)`;
        intro.style.visibility = out >= 1 ? 'hidden' : 'visible';
      }
    }
    const chromeO = journeyOn ? range(u, 0.13, 0.19) : 1;
    chrome.forEach((el) => {
      el.style.opacity = chromeO.toFixed(3);
    });

    // Chapter for the buttons
    let a = -1;
    if (journeyOn) for (let i = 0; i < N; i++) if (u >= ACTIVE_FROM[i]) a = i;
    setActive(a);
    if (navBar && journeyOn) {
      let p = 0;
      for (let i = 0; i < N - 1; i++) p += range(u, READ[i], READ[i + 1]);
      navBar.style.transform = `scaleX(${(p / (N - 1)).toFixed(4)})`;
    }

    // Cards and leader lines
    let reading = 0;
    const vis: number[] = cards.map(() => 0);
    cards.forEach((el, i) => {
      if (!journeyOn) {
        setInteractive(i, true);
        if (leaders[i]) leaders[i].style.visibility = 'hidden';
        return;
      }
      const C = CARDS[i];
      const enter = ease(range(u, C.a + 0.01, C.a + 0.038));
      const leave = ease(range(u, C.l, C.l + 0.014));
      const o = enter * (1 - leave);
      vis[i] = o;
      reading = Math.max(reading, o);
      const sz = size[i];
      const anchor = sx(anchorOf(i));
      let x: number;
      let y: number;
      if (compact) {
        x = 12;
        y = H - navH - 12 - sz.h;
      } else {
        const pl = place[i];
        x = Math.max(safe.x, Math.min(safe.x + safe.w - sz.w, anchor[0] + pl.dx));
        y = Math.max(safe.y, Math.min(safe.y + safe.h - sz.h, anchor[1] + pl.dy));
      }
      if (o > 0.001) {
        const lift = compact ? 40 * (1 - enter) - 16 * leave : 20 * (1 - enter) - 14 * leave;
        const scale = 0.98 + 0.02 * enter;
        el.style.transform = `translate3d(${x.toFixed(1)}px, ${(y + lift).toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
        el.style.opacity = o.toFixed(3);
        el.style.visibility = 'visible';
      } else if (el.style.visibility !== 'hidden') {
        el.style.opacity = '0';
        el.style.visibility = 'hidden';
      }
      setInteractive(i, o > 0.6);

      // Leader: draws in before the card and retracts after it. 1926 hands its line straight to Today.
      const draw = ease(range(u, C.a, C.a + 0.018));
      const back = i === 2 ? (u >= CARDS[3].a + 0.018 ? 1 : 0) : ease(range(u, C.l + 0.004, C.l + 0.016));
      const lp = draw * (1 - back);
      const g = leaders[i];
      if (g) {
        if (lp <= 0.001) {
          if (g.style.visibility !== 'hidden') g.style.visibility = 'hidden';
        } else {
          const [x1, y1, x2, y2] = leader(anchor, { x, y: y + (compact ? 40 * (1 - enter) : 0), w: sz.w, h: sz.h }, compact ? 16 : 24);
          const ex = lerp(x1, x2, lp);
          const ey = lerp(y1, y2, lp);
          const dd = `M${x1.toFixed(1)},${y1.toFixed(1)}L${ex.toFixed(1)},${ey.toFixed(1)}`;
          g.style.visibility = 'visible';
          for (const path of g.querySelectorAll('path')) path.setAttribute('d', dd);
          const end = g.querySelector('circle');
          end?.setAttribute('cx', ex.toFixed(1));
          end?.setAttribute('cy', ey.toFixed(1));
          end?.setAttribute('opacity', String(clamp01(lp * 4 - 3)));
        }
      }
    });

    // Route: drawn in screen space so the dash rhythm never changes with zoom
    const r = ROUTE.map(sx);
    const d = `M${r[0][0].toFixed(1)},${r[0][1].toFixed(1)}C${r[1][0].toFixed(1)},${r[1][1].toFixed(1)} ${r[2][0].toFixed(1)},${r[2][1].toFixed(1)} ${r[3][0].toFixed(1)},${r[3][1].toFixed(1)}`;
    route.setAttribute('d', d);
    const routeO = clamp01((520 - s) / 200) * clamp01((s - 6) / 8);
    route.style.opacity = routeO.toFixed(3);
    routeMask.setAttribute('d', d);
    const p = journeyOn ? ease(range(u, ROUTE_DRAW[0], ROUTE_DRAW[1])) : 1;
    const len = route.getTotalLength();
    routeMask.style.strokeDasharray = `${(len * p).toFixed(1)} ${(len + 10).toFixed(1)}`;
    if (traveller) {
      const pt = route.getPointAtLength(len * p);
      traveller.style.transform = `translate(${pt.x.toFixed(1)}px, ${pt.y.toFixed(1)}px)`;
      traveller.style.opacity = journeyOn && p > 0.001 && p < 0.999 ? '1' : '0';
    }

    // Graticule: 5° overview, 1° regional, 1′ survey grid in the city
    const [lonA, latTop] = unproject(c[0] - f[0] / k, c[1] - f[1] / k);
    const [lonB, latBottom] = unproject(c[0] + (W - f[0]) / k, c[1] + (H - f[1]) / k);
    const step = s > 300 ? 5 : s > 12 ? 1 : s < 3 ? 1 / 60 : 0;
    let gd = '';
    let li = 0;
    const putLabel = (text: string, x: number, y: number, axis: 'x' | 'y') => {
      const el = gridLabels[li++];
      if (!el) return;
      el.textContent = text;
      el.dataset.axis = axis;
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      el.style.visibility = 'visible';
      el.style.opacity = (chromeO * (1 - 0.5 * reading)).toFixed(3);
    };
    if (step) {
      const minutes = step < 1;
      const yMin = safe.y + 56;
      const yMax = H - navH - (compact ? 40 : 120);
      for (let lon = Math.ceil(lonA / step) * step; lon <= lonB; lon += step) {
        const x = sx(project(lon, 0))[0];
        gd += `M${x.toFixed(1)},0V${H}`;
        if (x > 40 && x < W - 40) putLabel(formatCoord(lon, 0, minutes).split(' · ')[1], x, H - navH, 'x');
      }
      for (let lat = Math.ceil(latBottom / step) * step; lat <= latTop; lat += step) {
        const y = sx(project(0, lat))[1];
        gd += `M0,${y.toFixed(1)}H${W}`;
        if (y > yMin && y < yMax) putLabel(formatCoord(0, lat, minutes).split(' · ')[0], 0, y, 'y');
      }
    }
    for (; li < gridLabels.length; li++) gridLabels[li].style.visibility = 'hidden';
    grid?.setAttribute('d', gd);

    // Geographic labels, dimmed while a card is being read
    const dim = 1 - 0.6 * reading;
    labels.forEach((el, i) => {
      const L = mapLabels[i];
      const [x, y] = sx(project(L.lon, L.lat));
      const o = window01(s, L.min, L.max) * dim;
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      el.style.opacity = o.toFixed(3);
      el.style.visibility = o < 0.02 || x < -200 || x > W + 200 || y < -60 || y > H + 60 ? 'hidden' : 'visible';
    });

    // City plan: OpenStreetMap streets, faded in by zoom so they never crowd the regional view
    const spanKm = sU * KM_U;
    // Main roads of greater Semarang lead in first, then the streets around No. 14, finest last
    const cityO = journeyOn ? clamp01((90 - spanKm) / 35) : 0;
    const [ox, oy] = sx(NO14);
    if (citySvg) citySvg.style.visibility = cityO > 0.001 ? 'visible' : 'hidden';
    if (cityO > 0.001 && cityG) {
      cityG.setAttribute('transform', `translate(${ox.toFixed(2)} ${oy.toFixed(2)}) scale(${(k * UPM).toFixed(6)})`);
      streets.forEach((el) => {
        const t = el.dataset.street;
        const o =
          t === 'regional'
            ? cityO
            : t === 'major'
              ? clamp01((18 - spanKm) / 7)
              : t === 'minor'
                ? clamp01((12 - spanKm) / 4)
                : clamp01((8 - spanKm) / 3);
        el.style.opacity = o.toFixed(3);
      });
    }
    const labelO = journeyOn ? clamp01((7 - spanKm) / 2) : 0;
    cityLabels.forEach((l) => {
      const o = l.crowded ? 0 : labelO * (l.home ? 1 : 1 - 0.3 * reading);
      const x = ox + l.x * UPM * k;
      const y = oy + l.y * UPM * k;
      if (o < 0.02 || x < -200 || x > W + 200 || y < -60 || y > H + 60) {
        if (l.el.style.visibility !== 'hidden') l.el.style.visibility = 'hidden';
        return;
      }
      l.el.style.visibility = 'visible';
      l.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${l.angle}deg)`;
      l.el.style.opacity = o.toFixed(3);
    });

    // Checkpoints
    const deep = clamp01((20 - s) / 10);
    const near = clamp01((520 - s) / 200);
    markers.forEach((el) => {
      const key = el.dataset.marker as keyof typeof P;
      const [x, y] = sx(at(key));
      let o = 1;
      let state = 'next';
      let pop = 0;
      if (key === 'cimahi') {
        o = journeyOn ? range(u, 0.1, 0.16) : 1;
        state = active > 0 || !journeyOn ? 'done' : active === 0 ? 'active' : 'next';
        pop = vis[0];
      }
      if (key === 'semarang') {
        o = clamp01((s - 14) / 10) * (journeyOn ? range(u, 0.33, 0.37) : 1);
        state = active > 1 || !journeyOn ? 'done' : active === 1 ? 'active' : 'next';
        pop = vis[1];
      }
      if (key === 'no14') {
        o = journeyOn ? deep : 0;
        state = active >= 2 ? 'active' : 'next';
        el.dataset.today = String(active === 3);
        el.dataset.go = active === 2 ? '3' : '2';
        pop = Math.max(vis[2], vis[3]);
      }
      o *= near;
      el.dataset.state = state;
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${(1 + 0.22 * pop).toFixed(3)})`;
      el.style.opacity = o.toFixed(3);
      el.style.visibility = o < 0.05 || x < -60 || x > W + 60 || y < -60 || y > H + 60 ? 'hidden' : 'visible';
    });

    // Scale bar, route note and street credit
    const kmPerPx = KM_U / k;
    const target = Math.max(60, Math.min(140, W * 0.1));
    const km = niceKm(target * kmPerPx);
    if (scaleBar) scaleBar.style.width = `${(km / kmPerPx).toFixed(1)}px`;
    if (scaleText) scaleText.textContent = km < 1 ? `${Math.round(km * 1000)} m` : `${km} km`;
    if (routeNote) routeNote.style.opacity = (journeyOn ? clamp01(routeO * 2) * range(u, 0.33, 0.36) : 1).toFixed(3);
    // the credit carries a link, so it leaves the tab order whenever the streets are not drawn
    if (osm) {
      osm.style.opacity = cityO.toFixed(3);
      osm.style.visibility = cityO > 0.05 ? 'visible' : 'hidden';
    }

    if (region) {
      const name = s > 300 ? 'Indonesian Archipelago' : s > 20 ? 'West & Central Java' : 'Semarang · Chinatown';
      if (region.textContent !== name) region.textContent = name;
    }
  };

  // Dev-only hook for visual QA: document.querySelector('#story').__journeyRender(u)
  if (import.meta.env.DEV) {
    const dev = root as HTMLElement & { __journeyRender?: (u: number) => void; __journeyPlace?: () => unknown };
    dev.__journeyRender = render;
    dev.__journeyPlace = () => ({ place, size, safe, W, H });
  }

  let ro: ResizeObserver | null = null;
  const watch = () => {
    ro = new ResizeObserver(() => {
      measure();
      render(uNow);
    });
    ro.observe(map);
  };
  // The land and street data arrive in a later chunk
  const onData = () => {
    collectCity();
    measure();
    render(uNow);
  };
  root.addEventListener('journey:data', onData);

  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
  const mm = gsap.matchMedia();

  mm.add({ motion: '(prefers-reduced-motion: no-preference)', tall: '(min-height: 560px)' }, (ctx) => {
    const { motion, tall } = ctx.conditions as { motion: boolean; tall: boolean };
    // ?static in dev previews the reduced-motion layout
    const forceStatic = import.meta.env.DEV && new URLSearchParams(location.search).has('static');

    // Reduced motion, save-data or a short screen: a still map, then the cards in order
    if (!motion || !tall || saveData || forceStatic) {
      journeyOn = false;
      root.classList.remove('journey-on');
      stage.classList.remove('is-cinema');
      measure();
      render(1);
      watch();
      const onStaticClick = (e: Event) => {
        const el = (e.target as HTMLElement).closest<HTMLElement>('[data-marker]');
        const item = el && root.querySelector<HTMLElement>(`[data-card="${el.dataset.go}"]`);
        if (!item) return;
        item.setAttribute('tabindex', '-1');
        item.scrollIntoView({ block: 'center' });
      };
      root.addEventListener('click', onStaticClick);
      return () => {
        ro?.disconnect();
        root.removeEventListener('click', onStaticClick);
      };
    }

    journeyOn = true;
    root.classList.add('journey-on');
    stage.classList.add('is-cinema');
    measure();
    dive?.measure();

    // One timeline: first into the cup (p), then along the atlas (u)
    const length = () => {
      const h = window.innerHeight;
      const narrow = window.innerWidth < 700;
      return { into: dive ? h * (narrow ? 1.5 : 1.7) : 0, along: h * (narrow ? 6 : 7) };
    };
    let share = length().into / (length().into + length().along);
    const proxy = { t: 0 };
    const frameAt = (t: number) => {
      const p = share ? clamp01(t / share) : 1;
      render(clamp01((t - share) / (1 - share)));
      // the atlas arrives only once the coffee has filled the screen
      const arrive = easeOut(range(p, 0.76, 1));
      map.style.opacity = arrive.toFixed(3);
      if (navWrap) {
        navWrap.style.opacity = arrive.toFixed(3);
        navWrap.inert = p < 0.9;
      }
      if (intro && p < 1) {
        const words = easeOut(range(p, 0.74, 0.95));
        intro.style.opacity = words.toFixed(3);
        intro.style.visibility = words <= 0 ? 'hidden' : 'visible';
        intro.style.transform = `translate3d(0, ${(28 * (1 - words)).toFixed(1)}px, 0)`;
      }
      dive?.render(p);
    };
    frameAt(0);
    watch();
    // Dev-only: draw any frame of the whole timeline for visual QA
    if (import.meta.env.DEV) (root as HTMLElement & { __opening?: unknown }).__opening = { frameAt, share: () => share };

    const tween = gsap.to(proxy, {
      t: 1,
      ease: 'none',
      onUpdate: () => frameAt(proxy.t),
      scrollTrigger: {
        trigger: stage,
        pin: true,
        start: 'top top',
        end: () => `+=${Math.round(length().into + length().along)}`,
        scrub: 0.6,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onRefresh: () => {
          const l = length();
          share = l.into / (l.into + l.along);
          requestAnimationFrame(() => {
            measure();
            dive?.measure();
            frameAt(proxy.t);
          });
        },
      },
    });

    /** Scroll position that shows the atlas at u */
    const scrollAt = (u: number) => {
      const st = tween.scrollTrigger!;
      return st.start + (st.end - st.start) * (share + (1 - share) * u);
    };
    // "Our Story" links land on the headline, past the cup
    const anchor = root as HTMLElement & { scrollTarget?: () => number };
    anchor.scrollTarget = () => scrollAt(0) + 1;

    // Dev-only: lets visual QA scroll to an exact u
    if (import.meta.env.DEV) (root as HTMLElement & { __journeyST?: unknown }).__journeyST = tween.scrollTrigger;

    const goTo = (chapter: number) => {
      const st = tween.scrollTrigger;
      if (!st) return;
      const u = chapter < 0 ? 0 : READ[Math.min(N - 1, chapter)];
      window.scrollTo({ top: scrollAt(u), behavior: 'smooth' });
    };
    const onClick = (e: Event) => {
      const el = (e.target as HTMLElement).closest<HTMLElement>('[data-go]');
      if (!el) return;
      e.preventDefault();
      const go = el.dataset.go;
      if (go === 'prev') goTo(active - 1);
      else if (go === 'next') goTo(active + 1);
      else goTo(Number(go));
    };
    root.addEventListener('click', onClick);

    return () => {
      root.removeEventListener('click', onClick);
      root.classList.remove('journey-on');
      stage.classList.remove('is-cinema');
      delete anchor.scrollTarget;
      dive?.reset();
      map.style.opacity = '';
      if (navWrap) {
        navWrap.style.opacity = '';
        navWrap.inert = false;
      }
      map.style.clipPath = '';
      if (intro) intro.style.cssText = '';
      if (frame) frame.style.cssText = '';
      cards.forEach((el, i) => {
        el.style.cssText = '';
        setInteractive(i, true);
      });
      leaders.forEach((l) => (l.style.visibility = 'hidden'));
      ro?.disconnect();
      journeyOn = false;
    };
  });

  document.fonts?.ready.then(() => ScrollTrigger.refresh());

  return () => {
    mm.revert();
    ro?.disconnect();
    root.removeEventListener('journey:data', onData);
  };
}
