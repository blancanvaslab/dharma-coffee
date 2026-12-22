import type { CSSProperties, KeyboardEvent, ReactNode } from 'react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { articleHref } from '../../journal';
import type { Article } from '../../journal';
import { BATCH, useMedia, useSelect } from './hooks';
import Preview from './Preview';
import { decodeCover } from './cover';
import { useListWindow } from './useListWindow';

/**
 * Titles on one side, a single cover on the other. On a phone the cover opens under the chosen title,
 * so it is always next to what was tapped, and the list grows; elsewhere it scrolls in place. `more` is given while there are stories left to show.
 */
export default function StoryIndex({
  stories,
  active,
  onSelect,
  more,
  children,
}: {
  stories: Article[];
  active: Article;
  onSelect: (slug: string) => void;
  more?: () => void;
  children?: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  const inline = useMedia('(max-width: 767px)');
  const held = useRef<{ slug: string; top: number } | null>(null);

  const rowTop = (slug: string) => root.current?.querySelector(`[data-row="${CSS.escape(slug)}"]`)?.getBoundingClientRect().top;
  const bind = useSelect(
    active.slug,
    (slug) => {
      const top = inline ? rowTop(slug) : undefined;
      held.current = top === undefined ? null : { slug, top };
      onSelect(slug);
    },
    60,
  );

  // The cover above closes as this one opens: keep the tapped title under the finger
  useLayoutEffect(() => {
    const h = held.current;
    held.current = null;
    const top = h && rowTop(h.slug);
    if (h && top !== undefined && top !== null) window.scrollBy({ top: top - h.top, behavior: 'instant' });
  }, [active]);

  // Stories from this place on have just been added: only they make an entrance
  const [added, setAdded] = useState(Infinity);
  const addedRow = useRef<HTMLLIElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const reveal = useListWindow(list, stories.length, !inline);
  const showMore = () => {
    setAdded(stories.length);
    more?.();
  };
  useEffect(() => {
    if (!inline && added < stories.length) reveal(added);
  }, [inline, added, stories.length, reveal]);

  // With the last of them the button goes: a keyboard on it continues at the first new story, without choosing it
  useEffect(() => {
    const now = document.activeElement;
    if (!more && added < stories.length && (now === document.body || now?.matches('.jr-more'))) addedRow.current?.focus({ preventScroll: true });
  }, [more, added, stories.length]);

  // Have the covers ready just before the index comes into view
  useEffect(() => {
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        stories.forEach((a) => void decodeCover(a));
      },
      { rootMargin: '300px' },
    );
    io.observe(root.current!);
    return () => io.disconnect();
  }, [stories]);

  const onKeyDown = (e: KeyboardEvent) => {
    const step = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
    if (!step) return;
    const links = Array.from(list.current!.querySelectorAll<HTMLElement>('.jr-row__link'));
    const next = links[links.indexOf(document.activeElement as HTMLElement) + step];
    if (!next) return;
    e.preventDefault();
    next.focus();
  };

  return (
    <div className="jr-index" ref={root} data-place="index">
      {!inline && <Preview story={active} />}
      <div className="jr-index__side">
        <ol className="jr-index__list" ref={list} data-list data-long={stories.length > BATCH || undefined} onKeyDown={onKeyDown}>
          {stories.map((a, i) => {
            const on = a === active;
            return (
              <li
                key={a.slug}
                ref={i === added ? addedRow : undefined}
                tabIndex={i === added ? -1 : undefined}
                className="jr-row"
                data-on={on || undefined}
                data-row={a.slug}
                data-new={i >= added || undefined}
                style={i >= added ? ({ '--n': i - added } as CSSProperties) : undefined}
              >
                <a className="jr-row__link" href={articleHref(a)} aria-current={on || undefined} draggable={false} {...bind(a.slug)}>
                  <span className="jr-row__title">{a.title}</span>
                  <span className="jr-row__cat">{a.category}</span>
                </a>
                {inline && on && <Preview story={a} />}
              </li>
            );
          })}
        </ol>
        {/* after the last batch its place is kept, so the section stays as tall as it was */}
        {(more || (!inline && stories.length > BATCH)) && (
          <button type="button" className="jr-more" data-done={!more || undefined} onClick={showMore}>
            <svg className="jr-more__plus" viewBox="0 0 36 36" aria-hidden="true" focusable="false">
              <circle cx="18" cy="18" r="17.25" />
              <path d="M18 11.5v13M11.5 18h13" />
            </svg>
            Show more stories
          </button>
        )}
        {children}
      </div>
    </div>
  );
}
