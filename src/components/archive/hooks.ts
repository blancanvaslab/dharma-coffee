import { useEffect, useRef, useSyncExternalStore } from 'react';
import type { MouseEvent, PointerEvent } from 'react';

/** Titles on show at first, and added each time. */
export const BATCH = 5;

export function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (cb) => {
      const m = matchMedia(query);
      m.addEventListener('change', cb);
      return () => m.removeEventListener('change', cb);
    },
    () => matchMedia(query).matches,
  );
}

/**
 * Links that show a story first and open it second. Pointing at one (after a short pause, so sweeping
 * across the list does not flick through it), reaching it with the keyboard, or a first tap selects it;
 * a press on the one already selected follows the link. New-tab clicks always work as links.
 */
export function useSelect(active: string, select: (slug: string) => void, pause: number) {
  const timer = useRef(0);
  const aim = useRef('');
  const pressed = useRef('');
  useEffect(() => () => clearTimeout(timer.current), []);

  const cancel = () => {
    clearTimeout(timer.current);
    aim.current = '';
  };

  return (slug: string) => ({
    // `move`, not `enter`: a row that slides under a resting pointer has not been pointed at
    onPointerMove(e: PointerEvent) {
      if (e.pointerType !== 'mouse' || aim.current === slug || (!e.movementX && !e.movementY)) return;
      cancel();
      aim.current = slug;
      if (slug !== active) timer.current = window.setTimeout(() => select(slug), pause);
    },
    onPointerLeave: cancel,
    onPointerDown() {
      pressed.current = active;
    },
    onFocus(e: React.FocusEvent<HTMLElement>) {
      if (e.currentTarget.matches(':focus-visible')) {
        cancel();
        select(slug);
      }
    },
    onClick(e: MouseEvent) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const was = e.detail === 0 ? active : pressed.current; // detail 0: Enter on the keyboard
      cancel();
      if (was === slug) return;
      e.preventDefault();
      select(slug);
    },
  });
}
