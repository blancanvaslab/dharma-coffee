// Server-side Instagram sync. NOT RUN OR TESTED against the live API: it needs credentials that
// have not been issued. It only works for an account the owner connects through Meta's official
// Instagram API with Instagram Login. It never runs in the browser and the token never reaches the site.
//
//   INSTAGRAM_ACCESS_TOKEN=... npm run sync:instagram
//
// Writes public post data to src/data/social.synced.json, which the gallery merges with the manual posts.
// Videos are NOT downloaded or re-hosted: synced items link back to the original post, and the
// lightbox shows the thumbnail with a "View on Instagram" link unless you add an official embed.
// Review docs/social.md (permissions and rate limits) and the API's current terms before enabling it.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const token = process.env.INSTAGRAM_ACCESS_TOKEN;
if (!token) {
  console.log('INSTAGRAM_ACCESS_TOKEN is not set. Nothing synced. The gallery keeps using src/data/social.ts.');
  process.exit(0);
}

const FIELDS = 'id,caption,media_type,media_url,thumbnail_url,permalink,timestamp';
const res = await fetch(`https://graph.instagram.com/me/media?fields=${FIELDS}&limit=12&access_token=${encodeURIComponent(token)}`);
if (!res.ok) {
  console.error(`Instagram API answered ${res.status}. Token expired or permissions missing? Nothing written.`);
  process.exit(1);
}
const { data = [] } = await res.json();

const posts = data
  .filter((m) => m.media_type === 'VIDEO' || m.media_type === 'IMAGE')
  .map((m, i) => ({
    id: `ig-${m.id}`,
    platform: 'instagram',
    mediaType: m.media_type === 'VIDEO' ? 'video' : 'image',
    originalPostURL: m.permalink,
    // Instagram CDN URLs expire. Download and optimise the thumbnail into public/social/ before publishing.
    thumbnail: m.thumbnail_url ?? m.media_url,
    caption: (m.caption ?? '').split('\n')[0].slice(0, 140),
    publishedDate: m.timestamp?.slice(0, 10),
    featured: i === 0,
    displayOrder: 200 + i,
    sourceType: 'api',
    // Held back until a person approves it: flip to true after checking the post may be shown
    published: false,
    imageAlt: (m.caption ?? 'Instagram post from Dharma Boutique Roastery').slice(0, 120),
  }));

writeFileSync(fileURLToPath(new URL('../src/data/social.synced.json', import.meta.url)), JSON.stringify(posts, null, 2) + '\n');
console.log(`Wrote ${posts.length} post(s), all unpublished. Review them in src/data/social.synced.json.`);
