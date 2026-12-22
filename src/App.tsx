import { lazy, Suspense, useEffect } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Masthead from './components/Masthead';
import Footer from './components/Footer';
import Home from './pages/Home';
import { articleNow, loadArticle } from './pages/loadArticle';
import { place, restorePlace, trackPlace } from './place';
import { lastNavigation, onLanding, scrollToId, usePath } from './router';

// The journal ships as its own chunk (it carries the Markdown renderer)
const JournalIndex = lazy(() => import('./pages/JournalIndex'));
const LazyArticle = lazy(loadArticle);
const NotFound = lazy(() => import('./pages/NotFound'));

function route(path: string) {
  if (path === '/') return { key: 'home', el: <Home /> };
  if (path === '/journal') return { key: 'journal', el: <JournalIndex /> };
  const m = /^\/journal\/([a-z0-9-]+)$/.exec(path);
  if (m) {
    const Article = articleNow() ?? LazyArticle;
    return { key: `article:${m[1]}`, el: <Article slug={m[1]} /> };
  }
  return { key: 'missing', el: <NotFound /> };
}

/**
 * Lands each route in the right place: a #chapter, the old spot on Back, or the top.
 * Rendered inside <Suspense> next to the page, so it only mounts once a lazy page has loaded.
 */
function Landing() {
  useEffect(() => {
    const nav = lastNavigation();
    let release = () => {};
    let untrack = () => {};
    // Pins and triggers exist once child effects have run
    const cancel = onLanding(() => {
      ScrollTrigger.refresh();
      // Back, Forward and a refresh find their place again; a followed link starts at its chapter or the top
      if (nav.kind !== 'push' && typeof place().y === 'number') release = restorePlace();
      else if (!nav.hash || !scrollToId(nav.hash, false)) window.scrollTo(0, 0);
      untrack = trackPlace();
    });
    return () => {
      cancel();
      release();
      untrack();
    };
  }, []);
  return null;
}

export default function App() {
  const path = usePath();
  const { key, el } = route(path);

  return (
    <>
      <Masthead />
      <main id="main" tabIndex={-1} key={key}>
        <Suspense fallback={<div className="route-loading" aria-busy="true" />}>
          <Landing />
        {el}
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
