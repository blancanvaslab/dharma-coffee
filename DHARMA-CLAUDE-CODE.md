# Dharma Boutique Roastery | Claude Code master brief

Work directly in the current repository as the creative director, English copywriter, frontend engineer and QA reviewer. Build a working, responsive website for Dharma Boutique Roastery. Implement, run, inspect, refine and test it in this session. A plan, static mockup or code snippets alone are incomplete. Communicate progress and handoff in Indonesian. Write all visitor-facing content in natural English, including navigation, accessibility labels, metadata and error states. Preserve proper names and official product names.

## 1. Creative mandate

**Old Soul, New Energy** is the internal concept. The client describes a long-established minimalist café with its own roasting operation. Introduce it to young coffee drinkers, curious first-time visitors and people who appreciate craft. Build awareness first and make a visit easy. Someone arriving for directions should get there in one tap from the masthead. Someone browsing for pleasure should want to follow the coffee from the roaster to the table.

Imagine an independent coffee magazine designed around an old printed coffee label. Take the quiet spacing and warmth of minimalist design and the stronger type, asymmetry and photography of retro editorial design. Aim for roughly 35% restraint and 65% expressive editorial character. Make the surprise come from a specific detail of roasting and the way the page unfolds. Keep navigation familiar. Use short copy, meaningful motion and tactile print details. Avoid forced slang, faux nostalgia and faux luxury.

## 2. Start with the repository and evidence

1. Read applicable project instructions, inspect git status, routes, package scripts, lockfile, existing brand files and client media. Preserve unrelated work. Follow the existing framework and package manager. For an empty project use Vite, React, TypeScript and CSS with custom properties. Keep dependencies small. Use native CSS and browser APIs for motion where sufficient.
2. Check which MCP tools, browser capabilities and test runners actually exist. Briefly state the plan, then proceed without waiting for routine choices. Do not publish, commit, purchase assets or alter credentials without permission.
3. Open both client references with available browser or research tools. Follow the Google redirect and check the actual business identity. Read the Instagram bio, relevant posts and dates when accessible.
   - https://share.google/FEi1h3Xlr0cxQAnyV
   - https://www.instagram.com/dharmaboutiqueroastery/?hl=en
4. Cross-check official sources, client files and current listings. Record claim, source URL or local file, date checked, evidence and status in docs/facts.md. Distinguish client brief, verified fact, conflicting evidence and unknown. Separate the founding of a business, opening of a café, age of a building, and dates of roasting operations. Never transfer one date to another. Check exact address, directions destination, opening hours, menu, prices, bean origins, tasting notes, facilities and contacts individually. Do not infer same-site roasting from ownership of a roastery.
5. If access fails, record the limitation. Use the supplied brief for general positioning and keep unconfirmed specifics out of public copy, alt text, metadata and structured data. Never invent years, quotes, awards, ratings, family lineage or “oldest” claims. Avoid placeholder text, dead links and fake content. Hide unsupported modules and their navigation links cleanly. Keep missing information in the handoff and continue all independent work.

## 3. Mandatory asset policy

- Use **MCP-Image exclusively** for every AI-generated image, icon, illustration, texture or decorative asset. Never use Highfield or any other generator. Do not substitute hand-coded illustrations, generated SVG artwork or programmatic image synthesis. CSS layout geometry, borders, clipping, typography and interaction code are fine.
- If MCP-Image is unavailable or fails, report it and request direction before using any alternative generator. Continue coding with cleared existing assets and intentional type-led layouts. Never claim a tool ran when it did not.
- Prioritize rights-cleared client photography, footage, original logo and genuine archives. Public availability alone does not grant reuse rights. For existing non-generated icons or artwork search https://www.flaticon.com/ and https://www.magnific.com/ when helpful. Use only their existing licensed assets, never their generation features. Verify commercial use, attribution and modification terms. Save permitted assets locally and include required credits. No hotlinking or unlicensed downloads.
- Never present invented premises, products, staff, machinery or archival photos as Dharma documentation. Use stock only for clearly illustrative generic details. If no logo is supplied, typeset the brand name as live text and note it as provisional. Keep official artwork intact. Request a monochrome variant if required.
- Keep docs/assets.md with filename, placement, source or MCP-Image prompt, rights, attribution, approval status and replacement needs. Do not send private materials to external tools without permission.
- Art direction for real photography: tactile close-ups, natural light, warm but realistic color, candid gestures and careful crops. Avoid synthetic perfection, heavy sepia, fake distressed paper and generic stock smiles.

### MCP-Image production prompts

Use these only where assets are needed. Inspect each output at page size before accepting it. Request isolated transparent art, clean edges, no text, no pseudo-lettering, no added colors. Keep labels in HTML. Use a consistent line weight. Reuse the same motif at different scales.

