import { useId } from "react";

/**
 * The questions as a layout plan: one plot for each, on the two sides of a road. Today is above it, this month's High questions are below.
 * A plot still open lies in the light of the landing page; a used one is hatched, as built-up land is on a survey sheet. It only repeats what
 * the words beside it say, so it is hidden from screen readers.
 */
export interface Block { total: number; /** Null: not known. */ left: number | null }

const W = 360, ROAD = 26, FAR = 82, NEAR = 104;
/** More than this and one plot for each would be too small to see. Then the land is cut once, where the used part ends. */
const MOST = 48, PER_ROW = 12;
/** The same crooked lines every time, on the server and in the browser. */
const crook = (seed: number) => { const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x) - 0.5; };
const middle = (x: number) => 13 * Math.sin((x / W) * 4.1 + 0.55);
const at = (x: number, y: number) => `${x.toFixed(1)} ${y.toFixed(1)}`;

interface Plot { d: string; open: boolean }
function plots({ total, left }: Block, depth: number, side: -1 | 1): Plot[] {
  const used = total - Math.min(total, left ?? total);
  const whole = total > MOST;
  const count = whole ? 2 : total, rows = whole ? 1 : Math.ceil(total / PER_ROW), out: Plot[] = [];
  /** How far from the road a row begins, along the block. The outer edge is the old field boundary, a little uneven. */
  const edge = (row: number, x: number) => side * (ROAD / 2 + (depth * row) / rows + (row === rows ? 5 * Math.sin((x / W) * 7.3 + side) : 0)) + middle(x);
  for (let row = 0, from = 0; row < rows; row++) {
    const here = Math.ceil((count - from) / (rows - row));
    const cut = (i: number, end: 0 | 1) => {
      if (i === 0 || i === here) return i === 0 ? 1 : W - 1;
      if (whole) return Math.min(W - 6, Math.max(6, (W * used) / total)) + 5 * end;
      const wide = W / here;
      return wide * i + wide * 0.26 * crook(i * 3 + row * 17 + side) + (end ? wide * 0.3 * crook(i * 5 + row * 29 + side * 2) : 0);
    };
    for (let i = 0; i < here; i++) {
      const [a, b, c, d] = [cut(i, 0), cut(i + 1, 0), cut(i + 1, 1), cut(i, 1)], steps = [0.25, 0.5, 0.75];
      const near = steps.map((s) => a + (b - a) * s).map((x) => at(x, edge(row, x))), far = steps.map((s) => c + (d - c) * s).map((x) => at(x, edge(row + 1, x)));
      const open = whole ? i === 1 : from + i >= used;
      // Nothing used yet, or nothing left: the land is whole.
      if (whole && (i === 0 ? used === 0 : used === total)) continue;
      out.push({ open, d: `M${[at(a, edge(row, a)), ...near, at(b, edge(row, b)), at(c, edge(row + 1, c)), ...far, at(d, edge(row + 1, d))].join("L")}Z` });
    }
    from += here;
  }
  return out;
}

export function PlotMap({ today, month }: { today: Block; month: Block | null }) {
  const id = useId();
  const blocks = [{ block: today, land: plots(today, FAR, -1) }, ...(month ? [{ block: month, land: plots(month, NEAR, 1) }] : [])];
  const top = -(FAR + ROAD / 2 + 20), bottom = month ? NEAR + ROAD / 2 + 20 : ROAD / 2 + 16;
  const road = (y: number) => `M${Array.from({ length: 25 }, (_, i) => at((W / 24) * i, middle((W / 24) * i) + y)).join("L")}`;
  const open = blocks.flatMap(({ block, land }) => (block.left === null ? [] : land.filter((plot) => plot.open)));
  return (
    <svg aria-hidden viewBox={`0 ${top} ${W} ${bottom - top}`} className="usage-map block h-auto w-full" data-testid="plot-map">
      <defs>
        <pattern id={`${id}hatch`} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V5" className="usage-hatch" /></pattern>
        <clipPath id={`${id}open`}>{open.map(({ d }) => <path key={d} d={d} />)}</clipPath>
        <radialGradient id={`${id}light`}><stop offset="0" className="usage-ray" stopOpacity="0.72" /><stop offset="0.55" className="usage-ray" stopOpacity="0.3" /><stop offset="1" className="usage-ray" stopOpacity="0" /></radialGradient>
      </defs>
      <g clipPath={`url(#${id}open)`}>
        <rect x="0" y={top} width={W} height={bottom - top} className="usage-ground" />
        <ellipse className="usage-light" cx="262" cy="-52" rx="230" ry="130" fill={`url(#${id}light)`} />
        <ellipse className="usage-light" cx="96" cy="86" rx="240" ry="130" fill={`url(#${id}light)`} />
      </g>
      {blocks.map(({ block, land }, index) => land.map(({ d, open: isOpen }) => (block.left === null
        ? <path key={`${index}${d}`} d={d} fill="none" className="usage-plot usage-plot--unknown" />
        : <path key={`${index}${d}`} d={d} fill={isOpen ? "none" : `url(#${id}hatch)`} className={isOpen ? "usage-plot usage-plot--open" : "usage-plot"} data-plot={isOpen ? "open" : "used"} />)))}
      <path d={road(0)} className="usage-road" />
      {!month && <path d={road(ROAD / 2)} className="usage-kerb" />}
    </svg>
  );
}
