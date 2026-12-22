import geometry from '../../assets/hero/geometry.json';
import { clamp01, lerp } from './geo';

/*
 * A Cup Through Time: the hero's half of the opening timeline, p from 0 to 1.
 *   0.00–0.14  the supporting copy leaves
 *   0.00–0.42  the headline parts and the coffee surface glides to the centre of the screen
 *   0.04–0.68  the cup grows around the centre of the coffee
 *   0.42–0.74  a green circle opens inside the liquid until it covers every corner
 *   0.74–1.00  the hero is gone; the atlas, on the same green, arrives underneath
 * render(p) is pure, so scrolling back plays it in reverse.
 */
const range = (v: number, a: number, b: number) => clamp01((v - a) / (b - a));
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function createDive(hero: HTMLElement | null) {
  if (!hero) return null;
  const q = (sel: string) => hero.querySelector<HTMLElement>(sel)!;
  const cup = q('[data-cup]');
  const left = q('[data-hero-a]');
  const right = q('[data-hero-b]');
  const foot = q('[data-hero-foot]');
  const veil = q('[data-dive]');

  let W = 1;
  let H = 1;
  let size = 1;
  let x = 0;
  let y = 0;
  let max = 2.5;

  // offset* ignores transforms, so this reads the resting layout at any point of the scroll
  const measure = () => {
    W = hero.clientWidth || 1;
    H = hero.clientHeight || 1;
    size = cup.offsetWidth || 1;
    x = cup.offsetLeft + geometry.liquid[0] * size;
    y = cup.offsetTop + geometry.liquid[1] * size;
    cup.style.transformOrigin = `${geometry.liquid[0] * 100}% ${geometry.liquid[1] * 100}%`;
    // grow until the coffee nearly fills the short side, within what the photograph can hold
    max = Math.max(1.6, Math.min(3, (0.88 * Math.min(W, H)) / (2 * geometry.liquidRadius * size)));
  };

  const render = (p: number) => {
    const away = p >= 0.745;
    hero.style.visibility = away ? 'hidden' : 'visible';
    hero.dataset.p = p.toFixed(3);
    if (away) {
      // children that set their own visibility would show through a hidden parent
      veil.style.visibility = foot.style.visibility = 'hidden';
      return;
    }

    const glide = ease(range(p, 0, 0.42));
    const scale = Math.exp(Math.log(max) * ease(range(p, 0.03, 0.68)));
    const tx = (W / 2 - x) * glide;
    const ty = (H / 2 - y) * glide;
    cup.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;

    const part = ease(range(p, 0, 0.4));
    const gone = 1 - range(p, 0.1, 0.32);
    left.style.setProperty('--shift', `${(-part * W * 0.3).toFixed(1)}px`);
    right.style.setProperty('--shift', `${(part * W * 0.3).toFixed(1)}px`);
    left.style.opacity = right.style.opacity = gone.toFixed(3);

    const out = range(p, 0, 0.14);
    foot.style.opacity = (1 - out).toFixed(3);
    foot.style.transform = `translate3d(0, ${(24 * out).toFixed(1)}px, 0)`;
    foot.style.visibility = out >= 1 ? 'hidden' : '';

    // the veil starts as a disc inside the liquid and opens until it clears the far corner
    const open = range(p, 0.42, 0.74);
    if (open <= 0) {
      veil.style.visibility = 'hidden';
      return;
    }
    const cx = x + tx;
    const cy = y + ty;
    const from = geometry.liquidRadius * size * scale * 0.3;
    const to = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) + 4;
    veil.style.visibility = 'visible';
    veil.style.opacity = range(p, 0.42, 0.54).toFixed(3);
    veil.style.clipPath = `circle(${lerp(from, to, ease(open)).toFixed(1)}px at ${cx.toFixed(1)}px ${cy.toFixed(1)}px)`;
  };

  const reset = () => {
    [hero, cup, foot, veil, left, right].forEach((el) => el.removeAttribute('style'));
  };

  return { measure, render, reset };
}
