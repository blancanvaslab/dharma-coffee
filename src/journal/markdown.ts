import { Marked } from 'marked';
import type { Tokens } from 'marked';
import { resolveImage } from './index';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * Markdown → article HTML. The blocks an article can use:
 * - `> quote`                                   pull quote
 * - `> [!NOTE] text`                            short editorial note
 * - `> [!SOURCE] text`                          source reference
 * - `![alt](key "caption")`                     photograph set inside the column
 * - `![alt](wide:key "caption")`                photograph wider than the column
 * - two images in one paragraph                 a two-image spread
 * - headings, lists, links                      as usual; external links open in a new tab
 * Image keys resolve like cover images. Content comes from the project's own Markdown files
 * (or a trusted CMS), not from visitors.
 */
function figure({ href, title, text }: Tokens.Image, inSpread = false): string {
  const wide = href.startsWith('wide:');
  const img = resolveImage(href.replace(/^wide:/, ''));
  if (!img) return '';
  const sizes = inSpread ? '(min-width: 700px) 430px, 46vw' : wide ? '(min-width: 1024px) 880px, 100vw' : '(min-width: 700px) 660px, 100vw';
  const srcset = img.srcSet ? ` srcset="${img.srcSet}" sizes="${sizes}"` : '';
  const cap = title ? `<figcaption>${esc(title)}</figcaption>` : '';
  return `<figure class="fig${wide ? ' fig--wide' : ''}"><img src="${img.src}"${srcset} alt="${esc(text)}" loading="lazy" decoding="async" />${cap}</figure>\n`;
}

const md = new Marked({
  gfm: true,
  renderer: {
    paragraph({ tokens }: Tokens.Paragraph) {
      const images = tokens.filter((t): t is Tokens.Image => t.type === 'image');
      const onlyImages = images.length > 0 && tokens.every((t) => t.type === 'image' || !t.raw.trim());
      if (!onlyImages) return `<p>${this.parser.parseInline(tokens)}</p>\n`;
      if (images.length === 1) return figure(images[0]);
      return `<div class="spread">${images.map((t) => figure(t, true)).join('')}</div>\n`;
    },
    blockquote({ tokens }: Tokens.Blockquote) {
      const inner = this.parser.parse(tokens);
      const aside = /^\s*<p>\[!(NOTE|SOURCE)\]\s*/.exec(inner);
      if (aside) return `<aside class="${aside[1].toLowerCase()}"><p>${inner.slice(aside[0].length)}</aside>\n`;
      return `<figure class="pull"><blockquote>${inner.trim()}</blockquote></figure>\n`;
    },
    image(token: Tokens.Image) {
      return figure(token);
    },
    link({ href, title, tokens }: Tokens.Link) {
      const text = this.parser.parseInline(tokens);
      const t = title ? ` title="${esc(title)}"` : '';
      if (/^https?:\/\//.test(href)) {
        return `<a href="${esc(href)}"${t} target="_blank" rel="noopener noreferrer">${text}<span class="sr-only"> (opens in a new tab)</span></a>`;
      }
      return `<a href="${esc(href)}"${t}>${text}</a>`;
    },
  },
});

export const renderMarkdown = (src: string) => md.parse(src) as string;
