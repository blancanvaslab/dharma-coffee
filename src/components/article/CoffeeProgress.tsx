import { useEffect, useId, useRef, useState } from 'react';
import type { RefObject } from 'react';

const QUARTERS = ['Just started', 'About a quarter read', 'About half read', 'About three quarters read', 'Finished'];

/**
 * A glass of coffee that empties as the article is read, measured on the article body alone.
 * The level moves with the scroll; the value for screen readers changes only every quarter.
 * On wider paper it stands in the right margin. On a phone it stands in the masthead beside the
 * wordmark, only while the story is being read, so it never lies on the words.
 */
export default function CoffeeProgress({ body }: { body: RefObject<HTMLElement | null> }) {
  const el = useRef<HTMLDivElement>(null);
  const [quarter, setQuarter] = useState(0);
  const clip = useId();

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      if (!body.current || !el.current) return;
      const r = body.current.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (window.innerHeight * 0.6 - r.top) / r.height));
      el.current.style.setProperty('--read', p.toFixed(4));
      el.current.toggleAttribute('data-reading', r.top < window.innerHeight * 0.35 && r.bottom > window.innerHeight * 0.4);
      setQuarter(p > 0.985 ? 4 : Math.floor(p * 4));
    };
    const queue = () => {
      raf ||= requestAnimationFrame(update);
    };
    update();
    const ro = new ResizeObserver(queue);
    ro.observe(body.current!);
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('scroll', queue);
      window.removeEventListener('resize', queue);
    };
  }, [body]);

  return (
    <div
      ref={el}
      className="sip"
      role="progressbar"
      aria-label="Reading progress"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={quarter * 25}
      aria-valuetext={QUARTERS[quarter]}
    >
      <svg className="sip__glass" viewBox="0 0 40 46" aria-hidden="true" focusable="false">
        <clipPath id={clip}>
          <path d="M5.6 7h28.8l-3.2 31.5H8.8z" />
        </clipPath>
        <g clipPath={`url(#${clip})`}>
          <rect className="sip__coffee" x="4" y="8.5" width="32" height="32" />
        </g>
        <path className="sip__line" d="M3 2.5h34L32.6 43H7.4z" />
      </svg>
    </div>
  );
}
