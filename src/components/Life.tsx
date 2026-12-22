import Arrow from './Arrow';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent } from 'react';
import { contact, life } from '../content';
import { getSocialPosts } from '../social/provider';
import type { SocialPost } from '../social/types';
import Lightbox from './life/Lightbox';
import { claim, release } from './life/player';
import './life/life.css';

const posts = getSocialPosts();
const ext = { target: '_blank', rel: 'noopener noreferrer' } as const;
const pad = (n: number) => String(n).padStart(2, '0');

/**
 * 07 / Social Diary: Life at Dharma
 * A drag-to-explore strip of vertical clips. Native horizontal scrolling underneath, so touch swipe,
 * trackpads and keyboard all work; the mouse can also drag. Vertical page scrolling is never captured.
 */
export default function Life() {
  const [open, setOpen] = useState<number | null>(null);
  const [index, setIndex] = useState(0);
  const track = useRef<HTMLUListElement>(null);
  const cards = useRef<Array<HTMLButtonElement | null>>([]);
  const lastOpener = useRef<HTMLButtonElement | null>(null);

  // Which card is first in view, for the counter and the arrow states
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(posts.length <= 1);
  const measure = useCallback(() => {
    const el = track.current;
    if (!el) return;
    const items = [...el.children] as HTMLElement[];
    const left = el.scrollLeft;
    let i = 0;
    items.forEach((it, j) => {
      if (it.offsetLeft - el.offsetLeft <= left + 8) i = j;
    });
    setIndex(i);
    setAtStart(left <= 4);
    setAtEnd(left + el.clientWidth >= el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    measure();
    el.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('resize', measure);
    return () => {
      el.removeEventListener('scroll', measure);
      window.removeEventListener('resize', measure);
    };
  }, [measure]);

  const step = (dir: 1 | -1) => {
    const el = track.current;
    const item = el?.children[0] as HTMLElement | undefined;
    if (!el || !item) return;
    const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollBy({ left: dir * (item.offsetWidth + gap), behavior: reduce ? 'auto' : 'smooth' });
  };

  // Mouse drag. Touch and pen keep the browser's own swipe.
  const drag = useRef<{ x: number; left: number; moved: boolean; id: number } | null>(null);
  const suppressClick = useRef(false);
  const onPointerDown = (e: PointerEvent<HTMLUListElement>) => {
    if (e.pointerType !== 'mouse' || e.button !== 0 || !track.current) return;
    drag.current = { x: e.clientX, left: track.current.scrollLeft, moved: false, id: e.pointerId };
  };
  const onPointerMove = (e: PointerEvent<HTMLUListElement>) => {
    const d = drag.current;
    const el = track.current;
    if (!d || !el) return;
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) > 6) {
      d.moved = true;
      el.setPointerCapture(d.id);
      el.classList.add('is-dragging');
    }
    if (d.moved) el.scrollLeft = d.left - dx;
  };
  const endDrag = () => {
    const d = drag.current;
    const el = track.current;
    drag.current = null;
    if (!d || !el) return;
    if (d.moved) {
      suppressClick.current = true;
      el.classList.remove('is-dragging');
      if (el.hasPointerCapture(d.id)) el.releasePointerCapture(d.id);
      // Let snapping settle on the nearest card
      requestAnimationFrame(() => {
        suppressClick.current = false;
      });
    }
  };

  // Arrow keys move between cards; Home/End jump
  const onKey = (e: KeyboardEvent<HTMLUListElement>) => {
    const i = cards.current.findIndex((c) => c === document.activeElement);
    if (i < 0) return;
    let next = -1;
    if (e.key === 'ArrowRight') next = Math.min(posts.length - 1, i + 1);
    if (e.key === 'ArrowLeft') next = Math.max(0, i - 1);
    if (e.key === 'Home') next = 0;
    if (e.key === 'End') next = posts.length - 1;
    if (next < 0) return;
    e.preventDefault();
    cards.current[next]?.focus();
    cards.current[next]?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
  };

  // Previews stop when the section leaves the screen
  const section = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = section.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) release();
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const openAt = (i: number, opener: HTMLButtonElement | null) => {
    if (suppressClick.current) return;
    release();
    lastOpener.current = opener;
    setOpen(i);
  };

  const close = useCallback(() => {
    setOpen(null);
    requestAnimationFrame(() => {
      const target = lastOpener.current;
      target?.focus({ preventScroll: true });
      target?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });
  }, []);

  // The opener follows the lightbox, so focus returns to the clip that was last shown
  const show = useCallback((i: number) => {
    setOpen(i);
    lastOpener.current = cards.current[i];
  }, []);

  return (
    <section id="life" ref={section} className="life on-dark" aria-labelledby="life-title" data-empty={posts.length === 0 || undefined}>
      <div className="grid life__head">
        <h2 id="life-title" className="life__title" data-reveal>
          <span>{life.titleBold}</span> <em>{life.titleItalic}</em>
        </h2>
        <div className="life__aside" data-reveal>
          <p className="prose">{life.intro}</p>
          <a className="cta life__follow" href={contact.instagramUrl} {...ext}>
            {life.cta}
            <span className="sr-only"> (opens Instagram in a new tab)</span>
            <Arrow to="out" />
          </a>
          <p className="life__handle label">{contact.instagramHandle}</p>
        </div>
      </div>

      {posts.length > 0 ? (
        <>
          <div className="life__rail">
            <ul
              ref={track}
              className="life__track"
              aria-label="Clips from Instagram"
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              onKeyDown={onKey}
            >
              {posts.map((p, i) => (
                <li key={p.id} className="life__item">
                  <Clip
                    post={p}
                    n={i}
                    total={posts.length}
                    refCb={(el) => {
                      cards.current[i] = el;
                    }}
                    onOpen={(el) => openAt(i, el)}
                  />
                </li>
              ))}
            </ul>
          </div>

          <div className="grid life__controls">
            <p className="life__count" aria-hidden="true">
              <span>{pad(index + 1)}</span> / {pad(posts.length)}
            </p>
            <div className="life__arrows">
              <button type="button" className="round-btn" onClick={() => step(-1)} disabled={atStart} aria-label="Previous clips">
                <Arrow to="left" />
              </button>
              <button type="button" className="round-btn" onClick={() => step(1)} disabled={atEnd} aria-label="Next clips">
                <Arrow to="right" />
              </button>
            </div>
          </div>
        </>
      ) : (
        <div className="grid life__empty">
          <p className="life__empty-text">{life.empty}</p>
          <a className="life__frames" href={contact.instagramUrl} {...ext} aria-label={`${contact.instagramHandle} on Instagram (opens in a new tab)`}>
            {[0, 1, 2].map((i) => (
              <span key={i} className="life__frame" aria-hidden="true">
                <span className="life__frame-play" />
              </span>
            ))}
          </a>
        </div>
      )}

      {open !== null && <Lightbox posts={posts} index={open} onIndex={show} onClose={close} />}
    </section>
  );
}

