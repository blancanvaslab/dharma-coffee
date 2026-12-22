import Arrow from '../components/Arrow';
import { useMeta } from '../seo';
import './journal-pages.css';

export default function NotFound({ journal = false }: { journal?: boolean }) {
  useMeta({
    title: 'Page not found · Dharma Boutique Roastery',
    description: 'This page could not be found.',
    path: location.pathname,
  });
  return (
    <div className="grid notfound">
      <h1 className="chapter-title notfound__title">
        {journal ? (
          <>
            This story is <em>not on the shelf.</em>
          </>
        ) : (
          <>
            This page is <em>not on the shelf.</em>
          </>
        )}
      </h1>
      <p className="prose notfound__text">
        {journal
          ? 'It may not be published yet, or the link may have changed.'
          : 'The link may be old, or the address may have a typo.'}
      </p>
      <div className="notfound__links">
        {journal && (
          <a className="cta-circle" href="/journal">
            All stories
            <span className="cta-circle__ring">
              <Arrow to="right" />
            </span>
          </a>
        )}
        <a className="cta" href="/">
          <Arrow to="left" />
          Back to the home page
        </a>
      </div>
    </div>
  );
}