1. Botanical mark — “Single coffee twig with two leaves and ripe cherries, drawn as a mid-century Indonesian coffee label engraving. Confident sparse hatch marks, generous negative space, readable at 72px. One ink #073F39, transparent background, square composition, no frame, no words.”
2. Roasting chapter — “Wide editorial print illustration of a coffee bean in three stages, from green bean to expanding roast to a split roasted bean. Show the change through contour and increasing hatch density. One ink #F8EACC on transparent background. Three equally spaced silhouettes on one baseline, no labels, no machinery, no historical claims.”
3. Footer — Only with an approved building reference and permission to use it, request a faithful simplified facade engraving in cream ink on transparency. Preserve actual proportions and openings. Omit lettering and invented features. Without that reference reuse the botanical mark or create a typographic footer.

## 4. Visual system

Use exactly three solid authored UI colors, including text, backgrounds, icons, borders, focus states and interactive states. Natural photography and footage can retain their colors. No extra neutrals, gradients, tinted shadows or decorative color variants.

| Token | Value | Role |
| --- | --- | --- |
| Deep Heritage Green | #073F39 | Main ink, immersive sections, footer |
| Warm Buttercream | #F8EACC | Paper, reverse type, breathing space |
| Vintage Olive | #586D32 | Select panels, stamps, emphasis |

Aim for approximately 40% deep green, 45% cream, 15% olive across the page. Pair cream with green or olive. Never set olive text on green or the reverse. Check WCAG AA contrast, including hover and focus. Use solid panels where photos interfere with text.

Use only **Fraunces** and **DM Sans**. Load licensed WOFF2 variable fonts locally where possible, with swap behavior and appropriate fallbacks. Verify actual weights and true italic. Use semibold and bold selectively.

| Element | Family and weight | Desktop | Mobile |
| --- | --- | --- | --- |
| Hero | Fraunces 700 with one 500 italic phrase | 96–144px | 48–72px |
| Chapter heading | Fraunces 600 | 64–96px | 38–54px |
| Editorial quote | Fraunces 500 | 40–64px | 28–38px |
| Verified year | Fraunces 700 | 120–180px | 64–92px |
| Body | DM Sans 400 | 16–19px | 16–18px |
| Navigation | DM Sans 500 | 15–16px | 16px |
| CTA and key facts | DM Sans 600 | 15–18px | 16px |
| Small labels | DM Sans 600 | 12–14px | 12–14px |

Reserve DM Sans 700 for rare emphasis. Use fluid clamp sizing. Hero line height 0.95–1.05, headings 1–1.15, prose 1.55–1.7. Start display tracking around -0.03em, uppercase labels +0.08em, body normal. Check italic overhangs, descenders and word spacing visually. Use balanced heading wraps, pretty paragraph wraps and 45–65 characters per line. Keep spaces between inline styled words. Avoid orphan words, justified prose and fragile hard breaks.

### Layout and optical spacing

Use a centered 12-column desktop grid, 8 columns on tablets and 4 on phones. Let selected images bleed to viewport edges. Use a shared baseline and spacing scale. Adjust visually after rendering.

| Gap | Desktop | Mobile |
| --- | --- | --- |
| Outer gutter | 64–96px | 20–24px |
| Grid gap | 24–32px | 16px |
| Total between chapters | 96–160px | 64–88px |
| Label to heading | 12–20px | 12px |
| Heading to copy | 20–32px | 16–20px |
| Paragraph to paragraph | 12–20px | 12–16px |
| Copy to action | 28–40px | 24px |
| Between images | 16–32px | 12–20px |

Avoid double-padding adjacent sections. Anchor overlap to the grid and keep it away from faces, important details and controls. Compose mobile crops and reading order separately. No repeated zigzag sections, uniform card grids, floating pills, generic component-library styling, random stickers, fake counters or decorative clutter.

## 5. Build the experience in this order

Default to an anchor-linked storytelling homepage. Add separate Story or Menu routes only if verified material warrants them. Keep content in one editable data module. No cart, checkout or reservation flow unless already required by the project. The English lines below are draft creative copy. Keep useful lines, refine against real evidence and read the entire page aloud for repetition.

### Masthead | Recognition and immediate access

Shape the cream masthead like a printed coffee label with a shallow central drop framing the Dharma wordmark. Use a single fine rule. On desktop place Our Story and Roastery on the left, the home link at center, Coffee and a ticket-shaped Visit Us link on the right. Let the header compact on scroll while retaining access. Set scroll offsets so anchors remain visible. Link Visit Us directly to the visit section. If details are unavailable use a working official contact link with an accurate label.

On small screens use a compact wordmark and a labeled Menu button. Open a full-screen green index with cream Fraunces links, small sequential numbers, a clear close control and Instagram. Support Escape, focus containment, focus restoration and closing after selection. Keep essential navigation usable without animation.

### 01 / Hero | Make the roastery unmistakable

H1 “Old Soul. Fresh Roast.” Set the first phrase in bold and the second in medium italic. Supporting line “Dharma Boutique Roastery is a café with a roastery of its own.” Prefer a more specific verified detail if available. Primary link “Explore our story”. Keep “Visit us” available above the fold.

Design a cream opening spread. Let the title occupy the left seven columns and slightly cross the edge of an authentic roaster close-up on the right, only where legible. Frame a circular detail of the drum or cooling tray. Echo this circle later in the roasting chapter and back-to-top seal. If no authentic image exists, use the approved botanical illustration at poster scale. On mobile place the first action before the image. No blocking intro or forced pause.

