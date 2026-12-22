/**
 * Article parsing shared by the browser app and the build (vite.config.ts prerender).
 * No browser or Node APIs here: plain string in, plain object out.
 *
 * An article is a Markdown file with a small front matter block:
 *
 *   ---
 *   title: Arabica and Robusta
 *   category: Coffee Knowledge
 *   published: false
 *   ---
 *   Body in Markdown…
 *
 * Front matter is flat `key: value` lines. Strings may be quoted. true/false become booleans.
 * `draftNote` is an internal note for editors: it is removed before the file reaches the browser (vite.config.ts).
 * A CMS can replace this file by returning the same `Article` shape.
 */

export const CATEGORIES = ['Heritage', 'Coffee Knowledge', 'Behind the Roast', 'Coffee Culture', 'Inside Dharma'] as const;
export type Category = (typeof CATEGORIES)[number];

/** Printed ornament on the home page postcard. */
const POSTMARKS = ['cancel', 'waves', 'botanical'] as const;
export type Postmark = (typeof POSTMARKS)[number];

const SHAPES = ['landscape', 'square', 'portrait'] as const;
export type CoverShape = (typeof SHAPES)[number];

export type Article = {
  slug: string;
  title: string;
  /** Part of the title set in italic on the article page, copied exactly from the title. */
  emphasis?: string;
  excerpt: string;
  /** Two or three short lines for the home page postcard. Falls back to the excerpt. */
  synopsis?: string;
  category: Category;
  /** Asset key (file name without size suffix, e.g. `kopi-tubruk`) or an absolute URL. Optional. */
  coverImage?: string;
  /** Which part of the cover to keep when it is cropped, as a CSS position: `50% 65%`. */
  coverFocus?: string;
  /** Transparent engraving shown whole in the archive instead of a cropped cover, and the paper it lies on. */
  coverArt?: string;
  coverGround: 'cream' | 'olive';
  /** One or two words on its panel of the contact sheet. Falls back to the category. */
  shortLabel: string;
  /** The same for its panel on the archive's contact sheet, which is much narrower. Falls back to `coverFocus`. */
  imagePosition?: string;
  postmark?: Postmark;
  imageAlt?: string;
  /** Shown under the cover on the article page, e.g. "Illustration made for this site." or a photo credit. */
  coverCredit?: string;
  /** Shape of the cover on the article page. Landscape unless the photograph asks for another. */
  coverShape?: CoverShape;
  /** `false` leaves out "From our roastery" at the end: for guest and republished stories. */
  signoff: boolean;
  /** ISO date (YYYY-MM-DD). Empty for drafts: no date is shown or invented until it is published. */
  publishDate?: string;
  author?: string;
  featured: boolean;
  /** Place on the archive's contact sheet: 1 comes first. */
  featuredOrder: number;
  /** Place among the home page postcards: 1, 2 or 3. Empty: chosen after those that have one. */
  postcard: number;
  /** Order of undated drafts, 1 first. Never shown, and ignored once there is a publishDate. */
  order: number;
  published: boolean;
  /** Facts in the article have been checked by the Dharma team. Article structured data needs this. */
  verified: boolean;
  seoTitle?: string;
  seoDescription?: string;
  /** Markdown body */
  content: string;
  words: number;
  readingMinutes: number;
};

const WPM = 220;

function value(raw: string): string | boolean {
  const v = raw.trim();
  if (v === 'true') return true;
  if (v === 'false') return false;
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) return v.slice(1, -1);
  return v;
}

export function splitFrontMatter(src: string): { data: Record<string, string | boolean>; body: string } {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(src);
  if (!m) return { data: {}, body: src };
  const data: Record<string, string | boolean> = {};
  for (const line of m[1].split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    const i = line.indexOf(':');
    if (i < 0) continue;
    data[line.slice(0, i).trim()] = value(line.slice(i + 1));
  }
  return { data, body: m[2].trim() };
}

