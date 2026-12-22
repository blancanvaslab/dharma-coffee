import type { SocialPost } from './types';
import { manualPosts } from '../data/social';
import synced from '../data/social.synced.json';

/**
 * Collects gallery items from every source and returns one ordered list.
 * The gallery only ever calls getSocialPosts(); it does not know about providers.
 *
 * Sources:
 *  1. manualPosts            (src/data/social.ts): curated files and official embeds.
 *  2. social.synced.json     (src/data/): written server-side by scripts/sync-instagram.mjs.
 *                            No token ever reaches the browser; this file only holds public post data.
 *  3. Development fixtures   placeholder clips served by the dev server only (see vite.config.ts).
 */

const fixtures: SocialPost[] = import.meta.env.DEV
  ? [1, 2, 3, 4].map((n) => ({
      id: `fixture-${n}`,
      platform: 'instagram',
      mediaType: 'video',
      originalPostURL: 'https://www.instagram.com/dharmaboutiqueroastery/',
      thumbnail: `/__fixtures/clip-0${n}.jpg`,
      videoSource: `/__fixtures/clip-0${n}.mp4`,
      caption: `Development placeholder ${n}. Not Dharma footage: replace with an approved Reel.`,
      featured: n === 1,
      displayOrder: 100 + n,
      sourceType: 'fixture',
      published: false,
      imageAlt: `Placeholder card reading “Dev placeholder, clip 0${n}”.`,
    }))
  : [];

/** In development, add ?social=empty to the URL to preview the empty state. */
const useFixtures =
  import.meta.env.DEV && typeof location !== 'undefined' && new URLSearchParams(location.search).get('social') !== 'empty';

export function getSocialPosts(): SocialPost[] {
  const live = [...manualPosts, ...(synced as SocialPost[])].filter((p) => p.published);
  const seen = new Set<string>();
  const list = [...live, ...(useFixtures && live.length === 0 ? fixtures : [])].filter((p) => {
    if (seen.has(p.id)) return false;
    seen.add(p.id);
    return true;
  });
  return list.sort((a, b) => a.displayOrder - b.displayOrder || (b.publishedDate ?? '').localeCompare(a.publishedDate ?? ''));
}
