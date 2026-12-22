import { useMemo, useRef, useState } from 'react';
import Arrow from '../components/Arrow';
import CoffeeProgress from '../components/article/CoffeeProgress';
import { backTarget } from '../place';
import CoverSpread from '../components/article/CoverSpread';
import Share from '../components/article/Share';
import PostcardDeck from '../components/journal/PostcardDeck';
import Postmark from '../components/journal/Postmark';
import Stamp from '../components/journal/Stamp';
import { articleHref, formatDate, getArticle, related, resolveImage } from '../journal';
import type { Article } from '../journal';
import { renderMarkdown } from '../journal/markdown';
import { SITE_URL, useMeta } from '../seo';
import NotFound from './NotFound';
import '../components/article/article.css';

/** /journal/:slug: every story is a printed letter on the green desk. Content decides what appears in it. */
export default function ArticlePage({ slug }: { slug: string }) {
  const a = getArticle(slug);
  const html = useMemo(() => (a ? renderMarkdown(a.content) : ''), [a]);
  const cover = resolveImage(a?.coverImage);
  const [back] = useState(backTarget);
  const body = useRef<HTMLDivElement>(null);

  useMeta(
    a
      ? {
          title: a.seoTitle ?? `${a.title} · The Dharma Journal`,
          description: a.seoDescription ?? a.excerpt,
          path: articleHref(a),
          image: cover?.src,
          type: 'article',
          // Structured data only for published, fact-checked articles
          jsonLd:
            a.published && a.verified
              ? {
                  '@context': 'https://schema.org',
                  '@type': 'Article',
                  headline: a.title,
                  description: a.excerpt,
                  datePublished: a.publishDate,
                  ...(a.author ? { author: { '@type': 'Person', name: a.author } } : {}),
                  publisher: { '@type': 'Organization', name: 'Dharma Boutique Roastery' },
                  ...(SITE_URL ? { mainEntityOfPage: SITE_URL + articleHref(a) } : {}),
                  ...(cover && SITE_URL ? { image: new URL(cover.src, SITE_URL).href } : {}),
                }
              : undefined,
        }
      : null,
  );

  if (!a) return <NotFound journal />;
  const more = related(a);

  return (
    <div className="desk on-dark">
      <article className="letter">
        <header className="letter__head">
          <a className="cta letter__back" href={back.href} data-back>
            <Arrow to="left" /> {back.label}
          </a>
          <span className="letter__postage">
            <Postmark kind="cancel" />
            <Postmark kind="botanical" />
          </span>
          <h1 className="letter__title" data-length={a.title.length > 60 ? 'long' : a.title.length > 36 ? 'medium' : undefined}>
            <Title a={a} />
          </h1>
          {a.excerpt && <p className="letter__intro">{a.excerpt}</p>}
          <p className="letter__meta">
            <span>{a.category}</span>{' '}
            <span>{a.readingMinutes} min read</span>{' '}
            {a.author && <span>Words by {a.author}</span>}{' '}
            {a.publishDate && <time dateTime={a.publishDate}>{formatDate(a.publishDate)}</time>}{' '}
            {!a.published && <span className="letter__draft">Preview, not yet published</span>}
          </p>
        </header>

        {cover && <CoverSpread a={a} img={cover} />}

        <div className="letter__read">
          <div className="letter__body" ref={body} dangerouslySetInnerHTML={{ __html: html }} />
          <CoffeeProgress body={body} />
        </div>

        <footer className="letter__end">
          {a.signoff && (
            <p className="letter__signoff">
              <em>From our roastery,</em>
              <strong>Dharma Boutique Roastery</strong>
            </p>
          )}
          <Share title={a.title} path={articleHref(a)} />
        </footer>
      </article>

      <section className={`another${more.length ? '' : ' another--none'}`} aria-labelledby="another-title">
        <h2 id="another-title" className="chapter-title another__title">
          Another <em>story?</em>
        </h2>
        {more.length > 0 ? (
          <PostcardDeck cards={more} />
        ) : (
          <a className="stamp-link" href="/journal">
            <Stamp cols={15} rows={4}>
              <Arrow to="left" />
              Back to Journal
            </Stamp>
          </a>
        )}
      </section>
    </div>
  );
}

/** The headline, with the part named in `emphasis` in italic. */
function Title({ a }: { a: Article }) {
  const at = a.emphasis ? a.title.indexOf(a.emphasis) : -1;
  if (at < 0) return a.title;
  return (
    <>
      {a.title.slice(0, at)}
      <em>{a.emphasis}</em>
      {a.title.slice(at + a.emphasis!.length)}
    </>
  );
}
