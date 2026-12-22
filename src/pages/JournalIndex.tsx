import { useEffect, useMemo, useState } from 'react';
import Arrow from '../components/Arrow';
import ContactSheet from '../components/archive/ContactSheet';
import { BATCH } from '../components/archive/hooks';
import Search from '../components/archive/Search';
import StoryIndex from '../components/archive/StoryIndex';
import { CATEGORIES, articles, byDateAsc, sheet } from '../journal';
import type { Article, Category } from '../journal';
import { contact, journal } from '../content';
import { place, rememberSoon } from '../place';
import { useMeta } from '../seo';
import '../components/journal/postcards.css';
import '../components/archive/archive.css';

type View = { cat: Category | 'all'; oldest: boolean; q: string };

/** The address holds the search, category and order, so Back, a refresh and a shared link all find them. */
function readView(): View {
  const p = new URLSearchParams(location.search);
  const c = p.get('category') as Category;
  return { cat: CATEGORIES.includes(c) ? c : 'all', oldest: p.get('sort') === 'oldest', q: (p.get('q') ?? '').slice(0, 80) };
}

function address({ cat, oldest, q }: View): string {
  const p = new URLSearchParams();
  if (q.trim()) p.set('q', q.trim());
  if (cat !== 'all') p.set('category', cat);
  if (oldest) p.set('sort', 'oldest');
  return `/journal${p.size ? `?${p}` : ''}`;
}

const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const haystack = new Map(articles.map((a) => [a, plain([a.title, a.category, a.shortLabel, a.excerpt, a.content.replace(/\]\([^)]*\)/g, ' ')].join(' '))]));

/** Every word must appear. Stories with a match in the title come first. */
function search(list: Article[], q: string): Article[] {
  const words = plain(q).split(/\s+/).filter(Boolean);
  if (!words.length) return list;
  const inTitle = (a: Article) => words.every((w) => plain(a.title).includes(w));
  const hits = list.filter((a) => words.every((w) => haystack.get(a)!.includes(w)));
  return [...hits.filter(inTitle), ...hits.filter((a) => !inTitle(a))];
}

const used = CATEGORIES.filter((c) => articles.some((a) => a.category === c));
/** An order by date means something once two stories have one. */
const dated = articles.filter((a) => a.publishDate).length > 1;

/** /journal: a contact sheet of chosen stories, then an index of the rest with one cover. */
export default function JournalIndex() {
  const [view, setView] = useState(readView);
  const [panel, setPanel] = useState(() => place().panel);
  const [pick, setPick] = useState(() => place().pick);
  const [count, setCount] = useState(() => place().shown ?? BATCH);

  useMeta({ title: 'The Dharma Journal · Dharma Boutique Roastery', description: journal.intro, path: '/journal' });

  const words = view.q.trim();
  const narrowed = words !== '' || view.cat !== 'all';
  const list = useMemo(() => {
    // Unfiltered, the index holds what the contact sheet does not; a search or a category looks through everything
    const base = articles.filter((a) => (narrowed ? view.cat === 'all' || a.category === view.cat : !sheet.includes(a)));
    return search(view.oldest ? base.sort(byDateAsc) : base, words);
  }, [narrowed, view.cat, view.oldest, words]);

  const shown = useMemo(() => list.slice(0, count), [list, count]);
  const active = shown.find((a) => a.slug === pick) ?? shown[0];
  const open = sheet.find((a) => a.slug === panel) ?? sheet[0];

  // Kept with this page's history entry; the address follows the view
  useEffect(() => {
    rememberSoon({ panel, pick, shown: count }, address(view));
  }, [panel, pick, count, view]);

  const change = (next: Partial<View>) => {
    setPick(undefined);
    setCount(BATCH);
    setView((v) => ({ ...v, ...next }));
  };

  if (!articles.length) return <Empty />;

  return (
    <div className="archive">
      <header className="jr-mast">
        <Title />
        <p className="jr-mast__intro">{journal.archiveIntro}</p>
      </header>

      <section className="jr-gallery on-dark" aria-label="Featured">
        <ContactSheet stories={sheet} active={open} onSelect={setPanel} />
      </section>

      {(narrowed || list.length > 0) && (
        <section className="jr-stories" aria-labelledby="stories-title">
          <header className="jr-stories__head">
            <h2 id="stories-title" className="jr-stories__title">
              More <em>stories</em>
            </h2>
            <div className="jr-cats" role="group" aria-label="Category">
              {(['all', ...used] as const).map((c) => (
                <button key={c} type="button" className="jr-cats__btn" data-text={c === 'all' ? 'All stories' : c} aria-pressed={view.cat === c} onClick={() => change({ cat: c })}>
                  <span>{c === 'all' ? 'All stories' : c}</span>
                </button>
              ))}
            </div>
            <Search value={view.q} onChange={(q) => change({ q })} />
          </header>

          <p className="sr-only" role="status">
            {(narrowed || count > BATCH) && `${shown.length} of ${list.length} ${list.length === 1 ? 'story' : 'stories'} shown`}
          </p>

          {active ? (
            <StoryIndex
              key={`${view.cat} ${view.oldest} ${words}`}
              stories={shown}
              active={active}
              onSelect={setPick}
              more={list.length > shown.length ? () => setCount(shown.length + BATCH) : undefined}
            >
              {dated && list.length > 1 && (
                <button type="button" className="jr-stories__order" onClick={() => change({ oldest: !view.oldest })}>
                  <span className="sr-only">Order: </span>
                  {view.oldest ? 'Oldest first' : 'Newest first'}
                </button>
              )}
            </StoryIndex>
          ) : (
            <div className="jr-none">
              <p>
                Nothing on the shelf {words ? <>for “{words}”</> : 'here yet'}
                {words && view.cat !== 'all' && ` in ${view.cat}`}.
              </p>
              <button type="button" className="cta" onClick={() => change({ q: '', cat: 'all' })}>
                Show all stories
              </button>
            </div>
          )}
          {articles.some((a) => !a.published) && <p className="jr-stories__notice">Preview: sample stories, not yet on the live site.</p>}
        </section>
      )}
    </div>
  );
}

const Title = () => (
  <h1 className="jr-mast__title">
    The <em>Journal.</em>
  </h1>
);

/** Before the first story is published. */
function Empty() {
  return (
    <div className="archive">
      <header className="jr-mast">
        <Title />
        <p className="jr-mast__intro">{journal.archiveIntro}</p>
      </header>
      <section className="jr-gallery jr-gallery--empty on-dark">
        <p>{journal.empty}</p>
        <div className="jr-gallery__links">
          <a className="cta" href={contact.instagramUrl} target="_blank" rel="noopener noreferrer">
            {contact.instagramHandle}
            <span className="sr-only"> on Instagram (opens in a new tab)</span>
            <Arrow to="out" />
          </a>
          <a className="cta" href="/">
            <Arrow to="left" />
            Back to the home page
          </a>
        </div>
      </section>
    </div>
  );
}
