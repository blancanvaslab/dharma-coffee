# Life at Dharma: how to manage the social gallery

The gallery reads one list of posts and does not care where they came from (`src/social/provider.ts`). Never invent posts, captions or numbers. Only show content Dharma owns or has permission to show.

## Data shape
`src/social/types.ts`: `id`, `platform`, `mediaType`, `originalPostURL`, `thumbnail`, `videoSource`, `caption`, `publishedDate`, `featured`, `displayOrder`, `sourceType`, `published`, `imageAlt`.

## Add a new Reel (manual files)
1. Get the video from Dharma (with permission to host it). Export H.264 MP4, vertical 9:16, about 540×960 or 720×1280, short, ideally under 4 MB. Example with ffmpeg:
   `ffmpeg -i in.mov -vf scale=720:-2 -c:v libx264 -crf 28 -preset slow -movflags +faststart public/social/roast-morning.mp4`
   (Keep the audio track if you want sound; it never autoplays and starts muted.)
2. Make a poster: a 9:16 `.webp` or `.jpg` (about 540×960) in `public/social/`.
3. Add an entry to `manualPosts` in `src/data/social.ts` (an example is in the file comment). Set `sourceType: 'manual'`, `published: true`, a short `caption`, an `imageAlt`, and the real `originalPostURL` of the Instagram post.
4. Order with `displayOrder` (lower first).

## Official Instagram embeds
Use `sourceType: 'embed'`, the post's `originalPostURL`, and a `thumbnail` (the gallery shows it, and loads Instagram's own `embed.js` only when a visitor opens that clip). If the embed script fails, the lightbox links to the original post instead. Leave `videoSource` out.

## Replace thumbnails and videos
Replace the files in `public/social/` and keep the same file names, or change the paths in `src/data/social.ts`.

## Unpublish
Set `published: false` (or delete the entry). With no published posts the section shows an honest empty state and a link to the Instagram account.

## Future Instagram API sync (not active)
`scripts/sync-instagram.mjs` is a **scaffold that has not been run against the real API**, because no credentials exist. Do not describe the site as auto-syncing until it has been tested.
- Needs an Instagram professional account connected through Meta's official Instagram API, and an access token (kept in an environment variable on a server or CI job, never in the repo or the front end).
- Run `INSTAGRAM_ACCESS_TOKEN=… npm run sync:instagram`. It writes `src/data/social.synced.json` with every post `published: false`, so a person approves each one.
- It does not download or re-host videos. Instagram image links expire, so save thumbnails into `public/social/` before publishing.
- Check Meta's current terms, permissions and token refresh rules before relying on it.

## Development placeholders
While running `npm run dev` with no real posts, four clearly labelled placeholder clips (from `dev-fixtures/`) fill the gallery so the player can be tested. They are served only by the dev server and are never built into the site. Add `?social=empty` to the URL to preview the empty state.
