import Arrow from '../Arrow';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { SocialPost } from '../../social/types';
import { claim, release } from './player';

const pad = (n: number) => String(n).padStart(2, '0');
const reduce = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

type Props = { posts: SocialPost[]; index: number; onIndex: (i: number) => void; onClose: () => void };

/**
 * Full-screen viewer. Starts muted (audio never plays until asked), one clip at a time,
 * Escape closes, arrows step, Space plays and pauses, focus stays inside and returns on close.
 */
export default function Lightbox({ posts, index, onIndex, onClose }: Props) {
  const post = posts[index];
  const root = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<'opening' | 'open' | 'closing'>('opening');
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [progress, setProgress] = useState(0);
  const canFullscreen = typeof document !== 'undefined' && !!document.fullscreenEnabled;

  const hasVideo = post.mediaType === 'video' && !!post.videoSource && post.sourceType !== 'embed';
  const isEmbed = post.sourceType === 'embed';

  // Enter: fade in, focus close, lock page scroll behind the dialog
  useEffect(() => {
    closeBtn.current?.focus();
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = 'hidden';
    const id = requestAnimationFrame(() => setState('open'));
    return () => {
      cancelAnimationFrame(id);
      html.style.overflow = prev;
    };
  }, []);

  const requestClose = useCallback(() => {
    release();
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    if (reduce()) return onClose();
    setState('closing');
    window.setTimeout(onClose, 260);
  }, [onClose]);

  const go = useCallback(
    (dir: 1 | -1) => {
      const next = index + dir;
      if (next < 0 || next >= posts.length) return;
      onIndex(next);
    },
    [index, posts.length, onIndex],
  );

  // New clip: reset state and start it muted (unless the visitor prefers reduced motion)
  useEffect(() => {
    setStatus(hasVideo || isEmbed ? 'loading' : 'ready');
    setProgress(0);
    setPlaying(false);
    const v = video.current;
    if (!v || !hasVideo) return;
    v.muted = muted;
    claim(v, () => setPlaying(false));
    if (!reduce()) v.play().catch(() => setPlaying(false));
    return () => v.pause();
    // muted is applied on change below; do not restart the clip for it
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, hasVideo, isEmbed]);

  useEffect(() => {
    if (video.current) video.current.muted = muted;
  }, [muted]);

  const toggle = useCallback(() => {
    const v = video.current;
    if (!v) return;
    if (v.paused) {
      claim(v, () => setPlaying(false));
      v.play().catch(() => setStatus('error'));
    } else v.pause();
  }, []);

  const fullscreen = () => {
    const el = stage.current;
    if (!el) return;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else el.requestFullscreen?.().catch(() => {});
  };

  // Official Instagram embed: script loaded on first use only
  useEffect(() => {
    if (!isEmbed) return;
    let cancelled = false;
    loadEmbedScript()
      .then(() => {
        if (cancelled) return;
        (window as unknown as { instgrm?: { Embeds: { process: () => void } } }).instgrm?.Embeds.process();
        setStatus('ready');
      })
      .catch(() => !cancelled && setStatus('error'));
    return () => {
      cancelled = true;
    };
  }, [isEmbed, index]);

  // Keys + focus containment
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (document.fullscreenElement) return; // the browser leaves full screen first
        e.preventDefault();
        requestClose();
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        go(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        go(-1);
      } else if ((e.key === ' ' || e.key === 'k') && hasVideo && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        toggle();
      } else if (e.key === 'm' && hasVideo) {
        setMuted((m) => !m);
      } else if (e.key === 'Tab' && root.current) {
        const items = [...root.current.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], iframe')];
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [go, requestClose, toggle, hasVideo]);

  const date = post.publishedDate
    ? new Date(post.publishedDate + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
    : '';

  return (
    <div
      ref={root}
      className="lb on-dark"
      data-state={state}
      role="dialog"
      aria-modal="true"
      aria-label={`Clip ${index + 1} of ${posts.length}`}
      onClick={(e) => e.target === e.currentTarget && requestClose()}
    >
      <div className="lb__bar">
        <p className="lb__count label" aria-live="polite">
          {pad(index + 1)} / {pad(posts.length)}
        </p>
        <button ref={closeBtn} type="button" className="lb__close" onClick={requestClose}>
          Close <Arrow to="close" />
        </button>
      </div>

      <button type="button" className="round-btn lb__nav lb__nav--prev" onClick={() => go(-1)} disabled={index === 0} aria-label="Previous clip">
        <Arrow to="left" />
      </button>

      <div className="lb__stage" ref={stage} key={post.id}>
        {hasVideo && (
          <video
            ref={video}
            className="lb__media"
            src={post.videoSource}
            poster={post.thumbnail}
            playsInline
            loop
            preload="auto"
            muted
            aria-label={post.imageAlt}
            onClick={toggle}
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onCanPlay={() => setStatus('ready')}
            onWaiting={() => setStatus('loading')}
            onPlaying={() => setStatus('ready')}
            onError={() => setStatus('error')}
            onTimeUpdate={(e) => {
              const v = e.currentTarget;
              if (v.duration) setProgress(v.currentTime / v.duration);
            }}
          />
        )}
        {!hasVideo && !isEmbed && <img className="lb__media" src={post.thumbnail} alt={post.imageAlt} />}
        {isEmbed && (
          <div className="lb__embed">
            <blockquote className="instagram-media" data-instgrm-permalink={post.originalPostURL} data-instgrm-version="14">
              <a href={post.originalPostURL} target="_blank" rel="noopener noreferrer">
                View this post on Instagram
              </a>
            </blockquote>
          </div>
        )}

        {status === 'loading' && (
          <p className="lb__status" role="status">
            <span className="lb__spinner" aria-hidden="true" /> Loading
          </p>
        )}
        {status === 'error' && (
          <div className="lb__status lb__status--error" role="alert">
            <p>This clip could not be played here.</p>
            <a className="cta" href={post.originalPostURL} target="_blank" rel="noopener noreferrer">
              Watch it on Instagram<span className="sr-only"> (opens in a new tab)</span>
              <Arrow to="out" />
            </a>
          </div>
        )}

        {hasVideo && status !== 'error' && (
          <div className="lb__controls">
            <button type="button" className="lb__ctl" onClick={toggle} aria-label={playing ? 'Pause' : 'Play'}>
              {playing ? (
                <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                  <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                  <path d="M8 5.5v13l10.5-6.5z" />
                </svg>
              )}
            </button>
            <span className="lb__progress" aria-hidden="true">
              <span style={{ transform: `scaleX(${progress})` }} />
            </span>
            <button type="button" className="lb__ctl" onClick={() => setMuted((m) => !m)} aria-pressed={!muted} aria-label={muted ? 'Turn sound on' : 'Mute'}>
              {muted ? (
                <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                  <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
                  <path d="M15.5 9.5l5 5M20.5 9.5l-5 5" fill="none" stroke="currentColor" strokeWidth="1.6" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                  <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
                  <path d="M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" fill="none" stroke="currentColor" strokeWidth="1.6" />
                </svg>
              )}
            </button>
            {canFullscreen && (
              <button type="button" className="lb__ctl" onClick={fullscreen} aria-label="Full screen">
                <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                  <path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" fill="none" stroke="currentColor" strokeWidth="1.6" />
                </svg>
              </button>
            )}
          </div>
        )}
      </div>

      <button type="button" className="round-btn lb__nav lb__nav--next" onClick={() => go(1)} disabled={index === posts.length - 1} aria-label="Next clip">
        <Arrow to="right" />
      </button>

      <div className="lb__info">
        <p className="lb__caption">{post.caption}</p>
        <p className="lb__meta">
          {date && <time dateTime={post.publishedDate}>{date}</time>}
          <a className="cta" href={post.originalPostURL} target="_blank" rel="noopener noreferrer">
            {post.sourceType === 'fixture' ? 'Instagram profile' : 'View on Instagram'}
            <span className="sr-only"> (opens in a new tab)</span>
            <Arrow to="out" />
          </a>
        </p>
      </div>
    </div>
  );
}

let embedPromise: Promise<void> | null = null;
function loadEmbedScript(): Promise<void> {
  if (embedPromise) return embedPromise;
  embedPromise = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://www.instagram.com/embed.js';
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      embedPromise = null;
      reject(new Error('Instagram embed script failed to load'));
    };
    document.body.appendChild(s);
  });
  return embedPromise;
}
