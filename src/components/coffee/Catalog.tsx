import Arrow from '../Arrow';
import { useEffect, useRef, useState } from 'react';
import { coffee, contact } from '../../content';

type Props = { open: boolean; onClose: () => void; onPick: (collection: number, bean: number) => void };

/** The whole list, on request: filter, search, and jump back to any coffee in the showcase. */
export default function Catalog({ open, onClose, onPick }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      document.documentElement.style.overflow = 'hidden';
    }
    if (!open && d.open) d.close();
    return () => {
      document.documentElement.style.overflow = '';
    };
  }, [open]);

  const q = query.trim().toLowerCase();
  const groups = coffee.collections
    .map((c, ci) => ({
      c,
      ci,
      beans: c.beans.map((b, bi) => ({ ...b, bi })).filter((b) => b.name.toLowerCase().includes(q)),
    }))
    .filter((g) => (filter === 'all' || filter === g.c.id) && g.beans.length);
  const total = groups.reduce((sum, g) => sum + g.beans.length, 0);
  const filters = [{ id: 'all', label: 'All' }, ...coffee.collections.map((c) => ({ id: c.id, label: c.title.replace('The ', '') }))];

  return (
    <dialog ref={dialog} className="catalog on-dark" aria-labelledby="catalog-title" onClose={onClose}>
      <div className="catalog__inner">
        <header className="catalog__head">
          <h2 id="catalog-title">
            All the <em>coffee.</em>
          </h2>
          <button type="button" className="catalog__close" onClick={onClose}>
            Close <Arrow to="close" />
          </button>
        </header>

        <div className="catalog__tools">
          <div className="catalog__filters" role="group" aria-label="Filter by collection">
            {filters.map((f) => (
              <button key={f.id} type="button" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>
                {f.label}
              </button>
            ))}
          </div>
          <label className="catalog__search">
            <span className="sr-only">Search coffees by name</span>
            <input type="search" placeholder="Search by name" value={query} onChange={(e) => setQuery(e.target.value)} />
          </label>
        </div>

        <p className="sr-only" role="status">
          {total} coffees shown
        </p>

        {groups.map((g) => (
          <section key={g.c.id} className="catalog__group" aria-label={`${g.c.title} ${g.c.titleItalic}`}>
            <h3>
              {g.c.title} <em>{g.c.titleItalic}</em>
            </h3>
            <ul>
              {g.beans.map((b) => (
                <li key={b.name}>
                  <button type="button" onClick={() => onPick(g.ci, b.bi)}>
                    {b.name}
                    <span className="sr-only">, show in the showcase</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
        {!total && <p className="catalog__empty">No coffee by that name. Ask us on WhatsApp.</p>}

        <footer className="catalog__foot">
          <p>{coffee.intro} Names as listed in the current official product catalogue.</p>
          <a className="cta" href={contact.catalogueUrl} target="_blank" rel="noopener noreferrer">
            {coffee.catalogueLabel}
            <span className="sr-only"> (opens in a new tab)</span>
            <Arrow to="out" />
          </a>
        </footer>
      </div>
    </dialog>
  );
}
