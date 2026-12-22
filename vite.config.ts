import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';
import type { Plugin } from 'vite';
import { createReadStream, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { marked } from 'marked';
import { parseArticle } from './src/journal/parse.ts';

const root = process.cwd();

/**
 * Development only: serves placeholder clips from /dev-fixtures at /__fixtures/*.
 * They are never copied into the build, so they cannot reach the live site.
 */
function devFixtures(): Plugin {
  const dir = resolve(root, 'dev-fixtures');
  const types: Record<string, string> = { mp4: 'video/mp4', jpg: 'image/jpeg', webp: 'image/webp' };
  return {
    name: 'dharma-dev-fixtures',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__fixtures', (req, res, next) => {
        const name = decodeURIComponent((req.url ?? '').split('?')[0]).replace(/^\/+/, '');
        const file = join(dir, name);
        if (!/^[\w.-]+$/.test(name) || !existsSync(file)) return next();
        res.setHeader('Content-Type', types[name.split('.').pop() ?? ''] ?? 'application/octet-stream');
        res.setHeader('Accept-Ranges', 'none');
        createReadStream(file).pipe(res);
      });
    },
  };
}

/**
 * What of an article file may reach a browser.
 * - Always: the editors' `draftNote` is removed, in development and in every build.
 * - Public build: unpublished articles become an empty module, so a draft's text never ships inside
 *   the JavaScript. (VITE_SHOW_DRAFTS=true builds the client preview, which keeps them.)
 */
function articleSource(env: Record<string, string>): Plugin {
  let keep = env.VITE_SHOW_DRAFTS === 'true';
  return {
    name: 'dharma-article-source',
    enforce: 'pre',
    configResolved(config) {
      if (config.command === 'serve') keep = true;
    },
    load(id) {
      if (!/\/content\/journal\/[^/]+\.md\?(.*&)?raw/.test(id)) return null;
      const src = readFileSync(id.split('?')[0], 'utf8');
      const published = /^published:\s*true\s*$/m.test(src.split(/\r?\n---/)[0]);
      return `export default ${JSON.stringify(keep || published ? src.replace(/^draftNote:.*\r?\n/m, '') : '')}`;
    },
  };
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * Build only: writes dist/journal/index.html and dist/journal/<slug>/index.html with each page's own
 * title, description, Open Graph tags and (for published, verified articles) Article JSON-LD,
 * so link previews and crawlers get them without running JavaScript. The app takes over on load.
 */
function journalPrerender(env: Record<string, string>): Plugin {
  const site = env.VITE_SITE_URL?.replace(/\/$/, '');
  const drafts = env.VITE_SHOW_DRAFTS === 'true';
  let out = '';
  return {
    name: 'dharma-journal-prerender',
    apply: 'build',
    configResolved(config) {
      out = resolve(root, config.build.outDir);
    },
    closeBundle() {
      let shell = readFileSync(join(out, 'index.html'), 'utf8');
      if (drafts) {
        // client preview: no page of it belongs in a search engine
        shell = shell.replace('</head>', '  <meta name="robots" content="noindex, nofollow" />\n  </head>');
        writeFileSync(join(out, 'index.html'), shell);
      }
      const dir = resolve(root, 'content/journal');
      const articles = readdirSync(dir)
        .filter((f) => f.endsWith('.md'))
        .map((f) => parseArticle(readFileSync(join(dir, f), 'utf8'), f.replace(/\.md$/, '')))
        .filter((a) => a.published || drafts);

      const page = (path: string, title: string, description: string, type: string, extra = '', text = '') => {
        let html = shell
          .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`)
          .replace(/(<meta\s+name="description"\s+content=")[^"]*(")/, `$1${esc(description)}$2`)
          .replace(/(<meta\s+property="og:title"\s+content=")[^"]*(")/, `$1${esc(title)}$2`)
          .replace(/(<meta\s+property="og:description"\s+content=")[^"]*(")/, `$1${esc(description)}$2`)
          .replace(/(<meta\s+property="og:type"\s+content=")[^"]*(")/, `$1${type}$2`);
        const head = [site ? `<link rel="canonical" href="${site}${path}" />` : '', site ? `<meta property="og:url" content="${site}${path}" />` : '', extra]
          .filter(Boolean)
          .join('\n    ');
        if (head) html = html.replace('</head>', `    ${head}\n  </head>`);
        if (text) html = html.replace('<div id="root"></div>', `<div id="root"></div>\n    <noscript>${text}</noscript>`);
        const target = join(out, path, 'index.html');
        mkdirSync(dirname(target), { recursive: true });
        writeFileSync(target, html);
      };

      page('/journal', 'The Dharma Journal · Dharma Boutique Roastery', 'Stories, discoveries, and little details from the world of Dharma.', 'website');
      // the whole article in plain HTML, for a browser where scripts do not run
      const plain = (a: (typeof articles)[number]) =>
        `<article style="max-width:40rem;margin:0 auto;padding:3rem 1.25rem;line-height:1.7"><p><a href="/journal">Back to Journal</a></p><h1>${esc(a.title)}</h1><p>${esc(a.excerpt)}</p>${marked.parse(a.content.replace(/^!\[.*\]\(.*\)$|\[!\w+\] ?/gm, ''), { async: false })}</article>`;
      for (const a of articles) {
        const ld =
          a.published && a.verified
            ? `<script type="application/ld+json">${JSON.stringify({
                '@context': 'https://schema.org',
                '@type': 'Article',
                headline: a.title,
                description: a.excerpt,
                datePublished: a.publishDate,
                ...(a.author ? { author: { '@type': 'Person', name: a.author } } : {}),
                publisher: { '@type': 'Organization', name: 'Dharma Boutique Roastery' },
                ...(site ? { mainEntityOfPage: `${site}/journal/${a.slug}` } : {}),
              }).replace(/</g, '\\u003c')}</script>`
            : '';
        const robots = a.published || drafts ? '' : '<meta name="robots" content="noindex" />';
        page(`/journal/${a.slug}`, a.seoTitle ?? `${a.title} · The Dharma Journal`, a.seoDescription ?? a.excerpt, 'article', [robots, ld].filter(Boolean).join('\n    '), plain(a));
      }
      console.log(`journal: prerendered /journal and ${articles.length} article page(s)`);
    },
  };
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, root, 'VITE_');
  return { plugins: [react(), devFixtures(), articleSource(env), journalPrerender(env)] };
});
