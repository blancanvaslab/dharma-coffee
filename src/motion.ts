import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/** Motion is an enhancement. Every element is visible and usable before this runs. */
export function initMotion(): () => void {
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
  const mm = gsap.matchMedia();

  mm.add(
    {
      motion: '(prefers-reduced-motion: no-preference)',
      wide: '(min-width: 1024px)',
    },
    (ctx) => {
      const { motion, wide } = ctx.conditions as { motion: boolean; wide: boolean };
      if (!motion || saveData) return;

      // Wide layouts switch on before any trigger is measured
      if (wide) document.documentElement.classList.add('motion-ok');
      const cleanups: Array<() => void> = [];

      // Chapter heads: short entry, once
      gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach((el) => {
        gsap.from(el, {
          y: 28,
          autoAlpha: 0,
          duration: 0.6,
          ease: 'power2.out',
          scrollTrigger: { trigger: el, start: 'top 88%', once: true },
        });
      });

      // Footer wordmark rises like a pulled print
      gsap.from('.foot__word span', {
        yPercent: 40,
        autoAlpha: 0,
        duration: 0.9,
        ease: 'power3.out',
        scrollTrigger: { trigger: '.foot__word', start: 'top 95%', once: true },
      });

      // 06 Journal: the stack is laid on the table (the shuffle itself lives in usePostcardDeck.ts)
      const posts = document.querySelector('[data-posts]');
      if (posts) {
        gsap.from(posts, {
          y: 28,
          autoAlpha: 0,
          rotation: 1.2,
          duration: 0.8,
          ease: 'power2.out',
          clearProps: 'transform,opacity,visibility',
          scrollTrigger: { trigger: posts, start: 'top 82%', once: true },
        });
      }

      // 07 Life at Dharma: clips are dealt onto the table
      const rail = document.querySelector('.life__rail');
      if (rail) {
        gsap.from('.life__item', {
          y: 64,
          autoAlpha: 0,
          duration: 0.9,
          stagger: 0.08,
          ease: 'power3.out',
          clearProps: 'transform,opacity,visibility',
          scrollTrigger: { trigger: rail, start: 'top 88%', once: true },
        });
      }

      // 03 Roastery: the stage pins and scrolling walks the bean through three stages
      const body = document.querySelector<HTMLElement>('[data-roast]');
      if (wide && body) {
        const beats = gsap.utils.toArray<HTMLElement>('[data-beat]', body);
        const steps = gsap.utils.toArray<HTMLElement>('[data-step]', body);
        const lastBeat = beats.length - 1;
        const dial = body.querySelector<SVGCircleElement>('[data-dial]');
        const bar = body.querySelector<HTMLElement>('[data-roast-bar]');
        const setStage = (i: number) => {
          if (body.dataset.stage === String(i)) return;
          body.dataset.stage = String(i);
          beats.forEach((b, j) => b.classList.toggle('is-active', j === i));
          steps.forEach((b, j) => b.classList.toggle('is-active', j === i));
        };
        const setProgress = (p: number) => {
          if (dial) dial.style.strokeDashoffset = (1 - p).toFixed(4);
          if (bar) bar.style.transform = `scaleX(${p.toFixed(4)})`;
        };
        body.dataset.stage = '';
        setStage(0);
        setProgress(0);
        ScrollTrigger.create({
          trigger: body,
          pin: true,
          start: 'top top',
          end: () => `+=${Math.round(window.innerHeight * 0.9 * lastBeat)}`,
          snap: { snapTo: 1 / lastBeat, duration: { min: 0.25, max: 0.6 }, delay: 0.08, ease: 'power2.inOut', inertia: false },
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            setStage(Math.round(self.progress * lastBeat));
            setProgress(self.progress);
          },
        });
        cleanups.push(() => {
          body.dataset.stage = '0';
          beats.forEach((b, j) => b.classList.toggle('is-active', j === 0));
        });
      }

      return () => {
        cleanups.forEach((fn) => fn());
        document.documentElement.classList.remove('motion-ok');
        body?.removeAttribute('data-stage');
        body?.setAttribute('data-stage', '0');
      };
    },
  );

  // Fonts change line lengths: re-measure once they arrive
  document.fonts?.ready.then(() => ScrollTrigger.refresh());

  // Media that arrives without a reserved box can move everything below it: re-measure once it settles.
  // Journal covers and clips hold their space with aspect-ratio frames, so they never need this.
  let refreshTimer = 0;
  const onMediaLoad = (e: Event) => {
    const el = e.target as HTMLElement;
    if (!(el instanceof HTMLImageElement || el instanceof HTMLVideoElement)) return;
    if (el.closest('[data-img-reveal], .clip__frame, .story')) return;
    clearTimeout(refreshTimer);
    refreshTimer = window.setTimeout(() => ScrollTrigger.refresh(), 250);
  };
  document.addEventListener('load', onMediaLoad, true);
  document.addEventListener('loadedmetadata', onMediaLoad, true);

  return () => {
    clearTimeout(refreshTimer);
    document.removeEventListener('load', onMediaLoad, true);
    document.removeEventListener('loadedmetadata', onMediaLoad, true);
    mm.revert();
  };
}
