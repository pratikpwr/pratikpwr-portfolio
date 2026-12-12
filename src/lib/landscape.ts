// Shapes for the drawn landscapes. All output is SVG path data in a 1600 x 900 box.
// A seed gives the same shapes on every build, so the pages do not change between deploys.

export const W = 1600;
export const H = 900;

type Point = [number, number];

/** A small seeded random number generator (mulberry32). */
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const r1 = (n: number) => Math.round(n);
const line = (points: Point[]) => points.map(([x, y], i) => `${i ? 'L' : 'M'}${r1(x)} ${r1(y)}`).join('');

export type RidgeOptions = {
  /** The y of the low points. */
  base: number;
  /** The height of the highest peak above the base. */
  height: number;
  /** The number of main peaks. */
  peaks?: number;
  /** How rough the edge is, from 0 (smooth) to 1. */
  rough?: number;
  /** Where the main peak is, from 0 (left) to 1 (right). */
  focus?: number;
  /** Lifts the two sides and keeps the middle low, for a valley. */
  bowl?: number;
};

/** The top edge of a mountain range, from the left side to the right side. */
export function ridge(seed: number, { base, height, peaks = 4, rough = 0.55, focus, bowl = 0 }: RidgeOptions): Point[] {
  const rand = rng(seed);
  const top = base - height;
  // Main peaks and the saddles between them.
  let points: Point[] = [[-40, base - height * (0.2 + rand() * 0.25)]];
  const step = (W + 80) / (peaks * 2);
  for (let i = 1; i < peaks * 2; i++) {
    const x = -40 + i * step + (rand() - 0.5) * step * 0.6;
    const peak = i % 2 === 1;
    let lift = peak ? 0.55 + rand() * 0.45 : 0.15 + rand() * 0.3;
    if (peak && focus !== undefined) lift *= 1 - Math.min(0.5, Math.abs(x / W - focus) * 0.9);
    points.push([x, base - height * lift]);
  }
  points.push([W + 40, base - height * (0.2 + rand() * 0.25)]);

  // Detail: split each segment and move the middle point up or down.
  let spread = height * 0.22;
  for (let pass = 0; pass < 5; pass++) {
    const next: Point[] = [];
    for (let i = 0; i < points.length - 1; i++) {
      const [x1, y1] = points[i];
      const [x2, y2] = points[i + 1];
      next.push(points[i]);
      const y = (y1 + y2) / 2 + (rand() - 0.5) * spread * 2;
      next.push([(x1 + x2) / 2 + (rand() - 0.5) * (x2 - x1) * 0.2, Math.min(base + 30, Math.max(top, y))]);
    }
    next.push(points[points.length - 1]);
    points = next;
    spread *= rough;
  }
  if (bowl) points = points.map(([x, y]): Point => [x, y - bowl * Math.pow((x - W / 2) / (W / 2), 2)]);
  return points;
}

/** The area under a ridge, down to the bottom of the box. */
export function area(points: Point[], bottom = H + 60) {
  const first = points[0];
  const last = points[points.length - 1];
  return `${line(points)}L${last[0]} ${bottom}L${first[0]} ${bottom}Z`;
}

/** Snow on the parts of a ridge that are above the snow line. */
export function snow(points: Point[], seed: number, snowline: number) {
  const rand = rng(seed);
  // The lower edge of the snow follows the ridge, but stops at a ragged snow line.
  const lower = points.map(([x, y], i): Point => {
    const ragged = snowline + Math.sin(i * 0.9 + rand() * 2) * 18 + (rand() - 0.5) * 40;
    return [x, Math.max(y, Math.min(ragged, y + 70 + rand() * 60))];
  });
  return `${line(points)}${line(lower.reverse()).replace('M', 'L')}Z`;
}

/** A small, soft line under the top of a ridge, for a darker shadow side of each peak. */
export function shade(points: Point[], seed: number, depth = 120) {
  const rand = rng(seed);
  const out: string[] = [];
  for (let i = 2; i < points.length - 2; i++) {
    const [x, y] = points[i];
    const [, before] = points[i - 1];
    const [, after] = points[i + 1];
    // A local top: draw a shadow face down its right side.
    if (y < before && y < after && rand() > 0.35) {
      const d = depth * (0.6 + rand() * 0.6);
      out.push(`M${r1(x)} ${r1(y)}L${r1(x + d * 0.55)} ${r1(y + d)}L${r1(x + d * 0.15)} ${r1(y + d * 1.1)}Z`);
    }
  }
  return out.join('');
}

/** Pine trees along a band. */
export function pines(seed: number, count: number, y: number, spread: number, size: number, from = 0, to = W) {
  const rand = rng(seed);
  const out: string[] = [];
  for (let i = 0; i < count; i++) {
    const x = from + rand() * (to - from);
    const base = y + rand() * spread;
    const h = size * (0.6 + rand() * 0.7) * (0.7 + ((base - y) / Math.max(1, spread)) * 0.5);
    const w = h * 0.32;
    out.push(`M${r1(x)} ${r1(base - h)}L${r1(x + w)} ${r1(base)}L${r1(x - w)} ${r1(base)}Z`);
  }
  return out.join('');
}

