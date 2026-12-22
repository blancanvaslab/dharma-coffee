import { useEffect } from 'react';

/**
 * Per-route <head> tags. The build also writes the same tags into static HTML for each journal URL
 * (see vite.config.ts), so crawlers and link previews see them without running JavaScript.
 */
export type Meta = {
  title: string;
  description: string;
  path: string;
  image?: string;
  type?: 'website' | 'article';
  /** JSON-LD. Only pass it for verified content. */
  jsonLd?: object;
};

/** Canonical links are written only when the real domain is configured (VITE_SITE_URL). */
export const SITE_URL = (import.meta.env.VITE_SITE_URL as string | undefined)?.replace(/\/$/, '');

function tag(selector: string, create: () => HTMLElement) {
  let el = document.head.querySelector<HTMLElement>(selector);
  if (!el) {
    el = create();
    el.dataset.route = '';
    document.head.appendChild(el);
  }
  return el;
}

const meta = (attr: 'name' | 'property', key: string, content: string) => {
  const el = tag(`meta[${attr}="${key}"]`, () => {
    const m = document.createElement('meta');
    m.setAttribute(attr, key);
    return m;
  });
  el.setAttribute('content', content);
};

export function useMeta(m: Meta | null) {
  useEffect(() => {
    if (!m) return;
    const before = {
      title: document.title,
      description: document.head.querySelector('meta[name="description"]')?.getAttribute('content') ?? '',
      ogTitle: document.head.querySelector('meta[property="og:title"]')?.getAttribute('content') ?? '',
      ogDesc: document.head.querySelector('meta[property="og:description"]')?.getAttribute('content') ?? '',
      ogType: document.head.querySelector('meta[property="og:type"]')?.getAttribute('content') ?? 'website',
    };
    document.title = m.title;
    meta('name', 'description', m.description);
    meta('property', 'og:title', m.title);
    meta('property', 'og:description', m.description);
    meta('property', 'og:type', m.type ?? 'website');
    if (SITE_URL) {
      const url = SITE_URL + m.path;
      meta('property', 'og:url', url);
      tag('link[rel="canonical"]', () => {
        const l = document.createElement('link');
        l.rel = 'canonical';
        return l;
      }).setAttribute('href', url);
      if (m.image) meta('property', 'og:image', new URL(m.image, SITE_URL).href);
    }
    let ld: HTMLScriptElement | null = null;
    if (m.jsonLd) {
      ld = document.createElement('script');
      ld.type = 'application/ld+json';
      ld.textContent = JSON.stringify(m.jsonLd);
      document.head.appendChild(ld);
    }
    return () => {
      document.title = before.title;
      meta('name', 'description', before.description);
      meta('property', 'og:title', before.ogTitle);
      meta('property', 'og:description', before.ogDesc);
      meta('property', 'og:type', before.ogType);
      document.head.querySelectorAll('[data-route]').forEach((el) => {
        if (el.matches('link[rel="canonical"], meta[property="og:url"], meta[property="og:image"]')) el.remove();
      });
      ld?.remove();
    };
    // m is rebuilt each render; its path identifies it
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m?.path, m?.title]);
}
