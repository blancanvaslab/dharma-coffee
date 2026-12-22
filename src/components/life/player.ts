/**
 * One video at a time, across the gallery and the lightbox.
 * Whoever starts playing claims the slot; the previous owner is paused and told so.
 */
let current: { v: HTMLVideoElement; onStop?: () => void } | null = null;

export function claim(v: HTMLVideoElement, onStop?: () => void) {
  if (current && current.v !== v) {
    current.v.pause();
    current.onStop?.();
  }
  current = { v, onStop };
}

/** Pause the given video, or whatever is playing. */
export function release(v?: HTMLVideoElement) {
  if (!current) return;
  if (v && current.v !== v) {
    v.pause();
    return;
  }
  current.v.pause();
  current.onStop?.();
  current = null;
}
