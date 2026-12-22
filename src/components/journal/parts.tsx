import type { Article } from '../../journal';
import { resolveImage } from '../../journal';

/**
 * Cover image in a fixed-ratio frame (no layout shift). With no cover, a typeset plate
 * carries the category instead, so a layout never shows an empty box.
 */
export function Cover({
  a,
  sizes,
  ratio = '4 / 3',
  eager = false,
  reveal = true,
  badge = true,
}: {
  a: Article;
  sizes: string;
  ratio?: string;
  eager?: boolean;
  reveal?: boolean;
  badge?: boolean;
}) {
  const img = resolveImage(a.coverImage);
  return (
    <div className="jcover" style={{ aspectRatio: ratio }} data-img-reveal={reveal ? '' : undefined}>
      {img ? (
        <img
          src={img.src}
          srcSet={img.srcSet}
          sizes={sizes}
          alt={a.imageAlt ?? ''}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          style={{ objectPosition: a.coverFocus }}
        />
      ) : (
        <div className="jcover__plate" aria-hidden="true">
          <span>{a.category}</span>
        </div>
      )}
      {badge && !a.published && <span className="jcover__draft label">Draft</span>}
    </div>
  );
}
