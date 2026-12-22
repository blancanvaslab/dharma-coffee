import Arrow from './Arrow';
import { useEffect, useRef, useState } from 'react';
import { contact, story } from '../content';
import { mapLabels } from './story/labels';
import { createJourney } from './story/journey';
import './Story.css';

const GRID_LABELS = 16;
type City = typeof import('../data/city');

/**
 * Our Story: The Journey of Dharma.
 * A full-bleed atlas drawn from Natural Earth land and, for the last chapter, OpenStreetMap
 * streets of Semarang. With motion, the section pins and the scroll flies the camera from the
 * archipelago to Cimahi, along to Semarang and down to Wotgandul Barat. Each chapter is a
 * postcard that floats beside its checkpoint, tied to it by a leader line. With reduced motion
 * or a short screen it is a still map followed by the same cards in order.
 * All of it is driven by story/journey.ts; React renders once.
 */
export default function Story() {
  const root = useRef<HTMLElement>(null);
  const m = story.milestones;
  const [land, setLand] = useState('');
  const [city, setCity] = useState<City | null>(null);

  useEffect(() => (root.current ? createJourney(root.current) : undefined), []);
  // Tell the journey when the coastline or the streets have arrived, so it can measure them
  useEffect(() => {
    root.current?.dispatchEvent(new Event('journey:data'));
  }, [land, city]);
  useEffect(() => {
    let live = true;
    import('../data/atlas-land').then((mod) => live && setLand(mod.land));
    import('../data/city').then((mod) => live && setCity(mod));
    return () => {
      live = false;
    };
  }, []);

  return (
    <section ref={root} id="story" className="story on-dark" aria-labelledby="story-title" data-active="-1">
      <div className="story__pin" data-story-pin>
        <div className="story__intro-block" data-intro>
          <h2 id="story-title" className="chapter-title story__title">
            Before your first sip, <em>there was a story.</em>
          </h2>
          <p className="prose story__intro">{story.intro}</p>
          <p className="story__cue" aria-hidden="true">
            Scroll to follow the journey <Arrow to="down" />
          </p>
        </div>

        <div className="story__map" data-map>
          <svg className="story__land" aria-hidden="true" focusable="false">
            <g data-cam>
              <path d={land} className="story__land-path" />
            </g>
          </svg>

          <svg className="story__city" aria-hidden="true" focusable="false" data-city-svg>
            <g data-city>
              {city && (
                <>
                  <path className="story__street story__street--regional" d={city.city.regional} data-street="regional" />
                  <path className="story__street story__street--local" d={city.city.local} data-street="local" />
                  <path className="story__river" d={city.city.river} data-street="minor" />
                  <path className="story__rail" d={city.city.rail} data-street="minor" />
                  <path className="story__street story__street--minor" d={city.city.minor} data-street="minor" />
                  <path className="story__street story__street--major" d={city.city.major} data-street="major" />
                  <path className="story__street story__street--home" d={city.city.home} data-street="minor" />
                </>
              )}
            </g>
          </svg>

          <svg className="story__overlay" aria-hidden="true" focusable="false">
            <path className="story__grid" data-grid />
            <mask id="story-route-mask" maskUnits="userSpaceOnUse" x="-20000" y="-20000" width="60000" height="60000">
              <path data-route-mask className="story__route-mask" />
            </mask>
            <path data-route className="story__route" mask="url(#story-route-mask)" />
            {m.map((item) => (
              <g key={item.year} className="story__leader" data-leader>
                <path className="story__leader-halo" />
                <path className="story__leader-line" />
                <circle className="story__leader-end" r="3" />
              </g>
            ))}
          </svg>

          <div className="story__layer" aria-hidden="true">
            {Array.from({ length: GRID_LABELS }, (_, i) => (
              <span key={i} className="story__grid-label" data-grid-label />
            ))}
            {mapLabels.map((l, i) => (
              <span key={i} className={`story__geo story__geo--${l.kind}`} data-label>
                <span>{l.text}</span>
              </span>
            ))}
            {city?.cityStreetLabels.map((l) => (
              <span
                key={l.text}
                className={`story__street-label${l.water ? ' story__street-label--water' : ''}${l.home ? ' story__street-label--home' : ''}`}
                data-city-label
                data-x={l.x}
                data-y={l.y}
                data-angle={l.angle}
                data-home={l.home || undefined}
              >
                <span>{l.text}</span>
              </span>
            ))}
            {city?.cityPlaceLabels.map((l) => (
              <span key={l.text} className={`story__place-label story__place-label--${l.kind}`} data-city-label data-x={l.x} data-y={l.y} data-angle="0">
                <span>{l.text}</span>
              </span>
            ))}
          </div>

          {(['cimahi', 'semarang', 'no14'] as const).map((key) => {
            const place = story.places[key];
            const chapter = m.findIndex((c) => c.at === key);
            return (
              <button
                key={key}
                type="button"
                className={`story__marker story__marker--${key}`}
                data-marker={key}
                data-go={chapter}
                data-state="next"
                aria-label={`${m[chapter].year}: ${place.name}`}
              >
                <span className="story__marker-today" aria-hidden="true" />
                <span className="story__marker-ring" aria-hidden="true" />
                <span className="story__marker-dot" aria-hidden="true" />
                {key !== 'no14' && (
                  <span className="story__marker-label" aria-hidden="true">
                    {place.name}
                  </span>
                )}
              </button>
            );
          })}

          <span className="story__traveller" data-traveller aria-hidden="true" />
          <span className="story__frame" data-frame aria-hidden="true" />

          <p className="story__region" data-region data-chrome aria-hidden="true">
            Indonesian Archipelago
          </p>

          <svg className="story__compass" viewBox="0 0 64 64" aria-hidden="true" focusable="false" data-chrome>
            <circle cx="32" cy="32" r="22" />
            <circle cx="32" cy="32" r="18" className="story__compass-dash" />
            <path d="M32 6 L36 32 L32 58 L28 32 Z" className="story__compass-needle" />
            <path d="M32 6 L36 32 L28 32 Z" className="story__compass-north" />
            <path d="M8 32 H56" />
          </svg>

          <div className="story__legend" data-chrome>
            <div className="story__scale" aria-hidden="true">
              <span className="story__scale-bar" data-scale-bar />
              <span className="story__scale-text" data-scale-text>
                100 km
              </span>
            </div>
            <p className="story__route-note" aria-hidden="true" data-route-note>
              {story.routeNote}
            </p>
            <p className="story__osm" data-osm>
              <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">
                Streets © OpenStreetMap contributors
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </p>
          </div>
        </div>

        <ol className="story__cards" data-cards>
          {m.map((item, i) => {
            const last = i === m.length - 1;
            return (
              <li key={item.year} className={`story__card${last ? ' story__card--destination' : ''}`} data-card={i}>
                <p className="story__card-year">{item.year}</p>
                <h3 className="story__card-place">{last ? story.destination.name : item.place}</h3>
                <p className="story__card-text">{item.card}</p>
                {last && (
                  <div className="story__visit">
                    <address className="story__address">
                      {contact.addressLines.map((line) => (
                        <span key={line}>{line}</span>
                      ))}
                    </address>
                    <dl className="story__hours">
                      {contact.hours.map((h) => (
                        <div key={h.label}>
                          <dt>{h.label}</dt>
                          <dd>
                            {h.value}
                            {h.detail && <span>{h.detail}</span>}
                          </dd>
                        </div>
                      ))}
                    </dl>
                    <a className="btn story__cta" href={contact.directionsUrl} target="_blank" rel="noopener noreferrer">
                      {story.destination.cta} <Arrow to="out" />
                      <span className="sr-only"> (opens Google Maps in a new tab)</span>
                    </a>
                  </div>
                )}
              </li>
            );
          })}
        </ol>

        <nav className="story__nav" aria-label="Story chapters" data-nav-bar-wrap>
          <ol className="story__steps">
            {m.map((item, i) => (
              <li key={item.year}>
                <button type="button" className="story__step" data-nav data-go={i} data-state="next">
                  <span className="story__step-dot" aria-hidden="true" />
                  <span className="story__step-year">{item.year}</span>
                  <span className="sr-only">, {item.place}</span>
                </button>
              </li>
            ))}
            <li className="story__steps-rule" aria-hidden="true">
              <span data-nav-bar />
            </li>
          </ol>
          <div className="story__controls">
            <a className="cta story__skip" href="/#roastery" data-skip>
              {story.skip}
              <Arrow to="down" />
            </a>
            <button type="button" className="round-btn" data-go="prev" data-story-prev aria-label="Earlier chapter" disabled>
              <Arrow to="left" />
            </button>
            <button type="button" className="round-btn" data-go="next" data-story-next aria-label="Later chapter">
              <Arrow to="right" />
            </button>
          </div>
        </nav>
      </div>

    </section>
  );
}
