import { useEffect, useRef } from 'react';
import type { Article } from '../../journal';
import type { Img } from '../../journal';

/**
 * The cover photograph. It is laid out at the full width of the paper and masked to part of it; the first
 * scroll opens the mask, like a spread being unfolded. Only `clip-path` changes, so nothing reflows and the
 * picture is never stretched. Without scripts or with reduced motion it stays a neat inset photograph.
 */
export default function CoverSpread({ a, img }: { a: Article; img: Img }) {
  const el = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const cover = el.current!;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0;
    let end = 1;
    let last = -1;
    const paint = () => {
      raf = 0;
      const p = Math.min(1, Math.max(0, window.scrollY / end));
      if (p === last) return;
      last = p;
      cover.style.setProperty('--open', (p * (2 - p)).toFixed(4));
    };
    const measure = () => {
      // fully open by the time the photograph nears the top of the window
      const top = cover.getBoundingClientRect().top + window.scrollY;
      end = Math.min(420, Math.max(180, top - window.innerHeight * 0.14));
      last = -1;
      paint();
    };
    const onScroll = () => {
      raf ||= requestAnimationFrame(paint);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(document.body);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  return (
    <figure className="cover" data-shape={a.coverShape ?? 'landscape'}>
      <div className="cover__photo" ref={el}>
        <img src={img.src} srcSet={img.srcSet} sizes="(min-width: 1280px) 1200px, 100vw" alt={a.imageAlt ?? ''} fetchPriority="high" style={{ objectPosition: a.coverFocus }} />
      </div>
      {a.coverCredit && <figcaption>{a.coverCredit}</figcaption>}
    </figure>
  );
}
