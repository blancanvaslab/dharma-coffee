# The Dharma Journal: how to manage articles

Articles are Markdown files in `content/journal/`. One file = one article. The page layouts never contain article text.

## Add a new article
1. Copy any file in `content/journal/` and rename it. The file name becomes the URL: `kopi-tubruk.md` → `/journal/kopi-tubruk`. Use lowercase letters, digits and hyphens only.
2. Edit the front matter (the block between the `---` lines):

| Field | Meaning |
| --- | --- |
| `title` | Headline. Required. |
| `emphasis` | Part of the title to set in italic on the article page, copied exactly from the title (`the Simplest Cup`). Optional. |
| `excerpt` | One or two sentences, shown on cards and as the default search/share description. |
| `category` | One of: Heritage, Coffee Knowledge, Behind the Roast, Coffee Culture, Inside Dharma. |
| `synopsis` | Two or three short lines for the postcard on the home page. Optional: falls back to `excerpt`. |
| `coverImage` | Image key (see below) or a full image URL. Optional: with none, a typeset plate is shown. |
| `coverFocus` | Which part of the cover to keep when it is cropped, as `x% y%` (`52% 70%`). Optional: centre. |
| `postmark` | Printed ornament on the home page postcard: `cancel`, `waves` or `botanical`. Optional. Use it on some cards, not all, and never add dates or a post office name: it is decoration, not a real cancellation. |
| `imageAlt` | Description of the cover for screen readers. |
| `coverCredit` | Caption under the cover, e.g. a photographer credit. |
| `coverShape` | `landscape` (default), `square` or `portrait`: how the cover is framed on the article page. |
| `signoff` | `false` leaves out "From our roastery, Dharma Boutique Roastery" at the end. It is also left out whenever `author` is filled, so guest stories are never signed by Dharma. |
| `publishDate` | `YYYY-MM-DD`. Required when `published: true`. **Never invent a date.** |
| `author` | Name, or leave empty. Shown only when filled. |
| `featured` | `true` puts it on the contact sheet at the top of `/journal`. |
| `featuredOrder` | Its place on the contact sheet, `1` first. |
| `shortLabel` | One or two words for its panel on the contact sheet. Falls back to the category. |
| `imagePosition` | Which part of the picture the narrow panel on the contact sheet shows, from left (`0%`) to right (`100%`). Optional. |
| `coverArt`, `coverGround` | A transparent engraving shown whole in the archive instead of the cropped cover, and the paper under it (`cream` or `olive`). Optional. |
| `postcard` | `1`, `2` or `3`: its place among the three postcards on the home page. |
| `order` | Order of undated drafts, `1` first. Ignored once the article has a `publishDate`. |
| `published` | `true` = live. `false` = draft. |
| `verified` | `true` only after the Dharma team has checked every fact. Controls structured data (see below). |
| `seoTitle`, `seoDescription` | Optional overrides for the page title and description. |
| `draftNote` | Internal note for editors. It stays in this file: the build and the dev server remove it, so no page can show it. |

3. Write the body in Markdown under the second `---`.
   - `## Heading` for sections. `**bold**`, `*italic*`, `[links](https://…)`, lists.
   - `1. step` for ordered lists, `### Heading` for smaller headings.
   - `> A quote` becomes a **pull quote**.
   - `> [!NOTE] text` is a short editorial note, `> [!SOURCE] text` a source reference.
   - `![Alt text](image-key "Caption")` is a photograph **inside the column**, `![Alt text](wide:image-key "Caption")` one **wider than the column**.
   - Two images on one line become a **two-image spread**.
4. Reading time is calculated automatically (about 220 words a minute).

## Edit an existing article
Edit its `.md` file. Changing the file name changes the URL, so prefer to leave it.

## Publish or unpublish
- Publish: set `published: true`, add a real `publishDate`, and check `verified`.
- Unpublish: set `published: false`.
- Drafts show in development and are **stripped from production builds** (their text is not in the JavaScript, and no page is generated). To build a review copy that includes drafts (they get `noindex`): `VITE_SHOW_DRAFTS=true npm run build`.

## Images
Cover and inline images are looked up by key:
- Generated artwork lives in `src/assets/journal/` as a `-640.webp` / `-1280.webp` pair; the key is the name without the size (`kopi-tubruk`). They are produced by `npm run assets` from `assets-src/journal-*.jpg`.
- Any file in `src/assets/img/` works by its exact name (`bean-3-green-800`).
- A full URL (`https://…`) or a root path (`/photos/x.webp`, from `public/`) also works.
- Illustrations made for the site must say so in `coverCredit`. Use real photography as soon as Dharma supplies it.

## SEO and structured data
Each article page gets its own title, description, Open Graph tags and (when `VITE_SITE_URL` is set at build time) a canonical link. `Article` structured data (JSON-LD) is written **only** for articles that are `published: true` and `verified: true`.

Set the real domain when building for production:
`VITE_SITE_URL=https://your-domain npm run build`

