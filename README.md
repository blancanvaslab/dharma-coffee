# Dharma Boutique Roastery website

A single-page, anchor-linked story site: Hero → Our Story → Roastery → Coffee → Visit Us → Footer.
It is built with Vite, React 19, TypeScript, custom CSS (three colour tokens) and GSAP ScrollTrigger.

The creative brief is `DHARMA-CLAUDE-CODE.md`.

## Commands

```bash
npm install          # install dependencies
npm run dev          # local preview at http://localhost:5173
npm run lint         # oxlint
npm run typecheck    # tsc -b
npm run build        # typecheck + production build into dist/
npm run build:preview # client preview with sample stories, in dist-preview/ (noindex)
npm run preview      # serve dist/ at http://localhost:4173
npm run assets       # rebuild WebP art from the MCP-Image sources in assets-src/
```

## Where things live

| What | Where |
| --- | --- |
| **All visitor-facing copy, contact details, hours, bean names** | `src/content.ts` |
| Chapter components and their CSS | `src/components/*.tsx` / `*.css` |
| Tokens, grid, type roles, buttons | `src/styles/base.css` |
| Motion (GSAP, reduced-motion and save-data aware) | `src/motion.ts` |
| Generated artwork (raw) | `assets-src/` (not shipped) |
| Processed artwork | `src/assets/img/` |
| Fact register with sources | `docs/facts.md` |
| Asset register (prompts, rights, approvals) | `docs/assets.md` |
| QA screenshots | `docs/qa/` |

## Buttons and links

Three kinds, defined once in `src/styles/base.css`; the arrow is always `src/components/Arrow.tsx`, never a typed character.

| Class | Looks like | Use for |
| --- | --- | --- |
| `.cta` | text and an arrow | the default standalone link: Read Story, Follow on Instagram |
| `.cta-circle` | text and an arrow in a ring (`.cta-circle__ring`) | opening a whole collection: Explore All, All Stories |
| `.btn` | solid | a visit or a conversion, at most one per section: Get directions |

Arrows: `right` continues inside the site, `out` leaves it, `down` goes further down the page, `left` goes back.
Standalone links carry no underline. Links inside article text, the active tab or filter, and the map credit keep theirs.
A section with its own background sets `--ground`, so the arrow has the right colour when its ring fills.

## Hidden chapters and how to switch them on

There is no verified material for some chapters yet, so they are hidden. A hidden chapter has no section and no navigation link.

| Chapter | Flag in `src/content.ts` | What is needed first |
| --- | --- | --- |
| 05 / The Space | `show.space` | Rights-cleared café photography (one wide shot and one detail) |
| 06 / Guest voices | `show.guestVoices` | An attributable review with permission to reuse it |
| Coffee prices | `show.prices` | A current price list confirmed by the client |

To add The Space or Guest voices, create the component, render it in `src/App.tsx` behind the flag, and add its entry to `nav` in `src/content.ts`.

## Replacing assets

- **Logo:** the wordmark is live text (`brand.wordmark`) and is a provisional placeholder. When the official SVG arrives, swap it into `Masthead.tsx` (`.mast__home`) and `Footer.tsx` (`.foot__word`). Keep the text as the accessible name.
- **Hero cup:** a generated concept image (`docs/assets.md`). To replace it, shoot a cup from straight above, rebuild with `npm run cup` (it expects a round saucer on flat magenta) and check the liquid circle in `src/assets/hero/geometry.json`: the scroll zoom (`src/components/story/dive.ts`) is aimed at it.
- **Roastery stages:** replace `bean-{1,2,3}-green-*.webp`. The relative widths in `Roastery.tsx` (`w` / 912) set how much the bean visibly grows.
- **Generated art:** drop a new MCP-Image output into `assets-src/` and run `npm run assets`. Record every change in `docs/assets.md`.

## Footer wordmark fit

`.foot__word span` uses `font-size: calc((100vw - 2 * gutter) * var(--word-fit, 0.3))`. This was tuned for "Dharma" in Fraunces 700 at opsz 144 and checked at 320–1440px. If the word changes, adjust `--word-fit`.

## Not yet launch-ready

See the handoff notes. The client must approve the generated artwork, supply a logo, and confirm the history details marked as unconfirmed in `docs/facts.md`. Add a canonical URL and LocalBusiness structured data only once the production domain is known.

## Our Story atlas

The 02 / Our Story chapter is a scroll-driven atlas (`src/components/story/`).

- `journey.ts` holds the single scrubbed timeline: camera keyframes, route, checkpoints, chapter state. `render(t)` is pure, so scrolling back plays it in reverse.
- `labels.ts` lists the geographic labels; `content.ts` (`story.milestones`, `story.places`) holds the copy and the checkpoint coordinates.
- The coastline comes from Natural Earth (public domain) through `world-atlas`. Rebuild it with `node scripts/build-map.mjs`.
- The coffee showcase uses **concept** packaging mockups (`src/data/packaging.ts`). Rebuild them with `npm run packs`, and run `npm run check:release` before any public launch.
- The Semarang street close-up comes from OpenStreetMap (© OpenStreetMap contributors, ODbL). Rebuild it with `node scripts/build-city.mjs` (fetches from the Overpass API) and keep the on-page attribution.
- Reduced motion, save-data or a screen under 560px tall shows a still map with the completed route and the cards as a chronological list.
- Dev only: add `?static` to the URL to preview that still layout, and call `document.querySelector('#story').__journeyRender(t)` to inspect any frame.

## Journal and Life at Dharma

- `/journal` and `/journal/<slug>` render Markdown from `content/journal/`: see `docs/journal.md`.
- The social gallery reads `src/data/social.ts`: see `docs/social.md`.
- Section order on the home page: 01 Hero, 02 Our Story, 03 Roastery, 04 Coffee, (05 The Space, hidden), 06 The Journal, 07 Life at Dharma, (08 Guest voices, hidden), 09 Visit Us.
- Dev only: `?journal=empty` and `?social=empty` preview the empty states.
