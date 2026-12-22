import { byDate, byFeature, byPostcard, parseArticle } from './parse';
import type { Article, Category, Postmark } from './parse';

export type { Article, Category, Postmark };
export { CATEGORIES, formatDate, byDate, byDateAsc } from './parse';

/**
 * The journal's single source of truth. Articles are Markdown files in /content/journal.
 * To move to a CMS later, replace `load()` with a fetch that returns the same `Article[]`.
 */
const files = import.meta.glob('/content/journal/*.md', { query: '?raw', import: 'default', eager: true }) as Record<
  string,
  string
>;

/** Drafts appear in development (add ?journal=empty to preview the empty state), or in a build made with VITE_SHOW_DRAFTS=true (for review). Never otherwise. */
export const SHOW_DRAFTS =
  (import.meta.env.DEV && typeof location !== 'undefined' && new URLSearchParams(location.search).get('journal') !== 'empty') ||
  import.meta.env.VITE_SHOW_DRAFTS === 'true';

function load(): Article[] {
  return Object.entries(files)
    .filter(([, src]) => src.trim() !== '') // drafts are stripped from production builds (vite.config.ts)
    .map(([path, src]) => parseArticle(src, path.split('/').pop()!.replace(/\.md$/, '')));
}

const all = load();
const slugs = new Set<string>();
for (const a of all) {
  if (slugs.has(a.slug)) throw new Error(`Two journal articles share the slug "${a.slug}"`);
  slugs.add(a.slug);
}

/** Visible articles, newest first. */
export const articles: Article[] = all.filter((a) => a.published || SHOW_DRAFTS).sort(byDate);

/** The order of the home page postcards. */
export const lead: Article[] = [...articles].sort(byPostcard);

/**
 * The archive's contact sheet: up to five stories, chosen with `featured` and `featuredOrder`.
 * A small journal shares its stories out so neither half of the page stands empty.
 */
const size = articles.length >= 10 ? 5 : articles.length >= 6 ? 3 : articles.length;
export const sheet: Article[] = [...articles].sort(byFeature).slice(0, size);

export const getArticle = (slug: string) => articles.find((a) => a.slug === slug);

/** Same category first, then the newest of the rest. */
export function related(a: Article, n = 3): Article[] {
  const others = articles.filter((x) => x.slug !== a.slug);
  const same = others.filter((x) => x.category === a.category);
  const rest = others.filter((x) => x.category !== a.category);
  return [...same, ...rest].slice(0, n);
}

/* ---------- Images ---------- */

const imgs = import.meta.glob(['../assets/journal/*.webp', '../assets/img/*.webp', '!../assets/img/margin-*.webp'], {
  query: '?url',
  import: 'default',
  eager: true,
}) as Record<string, string>;
const byName = new Map(Object.entries(imgs).map(([p, url]) => [p.split('/').pop()!.replace(/\.webp$/, ''), url]));

export type Img = { src: string; srcSet?: string };

/**
 * Resolves an image key. `kopi-tubruk` → its 640/1280 pair; `bean-3-green-800` → that exact file;
 * an absolute URL (for a CMS) passes through untouched.
 */
export function resolveImage(key?: string): Img | undefined {
  if (!key) return undefined;
  if (/^(https?:)?\/\//.test(key) || key.startsWith('/')) return { src: key };
  const exact = byName.get(key);
  if (exact) return { src: exact };
  const s = byName.get(`${key}-640`);
  const l = byName.get(`${key}-1280`);
  const xl = byName.get(`${key}-1920`);
  if (s && l) return { src: l, srcSet: `${s} 640w, ${l} 1280w${xl ? `, ${xl} 1920w` : ''}` };
  const s4 = byName.get(`${key}-400`);
  const s8 = byName.get(`${key}-800`);
  if (s4 && s8) return { src: s4, srcSet: `${s4} 400w, ${s8} 800w` };
  if (import.meta.env.DEV) console.warn(`[journal] image "${key}" not found`);
  return undefined;
}

export const articleHref = (a: Article) => `/journal/${a.slug}`;
