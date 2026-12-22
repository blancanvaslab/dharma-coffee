import type { ComponentType } from 'react';

type Page = ComponentType<{ slug: string }>;
let page: Page | undefined;

/** Fetches the article page (its own chunk, it carries the Markdown renderer). */
export const loadArticle = () =>
  import('./ArticlePage').then((m) => {
    page = m.default;
    return m;
  });

/** The article page if it is already here, so it can render at once instead of suspending. */
export const articleNow = () => page;
