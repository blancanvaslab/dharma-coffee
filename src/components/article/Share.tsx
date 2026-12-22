import { useEffect, useId, useRef, useState } from 'react';
import Arrow from '../Arrow';
import Stamp from '../journal/Stamp';

/** The article's one sharing control: a stamp that opens a small panel. */
export default function Share({ title, path }: { title: string; path: string }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState<'' | 'ok' | 'fail'>('');
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const first = useRef<HTMLButtonElement>(null);
  const id = useId();
  const url = new URL(path, location.origin).href; // no query string or #chapter
  const native = typeof navigator.share === 'function';

  const close = (refocus: boolean) => {
    setOpen(false);
    setCopied('');
    if (refocus) button.current?.focus({ preventScroll: true });
  };

  useEffect(() => {
    if (!open) return;
    first.current?.focus({ preventScroll: true });
    const outside = (e: Event) => {
      if (!box.current?.contains(e.target as Node)) {
        setOpen(false);
        setCopied('');
      }
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
    };
  }, [open]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied('ok');
    } catch {
      setCopied('fail');
    }
  };

  return (
    <div
      className="pass"
      ref={box}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && open) {
          e.stopPropagation();
          close(true);
        }
      }}
    >
      <button
        ref={button}
        type="button"
        className="stamp-link pass__stamp"
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-controls={open ? id : undefined}
        onClick={() => (open ? close(false) : setOpen(true))}
      >
        <Stamp cols={17} rows={4}>
          Pass this story on
          <Arrow to="right" />
        </Stamp>
      </button>

      {open && (
        <div className="pass__panel" id={id} role="dialog" aria-label="Pass this story on">
          <button ref={first} type="button" className="pass__item" onClick={copy}>
            {copied === 'ok' ? 'Link copied' : copied === 'fail' ? 'Could not copy the link' : 'Copy link'}
          </button>
          <a
            className="pass__item"
            href={`https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => close(true)}
          >
            WhatsApp
            <span className="sr-only"> (opens in a new tab)</span>
            <Arrow to="out" />
          </a>
          {native && (
            <button
              type="button"
              className="pass__item"
              onClick={() => {
                navigator.share({ title, url }).catch(() => {});
                close(true);
              }}
            >
              More ways to share
            </button>
          )}
          <p className="sr-only" aria-live="polite">
            {copied === 'ok' ? 'Link copied' : copied === 'fail' ? 'Could not copy the link' : ''}
          </p>
        </div>
      )}
    </div>
  );
}
