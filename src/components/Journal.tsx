import Arrow from './Arrow';
import { journal, contact } from '../content';
import { lead } from '../journal';
import PostcardDeck from './journal/PostcardDeck';
import Postmark from './journal/Postmark';
import Stamp from './journal/Stamp';
import botanical from '../assets/img/botanical-cream-480.webp';

/**
 * 06 / The Journal: up to three stories as a stack of printed postcards to browse by hand.
 * With one story there is nothing to browse, so the controls go; with none, a single card points to Instagram.
 */
export default function Journal() {
  const cards = lead.slice(0, 3);
  const n = cards.length;

  return (
    <section id="journal" className="journal on-dark" aria-labelledby="journal-title">
      <header className="journal__head">
        <h2 id="journal-title" className="chapter-title journal__title" data-reveal>
          {journal.titleBold} <em>{journal.titleItalic}</em>
        </h2>
        <p className="journal__intro" data-reveal>
          {journal.homeIntro}
        </p>
      </header>

      <PostcardDeck cards={cards} empty={<EmptyCard />} />

      {n > 0 && (
        <a className="stamp-link journal__all" href="/journal">
          <Stamp cols={17} rows={4}>
            {journal.cta}
            <Arrow to="right" />
          </Stamp>
        </a>
      )}

      {cards.some((a) => !a.published) && <p className="journal__notice">Preview: sample stories, not yet on the live site.</p>}
    </section>
  );
}

function EmptyCard() {
  return (
    <div className="post">
      <div className="post__plate" aria-hidden="true">
        <img src={botanical} width={480} height={546} alt="" loading="lazy" />
      </div>
      <div className="post__words">
        <p className="post__title">{journal.emptyTitle}</p>
        <p className="post__synopsis">{journal.emptyNote}</p>
        <div className="post__foot">
          <a className="post__link stamp-link" href={contact.instagramUrl} target="_blank" rel="noopener noreferrer">
            <Stamp cols={12} rows={4}>
              Instagram
              <Arrow to="out" />
            </Stamp>
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
          <Postmark kind="cancel" />
        </div>
      </div>
    </div>
  );
}
