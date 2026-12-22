import { useId } from 'react';
import type { Postmark as Kind } from '../../journal';
import botanical from '../../assets/img/botanical-cream-160.webp';
import Stamp from './Stamp';

const wave = (y: number) => `M0 ${y}q7-6 14 0t14 0 14 0 14 0 14 0`;

/**
 * Printed postal ornament, chosen per article (`postmark:` in its front matter).
 * It names the journal and nothing else: no dates, no post office, nothing that could pass for a real cancellation.
 */
export default function Postmark({ kind }: { kind: Kind }) {
  const ring = useId();
  if (kind === 'botanical') {
    return (
      <span className="postmark postmark--botanical" aria-hidden="true">
        <Stamp cols={4} rows={5}>
          <img src={botanical} width={160} height={182} alt="" loading="lazy" />
        </Stamp>
      </span>
    );
  }
  return (
    <svg className={`postmark postmark--${kind}`} viewBox={kind === 'cancel' ? '0 0 136 84' : '0 0 70 36'} aria-hidden="true" focusable="false">
      {kind === 'cancel' ? (
        <>
          <defs>
            <path id={ring} d="M42 42m-30 0a30 30 0 1 1 60 0a30 30 0 1 1-60 0" />
          </defs>
          <circle cx="42" cy="42" r="40" />
          <circle cx="42" cy="42" r="25" />
          <text className="postmark__ring">
            <textPath href={`#${ring}`} textLength="182" lengthAdjust="spacing">
              THE DHARMA JOURNAL ·
            </textPath>
          </text>
          <text className="postmark__name" x="42" y="40">
            Beyond
          </text>
          <text className="postmark__name" x="42" y="51">
            the Cup
          </text>
          <g transform="translate(80 24)" clipPath="inset(0 14px 0 0)">
            {[4, 13, 22, 31].map((y) => (
              <path key={y} d={wave(y)} />
            ))}
          </g>
        </>
      ) : (
        [5, 14, 23, 32].map((y) => <path key={y} d={wave(y)} />)
      )}
    </svg>
  );
}
