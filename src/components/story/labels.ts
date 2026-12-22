/**
 * Geographic labels on the atlas. Names are standard English geographic names; positions sit
 * inside the feature they name. `min` / `max` are the visible map widths (map units, 1000 =
 * the whole archipelago) between which the label shows.
 */
export type MapLabel = {
  text: string;
  lon: number;
  lat: number;
  kind: 'land' | 'sea' | 'city';
  min: number;
  max: number;
};

export const mapLabels: MapLabel[] = [
  { text: 'Sumatra', lon: 101.4, lat: -0.4, kind: 'land', min: 280, max: Infinity },
  { text: 'Borneo', lon: 113.8, lat: 0.6, kind: 'land', min: 280, max: Infinity },
  { text: 'Sulawesi', lon: 120.2, lat: -2.1, kind: 'land', min: 280, max: Infinity },
  { text: 'New Guinea', lon: 138.4, lat: -4.4, kind: 'land', min: 280, max: Infinity },
  { text: 'Java', lon: 110.6, lat: -7.45, kind: 'land', min: 280, max: Infinity },
  { text: 'Java', lon: 108.9, lat: -7.3, kind: 'land', min: 24, max: 260 },
  { text: 'South China Sea', lon: 110.5, lat: 5.2, kind: 'sea', min: 280, max: Infinity },
  { text: 'Celebes Sea', lon: 122.6, lat: 3.6, kind: 'sea', min: 280, max: Infinity },
  { text: 'Banda Sea', lon: 127.6, lat: -5.9, kind: 'sea', min: 280, max: Infinity },
  { text: 'Java Sea', lon: 111.2, lat: -5.2, kind: 'sea', min: 24, max: Infinity },
  { text: 'Indian Ocean', lon: 107.2, lat: -9.9, kind: 'sea', min: 280, max: Infinity },
  { text: 'Indian Ocean', lon: 108.3, lat: -8.35, kind: 'sea', min: 24, max: 260 },
  { text: 'Bandung', lon: 107.6098, lat: -6.9147, kind: 'city', min: 20, max: 160 },
];
