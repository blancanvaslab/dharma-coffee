import Arrow from './Arrow';
import { useCallback, useEffect, useRef, useState } from 'react';
import { brand, contact, nav } from '../content';
import { navigate, pushHash, scrollToId } from '../router';
import './Masthead.css';

const left = nav.filter((n) => n.id === 'story' || n.id === 'roastery' || n.id === 'coffee');
const rightLinks = nav.filter((n) => n.id === 'journal');
const visitLink = nav.find((n) => n.id === 'visit');

function Ticket({ compact = false }: { compact?: boolean }) {
  if (!visitLink) return null;
  return (
    <a className={`ticket${compact ? ' ticket--compact' : ''}`} href={`/#${visitLink.id}`}>
      <span className="ticket__body">{compact ? 'Visit' : visitLink.label}</span>
      <span className="ticket__stub" aria-hidden="true">
        No.14
      </span>
    </a>
  );
}

export default function Masthead() {
  const [compact, setCompact] = useState(false);
  const [open, setOpen] = useState(false);
  const menuBtn = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setCompact(window.scrollY > 48);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const restoreFocus = useRef(false);
  const close = useCallback((restore = true) => {
    restoreFocus.current = restore;
    setOpen(false);
  }, []);

  const pendingTarget = useRef<string | null>(null);

  // After the index closes: return focus, or travel to the chosen chapter
  useEffect(() => {
    if (open) return;
    if (pendingTarget.current) {
      const id = pendingTarget.current;
      pendingTarget.current = null;
      // On the home page glide to the chapter; from a journal page, go home and land on it
      if (scrollToId(id)) pushHash(id);
      else navigate(`/#${id}`);
    } else if (restoreFocus.current) {
      restoreFocus.current = false;
      menuBtn.current?.focus();
    }
  }, [open]);

  // Focus containment, Escape, scroll lock
  useEffect(() => {
    if (!open) return;
    const el = panel.current;
    const first = el?.querySelector<HTMLElement>('[data-autofocus]');
    first?.focus();
    document.documentElement.style.overflow = 'hidden';

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        close();
        return;
      }
      if (e.key !== 'Tab' || !el) return;
      const items = [...el.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')];
      const a = items[0];
      const z = items[items.length - 1];
      if (e.shiftKey && document.activeElement === a) {
        e.preventDefault();
        z.focus();
      } else if (!e.shiftKey && document.activeElement === z) {
        e.preventDefault();
        a.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.documentElement.style.overflow = '';
    };
  }, [open, close]);

  // Close the full-screen index if the viewport grows to desktop
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 900px)');
    const onChange = () => mq.matches && setOpen(false);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className={`mast${compact ? ' is-compact' : ''}`}>
        <div className="mast__bar">
          <nav className="mast__nav mast__nav--left" aria-label="Primary">
            <ul>
              {left.map((n) => (
                <li key={n.id}>
                  <a className="mast__link" href={`/#${n.id}`}>
                    {n.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="mast__mobile-visit">
            <Ticket compact />
          </div>

          <a className="mast__home" href="/" aria-label={`${brand.name}, home`}>
            <span className="mast__word">{brand.wordmark}</span>
            <span className="mast__sub">{brand.sub}</span>
          </a>

          <nav className="mast__nav mast__nav--right" aria-label="Secondary">
            <ul>
              {rightLinks.map((n) => (
                <li key={n.id}>
                  <a className="mast__link" href={`/#${n.id}`}>
                    {n.label}
                  </a>
                </li>
              ))}
              <li>
                <Ticket />
              </li>
            </ul>
          </nav>

          <button
            ref={menuBtn}
            className="mast__menu-btn"
            type="button"
            aria-expanded={open}
            aria-controls="site-index"
            onClick={() => setOpen(true)}
          >
            <span>Menu</span>
            <span className="mast__menu-lines" aria-hidden="true" />
          </button>
        </div>
        <svg className="mast__drop" viewBox="0 0 320 22" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          <path className="mast__drop-fill" d="M0 0 L28 21.25 L292 21.25 L320 0 Z" />
          <path className="mast__drop-rule" d="M0 0.5 L28 21.25 L292 21.25 L320 0.5" />
        </svg>
      </header>

      <div
        id="site-index"
        ref={panel}
        className={`index on-dark${open ? ' is-open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label="Site index"
        hidden={!open}
      >
        <div className="index__top">
          <span className="index__word" aria-hidden="true">
            {brand.wordmark}
          </span>
          <button className="index__close" type="button" onClick={() => close()} data-autofocus>
            Close <Arrow to="close" />
          </button>
        </div>
        <nav aria-label="Site index">
          <ol className="index__list">
            {nav.map((n, i) => (
              <li key={n.id} style={{ '--i': i } as React.CSSProperties}>
                <a
                  href={`/#${n.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    pendingTarget.current = n.id;
                    close(false);
                  }}
                >
                  <span className="index__num">{String(i + 1).padStart(2, '0')}</span>
                  <span className="index__label">{n.label}</span>
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <div className="index__foot">
          <p>{contact.addressShort}</p>
          <a className="cta" href={contact.instagramUrl} target="_blank" rel="noopener noreferrer">
            Instagram <span className="sr-only">(opens in a new tab)</span>
            <Arrow to="out" />
          </a>
        </div>
      </div>
    </>
  );
}