/** Rolling sand dunes. */
export function dunes(seed: number, base: number, height: number, count = 5) {
  const rand = rng(seed);
  let d = `M-40 ${base}`;
  let x = -40;
  const step = (W + 80) / count;
  for (let i = 0; i < count; i++) {
    const h = height * (0.5 + rand() * 0.5);
    const peakX = x + step * (0.55 + rand() * 0.2);
    d += `Q${r1(peakX - step * 0.2)} ${r1(base - h * 1.1)} ${r1(peakX)} ${r1(base - h)}`;
    d += `Q${r1(peakX + step * 0.12)} ${r1(base - h * 0.4)} ${r1(x + step)} ${r1(base)}`;
    x += step;
  }
  return `${d}L${W + 40} ${H + 60}L-40 ${H + 60}Z`;
}

/** A point on a cubic curve. */
function cubic(p0: Point, p1: Point, p2: Point, p3: Point, t: number): Point {
  const u = 1 - t;
  return [
    u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
    u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
  ];
}

export type Road = {
  /** The road surface, wide near the viewer and narrow far away. */
  surface: string;
  /** The white side lines. */
  edges: string;
  /** The dashed centre line, as small shapes. */
  dashes: string;
  /** The centre line from near to far, for the rider to follow. */
  centre: string;
  /** Points on the centre line, from near to far. */
  points: Point[];
};

/**
 * A road that winds from the bottom of the box to the horizon.
 * `curves` is a list of cubic segments: [control 1, control 2, end], each from the end of the one before.
 */
export function road(start: Point, curves: [Point, Point, Point][], near = 300, far = 6): Road {
  const centre: Point[] = [];
  let from = start;
  for (const [c1, c2, end] of curves) {
    for (let i = 0; i < 40; i++) centre.push(cubic(from, c1, c2, end, i / 40));
    from = end;
  }
  centre.push(from);

  const n = centre.length;
  const left: Point[] = [];
  const right: Point[] = [];
  const width = (i: number) => far + (near - far) * Math.pow(1 - i / (n - 1), 2.2);
  centre.forEach(([x, y], i) => {
    const [ax, ay] = centre[Math.max(0, i - 1)];
    const [bx, by] = centre[Math.min(n - 1, i + 1)];
    const len = Math.hypot(bx - ax, by - ay) || 1;
    const nx = -(by - ay) / len;
    const ny = (bx - ax) / len;
    const w = width(i) / 2;
    left.push([x + nx * w, y + ny * w]);
    right.push([x - nx * w, y - ny * w]);
  });

  const surface = `${line(left)}${line([...right].reverse()).replace('M', 'L')}Z`;
  const inset = (side: Point[], k: number) =>
    side.map(([x, y], i): Point => [x + (centre[i][0] - x) * k, y + (centre[i][1] - y) * k]);
  const edges = line(inset(left, 0.08)) + line(inset(right, 0.08));

  const dashes: string[] = [];
  for (let i = 2; i < n - 6; i += 4) {
    const w = width(i) * 0.025;
    const a = centre[i];
    const b = centre[i + 2];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = (-(b[1] - a[1]) / len) * w;
    const ny = ((b[0] - a[0]) / len) * w;
    dashes.push(`M${r1(a[0] + nx)} ${r1(a[1] + ny)}L${r1(b[0] + nx)} ${r1(b[1] + ny)}L${r1(b[0] - nx)} ${r1(b[1] - ny)}L${r1(a[0] - nx)} ${r1(a[1] - ny)}Z`);
  }

  return { surface, edges, dashes: dashes.join(''), centre: line(centre), points: centre };
}

/** A string of prayer flags between two posts. */
export function flags(from: Point, to: Point, count = 9, size = 22) {
  const colours = ['#2f6fb5', '#f3efe4', '#c9352b', '#3f8f4f', '#e8b830'];
  const sag = Math.abs(to[0] - from[0]) * 0.12;
  const items = [];
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const x = from[0] + (to[0] - from[0]) * t;
    const y = from[1] + (to[1] - from[1]) * t + Math.sin(Math.PI * t) * sag;
    const s = size * (1 - Math.abs(t - 0.5) * 0.2);
    items.push({ d: `M${r1(x - s * 0.45)} ${r1(y)}h${r1(s * 0.9)}l${r1(-s * 0.08)} ${r1(s)}h${r1(-s * 0.74)}Z`, fill: colours[i % colours.length] });
  }
  const string = `M${from[0]} ${from[1]}Q${(from[0] + to[0]) / 2} ${(from[1] + to[1]) / 2 + sag * 2} ${to[0]} ${to[1]}`;
  return { string, items };
}
