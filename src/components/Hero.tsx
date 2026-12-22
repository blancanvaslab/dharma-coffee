import Arrow from './Arrow';
import { useEffect, useLayoutEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { hero } from '../content';
import cup900 from '../assets/hero/cup-900.webp';
import cup1600 from '../assets/hero/cup-1600.webp';
import cup2600 from '../assets/hero/cup-2600.webp';
import './Hero.css';

/**
 * A Cup Through Time. One cup of coffee, seen from above, with the headline set around its
 * circle. With motion, scrolling goes into the coffee and comes out in the atlas
 * (story/dive.ts). The photograph is a campaign illustration, not Dharma's own tableware.
 */
export default function Hero() {
  const root = useRef<HTMLElement>(null);

  // Entrance, about one second. Everything is visible without it.
  useLayoutEffect(() => {
    if (window.scrollY > 40 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = gsap.context(() => {
      gsap
        .timeline({ defaults: { ease: 'power3.out' } })
        .from('[data-cup-in]', { scale: 0.95, autoAlpha: 0, duration: 0.9 }, 0)
        .from('[data-hero-in]', { yPercent: 112, duration: 0.85, stagger: 0.1 }, 0.1)
        .from('[data-hero-foot] > *', { y: 12, autoAlpha: 0, duration: 0.5, stagger: 0.08 }, 0.55);
    }, root);
    return () => ctx.revert();
  }, []);

  // The cup leans a little toward the pointer (mouse and trackpad only)
  useEffect(() => {
    const el = root.current;
    const tilt = el?.querySelector<HTMLElement>('[data-tilt]');
    if (!el || !tilt) return;
    const mm = gsap.matchMedia();
    mm.add('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)', () => {
      const to = (prop: string) => gsap.quickTo(tilt, prop, { duration: 0.9, ease: 'power3.out' });
      const x = to('x');
      const y = to('y');
      const r = to('rotation');
      const rest = () => {
        x(0);
        y(0);
        r(0);
      };
      const move = (e: PointerEvent) => {
        // settles flat as soon as the scroll starts to take the cup
        const k = Math.max(0, 1 - Number(el.dataset.p ?? 0) * 8);
        const dx = (e.clientX / window.innerWidth) * 2 - 1;
        const dy = (e.clientY / window.innerHeight) * 2 - 1;
        x(dx * 9 * k);
        y(dy * 7 * k);
        r(dx * 1.2 * k);
      };
      window.addEventListener('pointermove', move, { passive: true });
      document.documentElement.addEventListener('pointerleave', rest);
      return () => {
        window.removeEventListener('pointermove', move);
        document.documentElement.removeEventListener('pointerleave', rest);
      };
    });
    return () => mm.revert();
  }, []);

  return (
    <section ref={root} id="top" className="hero" aria-labelledby="hero-title" data-hero>
      <div className="hero__cup" data-cup>
        <div className="hero__tilt" data-tilt>
          <img
            data-cup-in
            src={cup1600}
            srcSet={`${cup900} 900w, ${cup1600} 1600w, ${cup2600} 2600w`}
            // larger than it is drawn at rest, so there is detail to spare for the zoom
            sizes="(max-width: 699px) 150vw, 80vw"
            width={1600}
            height={1600}
            alt="A cup of black coffee on its saucer, seen from above."
            fetchPriority="high"
            decoding="async"
          />
        </div>
      </div>

      <h1 id="hero-title" className="hero__title">
        <span className="hero__word hero__word--a" data-hero-a>
          <span className="hero__mask">
            <span data-hero-in>{hero.titleBold}</span>
          </span>
        </span>{' '}
        <span className="hero__word hero__word--b" data-hero-b>
          <span className="hero__mask">
            <em data-hero-in>{hero.titleItalic}</em>
          </span>
        </span>
      </h1>

      <div className="hero__foot" data-hero-foot>
        <p className="hero__lede">
          {hero.lines[0]} <br />
          {hero.lines[1]}
        </p>
        <a className="cta hero__explore" href="/#story">
          {hero.explore} <Arrow to="down" />
        </a>
      </div>

      <div className="hero__dive" data-dive aria-hidden="true" />
    </section>
  );
}
