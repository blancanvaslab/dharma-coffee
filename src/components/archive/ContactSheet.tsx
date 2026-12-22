import type { CSSProperties, KeyboardEvent } from 'react';
import { useEffect, useRef, useState } from 'react';
import Stamp from '../journal/Stamp';
import { articleHref, resolveImage } from '../../journal';
import type { Article } from '../../journal';
import { useSelect } from './hooks';
import { useSheetMotion } from './useSheetMotion';

/** Horizontal focal point as a number from 0 (left) to 1 (right). */
const across = (a: Article) => {
  const x = parseFloat(a.imagePosition ?? a.coverFocus ?? '');
  return a.coverArt || Number.isNaN(x) ? 0.5 : x / 100;
};

/**
 * Up to five stories as frames on a contact sheet: one open, the others waiting as narrow strips.
 * Each picture is laid out once at its open size and stays that size; a frame only uncovers more or less of it.
 */
export default function ContactSheet({ stories, active, onSelect }: { stories: Article[]; active: Article; onSelect: (slug: string) => void }) {
  const strip = useRef<HTMLDivElement>(null);
  const index = stories.indexOf(active);
  const [start] = useState(index); // first paint only: from then on useSheetMotion writes these two
  const bind = useSelect(active.slug, onSelect, 80);
  useSheetMotion(strip, index);

  // Decoded ahead, so opening a frame for the first time has nothing left to do
  useEffect(() => {
    strip.current?.querySelectorAll('img').forEach((im) => void im.decode().catch(() => {}));
  }, []);

  const onKeyDown = (e: KeyboardEvent) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    const links = Array.from(strip.current!.querySelectorAll('a'));
    const next = links[links.indexOf(document.activeElement as HTMLAnchorElement) + step];
    if (!next) return;
    e.preventDefault();
    next.focus({ preventScroll: true });
  };

  return (
    <div className="jr-sheet" data-place="sheet">
      <div className="jr-sheet__strip" ref={strip} data-count={stories.length} role="group" aria-label="Featured stories" onKeyDown={onKeyDown}>
        {stories.map((a, i) => {
          const on = a === active;
          const img = resolveImage(a.coverArt ?? a.coverImage);
          return (
            <a
              key={a.slug}
              className="jr-frame"
              href={articleHref(a)}
              aria-label={a.title}
              aria-current={on || undefined}
              data-art={a.coverArt ? a.coverGround : undefined}
              data-story-card={on ? a.slug : undefined}
              draggable={false}
              style={{ '--i': i, '--f': across(a), '--p': i === start ? 1 : 0, '--q': i > start ? 1 : 0 } as CSSProperties}
              {...bind(a.slug)}
            >
              <span className="jr-frame__photo" data-cover>
                {img ? (
                  <img
                    src={img.src}
                    srcSet={img.srcSet}
                    sizes="(min-width: 768px) 56vw, 110vw"
                    alt=""
                    decoding="async"
                    draggable={false}
                    fetchPriority={i === 0 ? 'high' : undefined}
                    style={{ objectPosition: a.coverArt ? undefined : a.coverFocus }}
                  />
                ) : (
                  <span className="jr-frame__plate">{a.category}</span>
                )}
              </span>
              <span className="jr-frame__label" aria-hidden="true">
                {a.shortLabel}
              </span>
            </a>
          );
        })}
      </div>
      <div className="jr-sheet__foot">
        <h2 className="jr-sheet__title" aria-live="polite">
          <a key={active.slug} href={articleHref(active)}>
            {active.title}
          </a>
        </h2>
        <a className="stamp-link jr-sheet__read" href={articleHref(active)}>
          <Stamp cols={10} rows={4}>
            Read story
          </Stamp>
          <span className="sr-only">: {active.title}</span>
        </a>
      </div>
    </div>
  );
}
