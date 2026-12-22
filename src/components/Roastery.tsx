import type { CSSProperties } from 'react';
import { roastery } from '../content';
import b1s from '../assets/img/bean-1-green-400.webp';
import b1l from '../assets/img/bean-1-green-800.webp';
import b2s from '../assets/img/bean-2-green-400.webp';
import b2l from '../assets/img/bean-2-green-800.webp';
import b3s from '../assets/img/bean-3-green-400.webp';
import b3l from '../assets/img/bean-3-green-800.webp';
import './Roastery.css';

/* Natural pixel sizes of each trimmed engraving. The relative widths carry the story:
   the bean visibly grows from stage to stage. */
const beans = [
  { s: b1s, l: b1l, w: 612, h: 454 },
  { s: b2s, l: b2l, w: 871, h: 701 },
  { s: b3s, l: b3l, w: 912, h: 746 },
];

const scale = (w: number) => ({ '--w': (w / 912).toFixed(3) }) as CSSProperties;

/**
 * 03 / Roastery
 * Wide screens with motion (.motion-ok): one pinned stage. The stage name is printed
 * across the page, the drum window sits on top of it, and scrolling walks the bean
 * through three stages.
 * Everywhere else: three plain cards, each with its own engraving.
 */
export default function Roastery() {

  return (
    <section id="roastery" className="roastery" aria-labelledby="roastery-title">
      <div className="grid roastery__head">
        <h2 id="roastery-title" className="chapter-title roastery__title" data-reveal>
          Before the brew <em>comes the roast.</em>
        </h2>
        <p className="prose roastery__intro" data-reveal>
          {roastery.intro}
        </p>
      </div>

      <div className="roastery__stage" data-roast data-stage="0">
        {/* Giant stage word behind the window */}
        <div className="roastery__words" aria-hidden="true">
          {roastery.beats.map((beat, i) => (
            <span key={beat.n} className="roastery__word" data-word={i}>
              {beat.name}
            </span>
          ))}
        </div>

        {/* Drum window */}
        <div className="roastery__window" aria-hidden="true">
          <svg className="roastery__dial" viewBox="0 0 200 200" focusable="false">
            <circle cx="100" cy="100" r="99" className="roastery__dial-line" />
            <circle cx="100" cy="100" r="92" className="roastery__dial-track" />
            <circle
              cx="100"
              cy="100"
              r="92"
              className="roastery__dial-progress"
              pathLength="1"
              transform="rotate(-90 100 100)"
              data-dial
            />
          </svg>
          {beans.map((b, i) => (
            <img
              key={i}
              className="roastery__bean"
              data-bean={i}
              src={b.l}
              srcSet={`${b.s} 400w, ${b.l} 800w`}
              sizes="30vw"
              width={b.w}
              height={b.h}
              style={scale(b.w)}
              alt=""
              loading="lazy"
              decoding="async"
            />
          ))}
        </div>

        {/* The observations: real content, read once */}
        <ol className="roastery__beats">
          {roastery.beats.map((beat, i) => (
            <li key={beat.n} className={`roastery__beat${i === 0 ? ' is-active' : ''}`} data-beat={i}>
              <figure className="roastery__beat-figure">
                <img
                  src={beans[i].s}
                  srcSet={`${beans[i].s} 400w, ${beans[i].l} 800w`}
                  sizes="60vw"
                  width={beans[i].w}
                  height={beans[i].h}
                  style={scale(beans[i].w)}
                  alt={beat.alt}
                  loading="lazy"
                  decoding="async"
                />
              </figure>
              <h3 className="roastery__beat-name">{beat.name}</h3>
              <p className="roastery__beat-text">{beat.text}</p>
            </li>
          ))}
        </ol>

        {/* Stage index with a progress rule (motion mode only) */}
        <ol className="roastery__steps" aria-hidden="true">
          {roastery.beats.map((beat, i) => (
            <li key={beat.n} className={`roastery__step${i === 0 ? ' is-active' : ''}`} data-step={i}>
              <span className="roastery__step-n">{beat.n}</span>
              <span className="label">{beat.name}</span>
            </li>
          ))}
          <li className="roastery__step-bar">
            <span data-roast-bar />
          </li>
        </ol>
      </div>

      <div className="grid">
        <p className="roastery__note">{roastery.note}</p>
      </div>
    </section>
  );
}
