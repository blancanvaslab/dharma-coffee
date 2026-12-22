import Arrow from './Arrow';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { flushSync } from 'react-dom';
import { gsap } from 'gsap';
import { coffee, contact } from '../content';
import { packs } from '../data/packaging';
import Catalog from './coffee/Catalog';
import ProductStage from './coffee/ProductStage';
import RotarySelector from './coffee/RotarySelector';
import './Coffee.css';

const pad = (n: number) => String(n).padStart(2, '0');
const reduce = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const token = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim();

/**
 * 04 / Coffee: the coffee selector.
 * One bag in the middle, standing on a tuning dial that carries every coffee of the collection.
 * The collection's identity is on the left, the chosen coffee on the right. Each category brings
 * its own colours (data/packaging.ts → theme). The complete list lives in the catalogue overlay.
 */
export default function Coffee() {
  // `active` is the category asked for; `view` is the one on stage, which trails it by a beat
  const [active, setActive] = useState(0);
  const [view, setView] = useState({ collection: 0, start: 0, key: 0 });
  const [bean, setBean] = useState(0);
  const [catalog, setCatalog] = useState(false);
  const section = useRef<HTMLElement>(null);
  const tabs = useRef<Array<HTMLButtonElement | null>>([]);
  const underline = useRef<HTMLSpanElement>(null);
  const change = useRef<gsap.core.Timeline | null>(null);

  const c = coffee.collections[view.collection];
  const theme = packs[c.id].theme;
  const name = c.beans[bean].name;
  const ask = `${contact.whatsappUrl}?text=${encodeURIComponent(`Hello Dharma, I would like to ask about ${name}.`)}`;

  /**
   * One sequence for a change of category. Type leaves, the ground changes colour while nothing is
   * set on it, then the new category arrives: no moment has half-mixed type on a half-mixed ground.
   * A newer choice kills the running sequence and starts from wherever things are.
   */
  const show = (collection: number, start = 0) => {
    setActive(collection);
    const swap = () => {
      setView((v) => ({ collection, start, key: v.key + 1 }));
      setBean(start);
    };
    const el = section.current;
    const interrupted = change.current?.isActive() ?? false;
    change.current?.kill();
    if (!el) return swap();
    const q = gsap.utils.selector(el);
    const all = q('[data-head], [data-ink], [data-bag], .coffee__digit');
    if (reduce() || (collection === view.collection && !interrupted)) {
      gsap.set([el, ...all], { clearProps: 'opacity,visibility,transform,backgroundColor' });
      return swap();
    }
    const next = packs[coffee.collections[collection].id].theme;
    const repaint = next.field !== theme.field;
    const out = repaint ? q('[data-head], [data-ink]') : q('[data-ink]');
    // pin the present colour before React changes the theme underneath it
    gsap.set(el, { backgroundColor: getComputedStyle(el).backgroundColor });
    const tl = gsap.timeline({ defaults: { overwrite: 'auto' } });
    change.current = tl;
    tl.to(out, { opacity: 0, duration: 0.2, ease: 'power1.in' }, 0)
      .to(q('.coffee__digit'), { yPercent: -115, duration: 0.26, stagger: 0.04, ease: 'power2.in' }, 0)
      .to(q('[data-bag]'), { opacity: 0, x: -36, duration: 0.26, ease: 'power2.in' }, 0)
      .to(el, { backgroundColor: token(next.field), duration: 0.65, ease: 'power1.inOut' }, 0.08)
      .add(() => void flushSync(swap), 0.32)
      .fromTo(q('[data-bag]'), { x: 40 }, { x: 0, opacity: 1, duration: 0.55, ease: 'power3.out', immediateRender: false }, 0.36)
      .fromTo(q('.coffee__digit'), { yPercent: 115 }, { yPercent: 0, duration: 0.5, stagger: 0.06, ease: 'power3.out', immediateRender: false }, 0.42)
      .to(all.filter((node) => !node.matches('[data-bag], .coffee__digit')), { opacity: 1, duration: 0.35, ease: 'power1.out' }, 0.46)
      .set([el, ...all], { clearProps: 'opacity,transform,backgroundColor' });
  };

  useEffect(() => () => void change.current?.kill(), []);

  // The underline travels to the chosen name
  useLayoutEffect(() => {
    const move = () => {
      const tab = tabs.current[active];
      const line = underline.current;
      if (!tab || !line) return;
      line.style.width = `${tab.offsetWidth}px`;
      line.style.transform = `translateX(${tab.offsetLeft}px)`;
    };
    move();
    const ro = new ResizeObserver(move);
    tabs.current.forEach((t) => t && ro.observe(t));
    return () => ro.disconnect();
  }, [active]);

  // Arrow keys move between tabs (WAI-ARIA tabs pattern, automatic activation)
  const onKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    const n = coffee.collections.length;
    let next = -1;
    if (e.key === 'ArrowRight') next = (active + 1) % n;
    if (e.key === 'ArrowLeft') next = (active - 1 + n) % n;
    if (e.key === 'Home') next = 0;
    if (e.key === 'End') next = n - 1;
    if (next < 0) return;
    e.preventDefault();
    show(next);
    tabs.current[next]?.focus();
  };

  return (
    <section
      ref={section}
      id="coffee"
      className={`coffee${theme.field === 'cream' ? '' : ' on-dark'}`}
      style={{ '--field': `var(--${theme.field})`, '--ink': `var(--${theme.ink})`, '--accent': `var(--${theme.accent})` } as React.CSSProperties}
      aria-labelledby="coffee-title"
    >
      <div className="coffee__head" data-head>
        <h2 id="coffee-title" className="chapter-title coffee__title" data-reveal>
          What’s in <em>the cup?</em>
        </h2>
        <div className="coffee__tabs" role="tablist" aria-label="Coffee collections">
          {coffee.collections.map((col, i) => (
            <button
              key={col.id}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              id={`coffee-tab-${col.id}`}
              type="button"
              role="tab"
              className="coffee__tab"
              aria-selected={i === active}
              aria-controls="coffee-panel"
              tabIndex={i === active ? 0 : -1}
              onClick={() => i !== active && show(i)}
              onKeyDown={onKey}
            >
              {col.title.replace('The ', '')}
            </button>
          ))}
          <span ref={underline} className="coffee__underline" aria-hidden="true" />
        </div>
      </div>

      <div id="coffee-panel" className="coffee__panel" role="tabpanel" aria-labelledby={`coffee-tab-${c.id}`}>
        <div className="coffee__identity">
          <p className="coffee__big">
            <span className="sr-only">{c.beans.length} coffees</span>
            {[...pad(c.beans.length)].map((digit, i) => (
              <span key={i} className="coffee__digit" aria-hidden="true">
                {digit}
              </span>
            ))}
          </p>
          <h3 className="coffee__collection" data-ink>
            {c.title} <em>{c.titleItalic}</em>
          </h3>
        </div>

        <button type="button" className="cta-circle coffee__all" aria-haspopup="dialog" data-ink onClick={() => setCatalog(true)}>
          Explore All
          <span className="cta-circle__ring">
            <Arrow to="right" />
          </span>
        </button>

        <ProductStage collection={c.id} name={name} />

        <p className="coffee__name" aria-live="polite" data-ink>
          <span key={name}>{name}</span>
        </p>

        <a className="cta coffee__ask" href={ask} target="_blank" rel="noopener noreferrer" data-ink>
          Ask about this coffee
          <span className="sr-only"> on WhatsApp (opens in a new tab)</span>
          <Arrow to="out" />
        </a>

        <div className="coffee__dial" data-ink>
          <RotarySelector
            key={view.key}
            names={c.beans.map((b) => b.name)}
            label={`${c.title} ${c.titleItalic}`}
            start={view.start}
            intro={view.key === 0}
            onSettle={setBean}
          />
        </div>
      </div>

      {packs[c.id].status === 'concept' && (
        <p className="coffee__notice" data-ink>
          Preview: concept packaging, not the current product.
        </p>
      )}

      <Catalog
        open={catalog}
        onClose={() => setCatalog(false)}
        onPick={(collection, picked) => {
          setCatalog(false);
          show(collection, picked);
        }}
      />
    </section>
  );
}
