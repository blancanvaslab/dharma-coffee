import { useEffect, useRef, useState } from 'react';
import Arrow from '../Arrow';

/**
 * “Search the journal”: words with a magnifying glass that become a line to write on, in the same place.
 * It opens by itself when the address already holds a search, and folds away when it is left empty.
 * The cross clears first and closes second; Escape does both.
 */
export default function Search({ value, onChange }: { value: string; onChange: (q: string) => void }) {
  const [open, setOpen] = useState(value !== '');
  const input = useRef<HTMLInputElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const hand = useRef<'in' | 'out' | null>(null); // where the keyboard goes after the swap

  useEffect(() => {
    if (hand.current === 'in') input.current?.focus();
    if (hand.current === 'out') button.current?.focus({ preventScroll: true });
    hand.current = null;
  }, [open]);

  const close = () => {
    hand.current = 'out';
    onChange('');
    setOpen(false);
  };

  return (
    <div className="jr-search">
      <svg className="jr-search__glass" viewBox="0 0 22 22" aria-hidden="true" focusable="false">
        <circle cx="9.5" cy="9.5" r="6.75" />
        <path d="M14.5 14.5 20 20" />
      </svg>
      {open ? (
        <form
          className="jr-search__field"
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            input.current?.blur(); // puts a phone's keyboard away, so the results can be seen
          }}
          onBlur={(e) => {
            if (!value && !e.currentTarget.contains(e.relatedTarget)) setOpen(false);
          }}
          onKeyDown={(e) => {
            if (e.key !== 'Escape') return;
            e.preventDefault();
            close();
          }}
        >
          <input
            ref={input}
            type="search"
            enterKeyHint="search"
            aria-label="Search the journal"
            placeholder="Find a story"
            autoComplete="off"
            maxLength={80}
            value={value}
            onChange={(e) => onChange(e.target.value)}
          />
          <button
            type="button"
            className="jr-search__close"
            aria-label={value ? 'Clear search' : 'Close search'}
            onClick={() => {
              if (!value) return close();
              onChange('');
              input.current?.focus();
            }}
          >
            <Arrow to="close" />
          </button>
        </form>
      ) : (
        <button
          ref={button}
          type="button"
          className="jr-search__open"
          aria-expanded="false"
          onClick={() => {
            hand.current = 'in';
            setOpen(true);
          }}
        >
          Search the journal
        </button>
      )}
    </div>
  );
}
