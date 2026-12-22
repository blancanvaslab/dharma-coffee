/**
 * One place for the packaging images used by the coffee showcase.
 *
 * Every entry below is a CONCEPT MOCKUP made for client preview. None of them is a real
 * Dharma product. To swap in genuine photography:
 *   1. put the client's cut-out photos in src/assets/packs/,
 *   2. point `src` / `srcLarge` here at them,
 *   3. set `status: 'photo'` (this hides the concept notice and the typeset product name).
 * `npm run check:release` fails while any entry is still a concept.
 */
import geometry from '../assets/concept-packs/geometry.json';
import arabica from '../assets/concept-packs/arabica-760.webp';
import arabicaLarge from '../assets/concept-packs/arabica-1400.webp';
import robusta from '../assets/concept-packs/robusta-760.webp';
import robustaLarge from '../assets/concept-packs/robusta-1400.webp';
import special from '../assets/concept-packs/special-760.webp';
import specialLarge from '../assets/concept-packs/special-1400.webp';

type Colour = 'green' | 'cream' | 'olive';
export type Theme = { field: Colour; ink: Colour; accent: Colour };

export type Pack = {
  status: 'concept' | 'photo';
  src: string;
  srcLarge: string;
  width: number;
  height: number;
  /** Colours of the section while this category is shown: ground, type, dial needle */
  theme: Theme;
  /** Colour of the typeset product name */
  ink: 'green' | 'cream';
  alt: string;
};

const size = { width: geometry.width, height: geometry.height };

export const packs: Record<string, Pack> = {
  arabica: {
    status: 'concept', src: arabica, srcLarge: arabicaLarge, ...size, ink: 'green',
    theme: { field: 'olive', ink: 'cream', accent: 'cream' },
    alt: 'Concept packaging, front view: cream Arabica coffee bag with a coffee branch engraving',
  },
  robusta: {
    status: 'concept', src: robusta, srcLarge: robustaLarge, ...size, ink: 'cream',
    theme: { field: 'cream', ink: 'green', accent: 'green' },
    alt: 'Concept packaging, front view: olive Robusta coffee bag with a coffee bean engraving',
  },
  special: {
    status: 'concept', src: special, srcLarge: specialLarge, ...size, ink: 'cream',
    theme: { field: 'cream', ink: 'green', accent: 'olive' },
    alt: 'Concept packaging, front view: dark green Special coffee bag with a drum roaster engraving',
  },
};

const pct = (n: number) => `${n * 100}%`;

/** Where the product name sits on the front panel */
export const nameBox = {
  left: pct(geometry.name.left),
  top: pct(geometry.name.top),
  width: pct(geometry.name.width),
  height: pct(geometry.name.height),
};
