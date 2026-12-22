import { useEffect, useState } from 'react';
import Stamp from '../journal/Stamp';
import { articleHref, resolveImage } from '../../journal';
import type { Article } from '../../journal';
import { SIZES, decodeCover } from './cover';

/**
 * The one cover beside the index. A newly selected story replaces the shown one only once its picture is
 * decoded, and only if it is still the selected one, so quick movements always end on the right cover.
 */
export default function Preview({ story }: { story: Article }) {
  // The printed picture, and the one it covers while it is being laid down
  const [stack, setStack] = useState<{ now: Article; under?: Article }>({ now: story });

  useEffect(() => {
    let live = true;
    void decodeCover(story).then(() => {
      if (live) setStack((s) => (s.now === story ? s : { now: story, under: s.now }));
    });
    return () => {
      live = false;
    };
  }, [story]);

  const { now, under } = stack;
  return (
    <div className="jr-preview" data-story-card={story.slug}>
      <div className="jr-preview__cover" data-cover>
        {under && under !== now && <Picture key={under.slug} a={under} />}
        <Picture key={now.slug} a={now} enter={!!under} onDone={() => setStack({ now })} />
      </div>
      <p className="jr-preview__synopsis" data-swap={under ? '' : undefined} key={`${now.slug}-text`}>
        {now.excerpt}
      </p>
      <a className="stamp-link stamp-link--ink jr-preview__read" href={articleHref(story)}>
        <Stamp cols={10} rows={4}>
          Read story
        </Stamp>
        <span className="sr-only">: {story.title}</span>
      </a>
    </div>
  );
}

function Picture({ a, enter, onDone }: { a: Article; enter?: boolean; onDone?: () => void }) {
  const img = resolveImage(a.coverArt ?? a.coverImage);
  return (
    <div
      className="jr-preview__picture"
      data-art={a.coverArt ? a.coverGround : undefined}
      data-enter={enter || undefined}
      onAnimationEnd={(e) => e.target === e.currentTarget && enter && onDone?.()}
    >
      {img ? (
        <img src={img.src} srcSet={img.srcSet} sizes={SIZES} alt={a.imageAlt ?? ''} decoding="async" style={{ objectPosition: a.coverArt ? undefined : a.coverFocus }} />
      ) : (
        <span className="jr-preview__plate">{a.category}</span>
      )}
    </div>
  );
}