## Hosting note
`/journal` and `/journal/<slug>` are real URLs. Static pages are generated for them, but the host must also send unknown paths to `index.html` (a "single page app fallback"), or the home page's own 404 handling will not run. Most hosts have a one-line setting for this.

## Using a CMS later
`src/journal/index.ts` is the only file that knows where articles come from. Replace `load()` with a fetch from a CMS that returns the same `Article` shape (see `src/journal/parse.ts`), and nothing else changes.

## Current content
The eighteen articles in `content/journal/` are **drafts** of general coffee education and a short history built only from `docs/facts.md`. None is published, none has a date, and the Dharma team should review all of them first. Their illustrations are AI-generated (MCP-Image) and are not photographs of Dharma.

## Postcards on the home page

"Beyond the Cup" is a stack of up to three stories to browse by hand: those with `postcard: 1`, `2` and `3` first, then the newest. Drag or swipe the front card, use the arrows, or press the left and right arrow keys. The number of marks follows the number of stories. With two stories the stack has two cards, with one there are no controls, and with nothing published a single card points to Instagram.

- `src/components/journal/usePostcardDeck.ts` holds the movement: resting positions, drag, thresholds and timing. Only the front card can be focused or clicked.
- `src/components/journal/Stamp.tsx` draws the perforated stamps from a number of holes per side, so the holes stay round and evenly spaced.

## Sample stories and the client preview

An article with `published: false` is a sample. Who sees it:

| | Samples | Search engines |
| --- | --- | --- |
| `npm run dev` | shown (`?journal=empty` hides them) | not applicable |
| `npm run build:preview` → `dist-preview/` | shown, with one small notice | every page is `noindex` |
| `npm run build` → `dist/` | left out completely, text included | allowed |

The preview switch is `VITE_SHOW_DRAFTS` in `.env.preview`. To approve a story for the public site, set `published: true` and a `publishDate` in its file.

## The article page

`src/pages/ArticlePage.tsx`, with its parts in `src/components/article/`.

- **The letter.** Every article is a cream sheet on the green page. The layout follows the content: title length sets the type size, and author, date, cover and sign-off appear only when the file has them.
- **Cover.** `CoverSpread.tsx` shows about 78% of the paper's width (88% on phones) and opens to the full width in the first scroll. Reduced motion keeps it still.
- **Coffee glass.** Measures the article body only. In the right margin from 700px; on phones it stands in the masthead while the story is being read.
- **Back button and reader's place** (`src/place.ts`). Every page keeps its scroll position, the postcard on top and the open panel, chosen title and number of titles on show in the archive (search, category and order are in its address) in its own browser history entry; the archive's category and order are in its address. A story also remembers which page it was opened from, and Back returns to that same entry: "Back to Beyond the Cup", "Back to Journal" or "Previous Story". Opened directly or in a new tab there is nothing to go back to, so it links to `/journal`. Nothing is added to shared URLs, and new articles need no set-up.
- **Another story?** Up to three other visible articles, same category first, on the home page's postcards (`PostcardDeck.tsx`). With one there are no controls; with none, a link back to the journal.
- **Postcard to article.** `openStory` in `src/router.ts` uses the View Transitions API. Without it, with reduced motion, or if the article page takes more than 0.3 s to load, the page simply changes.
- Without JavaScript, the built page of each article shows its full text in plain HTML.
- `draftNote` never reaches the browser. A draft in the client preview carries one quiet line: "Preview, not yet published".

## The archive page (`/journal`)
Files: `src/pages/JournalIndex.tsx` and `src/components/archive/`. The line beside the headline is `journal.archiveIntro` in `src/content.ts`.

- **Contact sheet.** With ten or more visible articles it shows five, with six to nine it shows three, below that all of them. Chosen by `featured` and `featuredOrder`; missing places are filled with the newest.
- **Its movement** (`useSheetMotion.ts`). Pictures are laid out once, at their open size, and frames only uncover more or less of them. All frames share one clock, so gaps and total width never change and an interruption carries on smoothly. `SPEED` sets the pace.
- **More stories.** The rest, five titles at first and five more with "Show more stories", with one cover beside them. The list stays five titles tall (`useListWindow.ts`): new titles glide in inside it and earlier ones are reached by scrolling it, so the section never grows and the page never moves. On phones the cover opens under the chosen title and the list simply grows. As soon as a category or a search is active the list looks through every article, including those on the contact sheet.
- **Selecting and opening.** Pointing, keyboard focus or a first tap selects a story. A click on the selected one, or its "Read story" stamp, opens it.
- **Search** reads titles, categories, short labels, excerpts and full text. All words must appear; matches in the title come first.
- **Address.** `q`, `category` and `sort=oldest` are in the URL and can be shared. The open panel, the chosen title, the number of titles on show and how far the list was scrolled are kept with the browser's history entry, for Back, Forward and a refresh.
- **Order.** A "Newest first / Oldest first" switch appears under the list once at least two articles have a `publishDate`.
- **Drafts.** `published: false` is the only switch: the article is then visible on localhost and in `npm run build:preview`, and its text is left out of `npm run build`. The archive says so once, under the list. Cover files of drafts are still copied into the public build's assets folder, though no page shows them.
