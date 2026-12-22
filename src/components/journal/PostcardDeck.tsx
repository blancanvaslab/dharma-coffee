import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import Arrow from '../Arrow';
import { journal } from '../../content';
import { articleHref } from '../../journal';
import { place, remember } from '../../place';
import type { Article } from '../../journal';
import { Cover } from './parts';
import Postmark from './Postmark';
import Stamp from './Stamp';
import { usePostcardDeck } from './usePostcardDeck';
import './journal.css';
import './postcards.css';

/** A stack of postcards to browse by hand: on the home page, and at the end of an article. One card has no controls. */
export default function PostcardDeck({ cards, empty }: { cards: Article[]; empty?: ReactNode }) {
  const n = cards.length;
  const [start] = useState(() => Math.max(0, cards.findIndex((a) => a.slug === place().card)));
  const { deck, active, go } = usePostcardDeck(Math.max(1, n), start); // the empty-state card counts as one
  const [moved, setMoved] = useState(false);

  // The card on top belongs to this page's history entry, so Back finds it still there
  useEffect(() => {
    const card = cards[active]?.slug;
    if (card && card !== place().card) remember({ card });
  }, [active, cards]);

  const turn = (dir: 1 | -1) => {
    setMoved(true);
    go(dir);
  };

  return (
    <div
      className="browse"
      role={n > 1 ? 'group' : undefined}
      aria-roledescription={n > 1 ? 'carousel' : undefined}
      aria-label={n > 1 ? 'Stories' : undefined}
      onPointerDown={() => setMoved(true)}
      onKeyDown={(e) => {
        if (n < 2 || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
        e.preventDefault();
        turn(e.key === 'ArrowRight' ? 1 : -1);
      }}
    >
      <ul className="posts" ref={deck} data-count={n || 1} data-posts>
        {cards.map((a, i) => (
          <li key={a.slug} inert={i !== active}>
            <Postcard a={a} />
          </li>
        ))}
        {n === 0 && <li>{empty}</li>}
      </ul>

      {n > 1 && (
        <>
          <button type="button" className="browse__btn browse__btn--prev" aria-label="Previous story" onClick={() => turn(-1)}>
            <Arrow to="left" />
          </button>
          <div className="browse__marks" aria-hidden="true">
            {cards.map((a, i) => (
              <span key={a.slug} data-on={i === active || undefined} />
            ))}
          </div>
          <button type="button" className="browse__btn browse__btn--next" aria-label="Next story" onClick={() => turn(1)}>
            <Arrow to="right" />
          </button>
          <p className="sr-only" aria-live="polite">
            {moved && `Story ${active + 1} of ${n}: ${cards[active].title}`}
          </p>
        </>
      )}
    </div>
  );
}

/** One link per card. It stretches over the cover and the words, so there is a single tab stop. */
function Postcard({ a }: { a: Article }) {
  return (
    <article className="post">
      <Cover a={a} ratio="1 / 1" sizes="(min-width: 640px) min(48vw, 500px), 84vw" badge={false} reveal={false} />
      <div className="post__words">
        <h3 className="post__title">{a.title}</h3>
        {(a.synopsis || a.excerpt) && <p className="post__synopsis">{a.synopsis || a.excerpt}</p>}
        <div className="post__foot">
          <a className="post__link stamp-link" href={articleHref(a)}>
            <Stamp cols={12} rows={4}>
              {journal.read}
              <Arrow to="right" />
            </Stamp>
            <span className="sr-only">: {a.title}</span>
          </a>
          {a.postmark && <Postmark kind={a.postmark} />}
        </div>
      </div>
    </article>
  );
}
