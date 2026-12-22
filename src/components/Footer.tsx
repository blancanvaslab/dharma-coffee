import Arrow from './Arrow';
import { brand, contact, footer, nav } from '../content';
import mark160 from '../assets/img/botanical-cream-160.webp';
import mark480 from '../assets/img/botanical-cream-480.webp';
import './Footer.css';

const YEAR = new Date().getFullYear();
const ext = { target: '_blank', rel: 'noopener noreferrer' } as const;

export default function Footer() {
  return (
    <footer className="foot on-dark">
      <div className="foot__tab" aria-hidden="true">
        <img src={mark160} srcSet={`${mark160} 160w, ${mark480} 480w`} sizes="72px" width={1262} height={1436} alt="" loading="lazy" />
      </div>

      <div className="grid foot__grid">
        <nav className="foot__nav" aria-label="Footer">
          <ul>
            {nav.map((n) => (
              <li key={n.id}>
                <a href={`/#${n.id}`}>{n.label}</a>
              </li>
            ))}
          </ul>
        </nav>

        <ul className="foot__social" aria-label="Social and contact">
          <li>
            <a href={contact.instagramUrl} {...ext}>
              Instagram<span className="sr-only"> (opens in a new tab)</span>
            </a>
          </li>
          <li>
            <a href={contact.whatsappUrl} {...ext}>
              WhatsApp<span className="sr-only"> (opens in a new tab)</span>
            </a>
          </li>
          <li>
            <a href={`mailto:${contact.email}`}>Email</a>
          </li>
        </ul>

        <a className="foot__top" href="#top">
          <svg viewBox="0 0 120 120" aria-hidden="true" focusable="false">
            <defs>
              <path id="top-ring" d="M60 60 m-46 0 a46 46 0 1 1 92 0 a46 46 0 1 1 -92 0" />
            </defs>
            <circle cx="60" cy="60" r="59" />
            <text>
              <textPath href="#top-ring" textLength="285" lengthAdjust="spacing">
                BACK TO TOP · BACK TO TOP ·
              </textPath>
            </text>
          </svg>
          <Arrow to="up" />
          <span className="sr-only">Back to top</span>
        </a>
      </div>

      <div className="foot__word" aria-hidden="true">
        <span>{brand.wordmark}</span>
      </div>

      <div className="grid foot__base">
        <p className="foot__sub label">
          {brand.sub} · {contact.addressShort}
        </p>
        <p className="foot__credit">{footer.credit}</p>
        <p className="foot__copy">© {YEAR} {brand.name}</p>
      </div>
    </footer>
  );
}
