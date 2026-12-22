import { atlas } from '../../data/atlas';

/** Map units: the atlas is 1000 units wide (94°E – 142°E), Web Mercator. */
const R = Math.PI / 180;

export type Pt = readonly [number, number];

export const project = (lon: number, lat: number): Pt => [
  atlas.scale * lon * R + atlas.tx,
  atlas.ty - atlas.scale * Math.log(Math.tan(Math.PI / 4 + (lat * R) / 2)),
];

export const unproject = (x: number, y: number): Pt => [
  (x - atlas.tx) / (atlas.scale * R),
  (2 * Math.atan(Math.exp((atlas.ty - y) / atlas.scale)) - Math.PI / 2) / R,
];

/** Kilometres covered by one map unit at a given latitude (Mercator is locally isotropic). */
export const kmPerUnit = (lat: number) => (111.32 * Math.cos(lat * R)) / (atlas.scale * R);

/** 6°58′S · 110°25′E */
export const formatCoord = (lon: number, lat: number, minutes = true) => {
  const part = (v: number, pos: string, neg: string) => {
    const a = Math.abs(v);
    const d = Math.floor(a);
    const m = Math.round((a - d) * 60);
    const [dd, mm] = m === 60 ? [d + 1, 0] : [d, m];
    return minutes ? `${dd}°${String(mm).padStart(2, '0')}′${v < 0 ? neg : pos}` : `${dd}°${v < 0 ? neg : pos}`;
  };
  return `${part(lat, 'N', 'S')} · ${part(lon, 'E', 'W')}`;
};

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const easeInOut = (t: number) => 0.5 - Math.cos(Math.PI * t) / 2;