/** One clip: poster, play mark, and a short muted preview on hover where the file is ours to play. */
function Clip({
  post,
  n,
  total,
  refCb,
  onOpen,
}: {
  post: SocialPost;
  n: number;
  total: number;
  refCb: (el: HTMLButtonElement | null) => void;
  onOpen: (el: HTMLButtonElement | null) => void;
}) {
  const btn = useRef<HTMLButtonElement | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  const timer = useRef<number>(0);
  const [previewing, setPreviewing] = useState(false);
  const canPreview = !!post.videoSource && (post.sourceType === 'manual' || post.sourceType === 'fixture' || post.sourceType === 'api');

  const start = () => {
    if (!canPreview || !window.matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) return;
    timer.current = window.setTimeout(() => {
      const v = video.current;
      if (!v) return;
      if (!v.src) v.src = post.videoSource!; // the file is fetched only now, never on page load
      v.muted = true;
      claim(v, () => setPreviewing(false));
      v.play().then(() => setPreviewing(true)).catch(() => setPreviewing(false));
    }, 220);
  };
  const stop = () => {
    clearTimeout(timer.current);
    const v = video.current;
    if (v && !v.paused) release(v);
    setPreviewing(false);
  };
  useEffect(() => () => clearTimeout(timer.current), []);

  const date = post.publishedDate
    ? new Date(post.publishedDate + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
    : '';

  return (
    <figure className={`clip${previewing ? ' is-previewing' : ''}`} onMouseEnter={start} onMouseLeave={stop}>
      <button
        ref={(el) => {
          btn.current = el;
          refCb(el);
        }}
        type="button"
        className="clip__btn"
        onClick={() => onOpen(btn.current)}
        aria-label={`Play clip ${n + 1} of ${total}: ${post.caption}`}
        aria-haspopup="dialog"
      >
        <span className="clip__frame">
          <img src={post.thumbnail} alt="" loading="lazy" decoding="async" width={540} height={960} draggable={false} />
          {canPreview && <video ref={video} className="clip__video" muted playsInline loop preload="none" aria-hidden="true" tabIndex={-1} />}
          <span className="clip__play" aria-hidden="true">
            <svg viewBox="0 0 24 24" focusable="false">
              <path d="M9 6.5v11l9-5.5z" />
            </svg>
          </span>
          {post.sourceType === 'fixture' && <span className="clip__tag label">Placeholder</span>}
        </span>
      </button>
      <figcaption className="clip__cap">
        <span className="clip__n label">{pad(n + 1)}</span>
        <span className="clip__text">{post.caption}</span>
        {date && <time dateTime={post.publishedDate}>{date}</time>}
      </figcaption>
    </figure>
  );
}
