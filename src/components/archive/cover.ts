import { resolveImage } from '../../journal';
import type { Article } from '../../journal';

/** How wide the one cover is shown. */
export const SIZES = '(min-width: 1600px) 640px, (min-width: 768px) 42vw, 92vw';

/** Fetches and decodes a cover, so it is ready before it is shown. Never rejects. */
export async function decodeCover(a: Article): Promise<void> {
  const img = resolveImage(a.coverArt ?? a.coverImage);
  if (!img) return;
  const im = new Image();
  im.sizes = SIZES;
  if (img.srcSet) im.srcset = img.srcSet;
  im.src = img.src;
  await im.decode().catch(() => {});
}
