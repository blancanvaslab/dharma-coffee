/**
 * The one icon style for actions: a 20-unit box, 1.5 stroke, square joins.
 * right = continue inside the site, out = leaves the site, down = further down this page,
 * left = back, up = top of the page, close = dismiss. Always decorative: the label says it in words.
 */
const PATHS = {
  right: 'M3 10h13.5M11 4.5l5.5 5.5-5.5 5.5',
  left: 'M17 10H3.5M9 4.5L3.5 10 9 15.5',
  down: 'M10 3v13.5M4.5 11l5.5 5.5 5.5-5.5',
  up: 'M10 17V3.5M4.5 9L10 3.5 15.5 9',
  out: 'M5 15L15 5M7.2 5H15v7.8',
  close: 'M4.5 4.5l11 11M15.5 4.5l-11 11',
} as const;

export default function Arrow({ to }: { to: keyof typeof PATHS }) {
  return (
    <svg className={`arrow arrow--${to}`} viewBox="0 0 20 20" aria-hidden="true" focusable="false">
      <path d={PATHS[to]} />
    </svg>
  );
}