### 02 / Our Story | Earn interest in the history

“Before your first sip, there was a story.” Use a green spread with a short factual introduction and one striking archival detail. Pair verified years with concise captions. With suitable evidence, let visitors step between archive and present using accessible buttons. Keep all dates readable without interaction. If there are no verified milestones, write one short passage grounded in the client brief and omit the timeline. Never simulate archival proof.

### 03 / Roastery | Create the signature moment

“Before the brew comes the roast.” Transition from the circular detail in the hero to the cooling tray or bean illustration. On wide screens place a sticky visual beside three short scrolling observations. Follow a green bean, its expansion under heat and the roasted bean. Explain one visible change per beat in plain English. Distinguish general roasting education from documented Dharma practices. Use matched real footage or the three-stage MCP-Image engraving. With no media, compose the three stages as a typographic sequence.

Let native scrolling advance the visual without trapping the visitor. Keep paragraphs in the document flow. On phones and reduced motion show a static sequence with captions. Never force the visitor to watch a video to access the next chapter.

### 04 / Coffee | Help someone choose

“What’s in the cup?” Curate verified current products in a horizontal editorial spread with a large product name, genuine image, concise flavor description and price only when current. Provide labeled previous and next buttons, keyboard access and touch scrolling. For a single item use a static feature. Link “View the menu” only to a working current menu. If items are unknown, use a short invitation to ask about the coffee and link to the verified contact. No invented blends, tasting notes or availability.

### 05 / The Space | Slow down

“Stay a little longer.” Give the page a quiet cream interval with one wide genuine café photograph and a smaller offset detail. Use minimal copy about observable details. Avoid unsupported claims about Wi-Fi, seating, work suitability or facilities. Without photography, merge a short invitation into Visit Us.

### 06 / Guest voices | Add trust only with evidence

Use an oversized editorial pull quote when an authentic, attributable, reuse-permitted review is available. Preserve original meaning and label translations. Link to the source. Otherwise omit this chapter. No fake star ratings or empty review controls.

### 07 / Visit Us | Make the next step obvious

“Good coffee is worth the trip.” Use an olive panel with cream type, clear address, opening hours, official contact and a prominent “Get directions” link to the verified location. Test the actual destination. If only Instagram is confirmed, use “Ask us on Instagram” and flag the missing visit details privately. Keep the action visible on phones.

### 08 / Footer | End like a printed poster

Join the visit panel to a deep green footer with a shallow label-shaped edge echoing the masthead. Use the approved facade engraving or botanical mark, one compact navigation line, official social links and a circular “Back to top” control. Finish with a viewport-wide live Dharma wordmark and a small Boutique Roastery line. Fit all letters including italic overhangs at 320px. Keep content legible and avoid repeating the entire visit section. Include necessary asset credits.

## 6. Interaction, engineering and QA

- Use one dominant motion idea per chapter. Keep hover and focus feedback around 150–250ms, short entry transitions around 350–600ms. Prefer transform and opacity. No scroll hijacking, mandatory loader, sound autoplay, fake cursor, excessive parallax or hover-only content. Respect reduced motion and data-saving preferences. Provide pause controls for persistent motion.
- Use semantic landmarks, one H1, ordered headings, skip link, descriptive alt text, empty alt for decoration, visible keyboard focus and at least 44px touch targets. Use real anchors and buttons. Preserve the native back button.
- Supply responsive AVIF/WebP images with dimensions, appropriate sizes and deliberate focal points. Prioritize the hero image. Lazy-load below the fold. Use a lightweight poster for video. Keep essential text visible if motion scripts fail.
- Write an English page title and description, social metadata and favicon. Only include a canonical URL and LocalBusiness structured data when supported by verified production facts. Keep private research notes out of public assets.
- Run the repository's applicable lint, typecheck, tests and production build. Start the site and use available browser tooling to inspect screenshots at 320, 390, 768, 1024 and 1440px. Check the mobile menu, anchors, directions, external links, keyboard order, reduced motion, 200% zoom, images, missing data states and console errors. Check for overflow rather than hiding it globally.
- Review the first fold and full-page rhythm. Are word gaps natural? Is the first CTA visible? Does the hero still work without video? Can visitors recognize the roasting story before reading? Does every decorative shape have a purpose? Fix issues and inspect again. Save representative desktop and phone screenshots outside the production bundle when supported.
- Aim for LCP under 2.5s, CLS under 0.1 and INP under 200ms. Distinguish lab measurements from real-user data. Never claim unperformed checks. If tooling is unavailable, run remaining checks and state the gap.

## 7. Handoff

Update README with exact local start and build commands, asset replacement instructions, content file locations and how hidden sections become visible. Deliver the working implementation, docs/facts.md, docs/assets.md and any available QA screenshots. Summarize in Indonesian what changed, how to preview, tests performed, limitations and the smallest list of client materials needed before launch. Clearly separate a working local preview from launch readiness.
