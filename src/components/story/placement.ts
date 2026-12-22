/**
 * Where a story card sits next to its checkpoint. Pure geometry, in screen pixels.
 * Every candidate position (beside, above, below, diagonal) is scored against the safe area,
 * the checkpoint itself, the drawn route, other checkpoints, labels and the map furniture.
 * The cheapest one wins. It runs on resize, never per frame.
 */
export type Box = { x: number; y: number; w: number; h: number };
export type Obstacle = Box & { weight: number };
export type Placement = { dx: number; dy: number; side: string; ok?: boolean };

const overlap = (a: Box, b: Box) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

const grow = (b: Box, m: number): Box => ({ x: b.x - m, y: b.y - m, w: b.w + m * 2, h: b.h + m * 2 });

export function placeCard(opts: {
  anchor: [number, number];
  w: number;
  h: number;
  safe: Box;
  gap: number;
  route?: [number, number][];
  points?: [number, number][];
  obstacles?: Obstacle[];
  prefer?: 'right' | 'left';
  /** Only try this side */
  only?: string;
}): Placement {
  const { anchor, w, h, safe, gap } = opts;
  const [ax, ay] = anchor;
  const d = gap * 0.72;
  const lean = opts.prefer === 'left' ? -1 : 1;
  // [name, left, top, preference cost]
  const candidates: [string, number, number, number][] = [
    ['right', ax + gap, ay - h / 2, 0],
    ['right-up', ax + gap, ay - h + 48, 30],
    ['right-down', ax + gap, ay - 48, 30],
    ['left', ax - gap - w, ay - h / 2, 90],
    ['left-up', ax - gap - w, ay - h + 48, 110],
    ['left-down', ax - gap - w, ay - 48, 110],
    ['above-right', ax + d, ay - d - h, 140],
    ['below-right', ax + d, ay + d, 140],
    ['above-left', ax - d - w, ay - d - h, 180],
    ['below-left', ax - d - w, ay + d, 180],
    ['above', ax - w / 2, ay - gap - h, 220],
    ['below', ax - w / 2, ay + gap, 220],
  ];
  if (lean < 0) for (const c of candidates) c[3] = c[0].startsWith('left') ? c[3] - 90 : c[0].startsWith('right') ? c[3] + 90 : c[3];

  let best: Placement & { cost: number } = { dx: gap, dy: -h / 2, side: 'right', cost: Infinity, ok: false };
  for (const [side, x, y, pref] of candidates) {
    if (opts.only && side !== opts.only) continue;
    const box = { x, y, w, h };
    let cost = pref;
    // Leaving the safe area is almost never acceptable
    const out =
      Math.max(0, safe.x - x) + Math.max(0, x + w - (safe.x + safe.w)) + Math.max(0, safe.y - y) + Math.max(0, y + h - (safe.y + safe.h));
    cost += out * 3000;
    // Never cover the checkpoint
    const hit = grow(box, 26);
    const covers = ax > hit.x && ax < hit.x + hit.w && ay > hit.y && ay < hit.y + hit.h;
    if (covers) cost += 1e7;
    const pad = grow(box, 14);
    for (const [px, py] of opts.route ?? []) if (px > pad.x && px < pad.x + pad.w && py > pad.y && py < pad.y + pad.h) cost += 900;
    for (const [px, py] of opts.points ?? []) if (px > pad.x && px < pad.x + pad.w && py > pad.y && py < pad.y + pad.h) cost += 6000;
    for (const o of opts.obstacles ?? []) cost += overlap(pad, o) * o.weight;
    if (cost < best.cost) best = { dx: x - ax, dy: y - ay, side, cost, ok: !covers && out < 2 };
  }
  return { dx: best.dx, dy: best.dy, side: best.side, ok: best.ok };
}

/** The leader line: from just outside the checkpoint to the nearest point of the card */
export function leader(anchor: [number, number], card: Box, r = 18): [number, number, number, number] {
  const [ax, ay] = anchor;
  const tx = Math.max(card.x, Math.min(ax, card.x + card.w));
  const ty = Math.max(card.y, Math.min(ay, card.y + card.h));
  const dx = tx - ax;
  const dy = ty - ay;
  const len = Math.hypot(dx, dy) || 1;
  const k = Math.min(r, len) / len;
  return [ax + dx * k, ay + dy * k, tx, ty];
}
