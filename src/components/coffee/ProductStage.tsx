import { coffee } from '../../content';
import { nameBox, packs } from '../../data/packaging';

/**
 * The bag above the dial, seen straight on and always at rest: no tilt, no pointer movement.
 * All three category bags are mounted and one is shown, so a change of category never waits for
 * an image. Within a category only the printed name changes.
 */
export default function ProductStage({ collection, name }: { collection: string; name: string }) {
  return (
    <div className="coffee__stage">
      <div className="pack" data-bag>
        {coffee.collections.map(({ id }) => {
          const pack = packs[id];
          const shown = id === collection;
          return (
            <div key={id} className="pack__face" data-shown={shown || undefined} aria-hidden={!shown}>
              <img
                src={pack.src}
                srcSet={`${pack.src} 406w, ${pack.srcLarge} 748w`}
                sizes="(max-width: 767px) 210px, 320px"
                width={pack.width}
                height={pack.height}
                alt={shown ? `${pack.alt}, labelled ${name}` : ''}
                loading="lazy"
                decoding="sync" /* never a frame with the new type and no bag */
                draggable={false}
              />
              {pack.status === 'concept' && (
                <span className={`pack__name pack__name--${pack.ink}`} style={nameBox} aria-hidden="true">
                  {shown && (
                    <span key={name} data-long={name.length > 18 || undefined}>
                      {name}
                    </span>
                  )}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
