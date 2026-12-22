import Arrow from './Arrow';
import { contact, visit } from '../content';
import './Visit.css';

const ext = { target: '_blank', rel: 'noopener noreferrer' } as const;

export default function Visit() {
  return (
    <section id="visit" className="visit on-dark" aria-labelledby="visit-title">
      <div className="grid visit__grid">
        <h2 id="visit-title" className="chapter-title visit__title" data-reveal>
          Good coffee is worth <em>the trip.</em>
        </h2>
        <p className="prose visit__intro" data-reveal>
          {visit.intro}
        </p>

        <p className="visit__plate" aria-hidden="true">
          <span className="visit__plate-no">No.</span>
          <span className="visit__plate-num">14</span>
          <span className="visit__plate-street label">Wotgandul Barat</span>
        </p>

        <div className="visit__card">
          <address className="visit__address">
            <span className="label">Address</span>
            <span className="visit__address-lines">
              {contact.addressLines.map((l) => (
                <span key={l}>{l}</span>
              ))}
            </span>
          </address>

          <dl className="visit__hours">
            {contact.hours.map((h) => (
              <div key={h.label} className="visit__row">
                <dt className="label">{h.label}</dt>
                <dd>
                  <span>{h.value}</span>
                  {h.detail && <span className="visit__time">{h.detail}</span>}
                </dd>
              </div>
            ))}
          </dl>

          <div className="visit__cta">
            <a className="btn btn--olive-ink visit__directions" href={contact.directionsUrl} {...ext}>
              {visit.directions}
              <span className="sr-only"> in Google Maps (opens in a new tab)</span>
              <Arrow to="out" />
            </a>
          </div>

          <ul className="visit__contact">
            <li>
              <span className="label">WhatsApp</span>
              <a className="cta" href={contact.whatsappUrl} {...ext}>
                {contact.whatsappDisplay}
                <span className="sr-only"> (opens in a new tab)</span>
                <Arrow to="out" />
              </a>
            </li>
            <li>
              <span className="label">Email</span>
              <a className="cta" href={`mailto:${contact.email}`}>
                {contact.email}
                <Arrow to="out" />
              </a>
            </li>
            <li>
              <span className="label">Instagram</span>
              <a className="cta" href={contact.instagramUrl} {...ext}>
                {contact.instagramHandle}
                <span className="sr-only"> (opens in a new tab)</span>
                <Arrow to="out" />
              </a>
            </li>
          </ul>
        </div>
      </div>

      {/* Phones: keep directions in reach while the visit panel is on screen */}
      <div className="visit__dock">
        <a className="btn btn--olive-ink" href={contact.directionsUrl} {...ext} tabIndex={-1} aria-hidden="true">
          {visit.directions}
          <Arrow to="out" />
        </a>
      </div>
    </section>
  );
}