/** Counts words in the readable text: Markdown syntax, image markup and URLs are ignored. */
export function countWords(md: string): number {
  const text = md
    .replace(/!\[[^\]]*\]\([^)]*\)|\[!\w+\]/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_`~-]/g, ' ');
  return text.split(/\s+/).filter((w) => /\w/.test(w)).length;
}

const num = (v: unknown) => (typeof v === 'string' && /^\d+$/.test(v) ? Number(v) : Infinity);
const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined);

export function parseArticle(src: string, fileSlug: string): Article {
  const { data, body } = splitFrontMatter(src);
  const category = str(data.category) as Category | undefined;
  if (!category || !CATEGORIES.includes(category)) {
    throw new Error(`Article "${fileSlug}": category must be one of ${CATEGORIES.join(', ')}`);
  }
  const title = str(data.title);
  if (!title) throw new Error(`Article "${fileSlug}": title is required`);
  const publishDate = str(data.publishDate);
  if (publishDate && !/^\d{4}-\d{2}-\d{2}$/.test(publishDate)) {
    throw new Error(`Article "${fileSlug}": publishDate must be YYYY-MM-DD`);
  }
  const published = data.published === true;
  if (published && !publishDate) throw new Error(`Article "${fileSlug}": a published article needs a publishDate`);
  const postmark = str(data.postmark) as Postmark | undefined;
  if (postmark && !POSTMARKS.includes(postmark)) {
    throw new Error(`Article "${fileSlug}": postmark must be one of ${POSTMARKS.join(', ')}`);
  }
  const coverShape = str(data.coverShape) as CoverShape | undefined;
  if (coverShape && !SHAPES.includes(coverShape)) {
    throw new Error(`Article "${fileSlug}": coverShape must be one of ${SHAPES.join(', ')}`);
  }
  const words = countWords(body);
  return {
    slug: str(data.slug) ?? fileSlug,
    title,
    emphasis: str(data.emphasis),
    excerpt: str(data.excerpt) ?? '',
    synopsis: str(data.synopsis),
    category,
    coverImage: str(data.coverImage),
    coverFocus: str(data.coverFocus),
    coverArt: str(data.coverArt),
    coverGround: data.coverGround === 'olive' ? 'olive' : 'cream',
    imagePosition: str(data.imagePosition),
    shortLabel: str(data.shortLabel) ?? category,
    postmark,
    imageAlt: str(data.imageAlt),
    coverCredit: str(data.coverCredit),
    coverShape,
    signoff: data.signoff !== false && !str(data.author),
    publishDate,
    author: str(data.author),
    featured: data.featured === true,
    featuredOrder: num(data.featuredOrder),
    postcard: num(data.postcard),
    order: num(data.order),
    published,
    verified: data.verified === true,
    seoTitle: str(data.seoTitle),
    seoDescription: str(data.seoDescription),
    content: body,
    words,
    readingMinutes: Math.max(1, Math.round(words / WPM)),
  };
}

/** Smaller first; `Infinity` (not set) counts as equal to itself. */
const rank = (a: number, b: number) => (a === b ? 0 : a - b);
const undated = (a: Article, b: Article) => rank(a.order, b.order) || a.title.localeCompare(b.title);

/** Newest first. Undated drafts follow, in their editorial order. */
export function byDate(a: Article, b: Article): number {
  if (a.publishDate && b.publishDate) return b.publishDate.localeCompare(a.publishDate);
  if (a.publishDate) return -1;
  if (b.publishDate) return 1;
  return undated(a, b);
}

/** The exact reverse. */
export const byDateAsc = (a: Article, b: Article): number => byDate(b, a);

/** Featured first, in their chosen order, then newest. */
export function byFeature(a: Article, b: Article): number {
  if (a.featured !== b.featured) return a.featured ? -1 : 1;
  return rank(a.featuredOrder, b.featuredOrder) || byDate(a, b);
}

/** Home page postcards: the chosen three, then as `byFeature`. */
export const byPostcard = (a: Article, b: Article): number => rank(a.postcard, b.postcard) || byFeature(a, b);

export function formatDate(iso?: string): string {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  return `${d} ${months[m - 1]} ${y}`;
}

export const SITE = {
  name: 'Dharma Boutique Roastery',
  /** Set VITE_SITE_URL at build time so canonical links and share cards use the real domain. */
  fallbackUrl: 'https://www.dharmaboutiqueroastery.com',
};
