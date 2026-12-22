import type { ReactNode } from 'react';

const HOLE = 4.5; // radius of one perforation
const TOOTH = 4.5; // paper left between two holes
const CORNER = 6; // paper left at each corner

const side = (n: number) => 2 * CORNER + n * 2 * HOLE + (n - 1) * TOOTH;

/** Outline of a postage stamp: `cols` × `rows` half-round holes punched inward along the four edges. */
function outline(cols: number, rows: number): string {
  const edge = (n: number, dx: number, dy: number) => {
    const line = (d: number) => `l${dx * d} ${dy * d}`;
    const hole = `a${HOLE} ${HOLE} 0 0 0 ${dx * 2 * HOLE} ${dy * 2 * HOLE}`;
    return line(CORNER) + Array(n).fill(hole).join(line(TOOTH)) + line(CORNER);
  };
  return `M0 0${edge(cols, 1, 0)}${edge(rows, 0, 1)}${edge(cols, -1, 0)}${edge(rows, 0, -1)}z`;
}

/** Perforated paper in the current colour (`.stamp__paper`), sized by its own holes so they are never cut or stretched. */
export default function Stamp({ cols, rows, className = '', children }: { cols: number; rows: number; className?: string; children: ReactNode }) {
  const w = side(cols);
  const h = side(rows);
  return (
    <span className={`stamp ${className}`} style={{ width: w, height: h }}>
      <svg className="stamp__paper" viewBox={`0 0 ${w} ${h}`} width={w} height={h} aria-hidden="true" focusable="false">
        <path d={outline(cols, rows)} />
      </svg>
      <span className="stamp__print">{children}</span>
    </span>
  );
}
