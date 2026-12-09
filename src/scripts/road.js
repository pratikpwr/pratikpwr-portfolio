// The road: one winding road through the same space the camera flies through,
// with a rider on it just ahead of the camera.
//
// Each scene lists how the road should bend while that scene is on screen, as
// [depth, lane, drop] points: depth is the distance ahead of the camera, lane is
// how far the road sits left or right (keep within ±0.2, or the rider leaves the
// screen) and drop is how far below the camera the ground is (0.11 is a crest,
// 0.2 a dip). All scenes join into one road.

const NEAR = 0.035;
const STEP = 0.02; // spacing of the pre-computed curve
const FAR = 1;
const BIKE = 0.24; // how far ahead the rider stays
const horizon = (width) => (width < 700 ? 0.66 : 0.6); // low, so the road runs under the words
const DASH = 0.035; // length of one centre-line dash, and of one gap
const HALF = 8.75; // half the road's width in pixels, one unit ahead
const WIDEST = 88;

const straight = (sway) => [0.28, 0.5, 0.74, FAR].map((d, i) => [d, i % 2 ? sway : -sway, 0.15]);

export const shapes = {
  hero: [[0.1, 0.1, 0.17], [0.24, 0.03, 0.17], [0.45, -0.19, 0.16], [0.68, 0.17, 0.14], [FAR, 0, 0.14]],
  about: [[0.3, -0.2, 0.15], [0.55, 0.2, 0.13], [0.8, -0.12, 0.14], [FAR, 0, 0.14]],
  numbers: [[0.3, 0.2, 0.19], [0.55, -0.18, 0.17], [0.8, 0.14, 0.15], [FAR, 0, 0.14]],
  journey: [[0.3, -0.14, 0.17], [0.6, 0.1, 0.15], [FAR, 0, 0.14]],
  roadA: straight(0.04),
  roadB: straight(-0.04),
  bike: [[0.3, 0.18, 0.16], [0.55, -0.2, 0.18], [0.8, 0.1, 0.14], [FAR, 0, 0.14]],
  ghat: [[0.28, -0.2, 0.19], [0.43, 0.2, 0.17], [0.58, -0.2, 0.15], [0.73, 0.19, 0.13], [FAR, -0.08, 0.12]],
  coast: [[0.3, 0.2, 0.16], [0.65, -0.2, 0.16], [FAR, 0.05, 0.14]],
  climb: [[0.28, 0.15, 0.2], [0.45, -0.18, 0.16], [0.62, 0.18, 0.12], [0.8, -0.12, 0.11], [FAR, 0, 0.11]],
  beyond: [[0.3, -0.1, 0.15], [0.52, 0.18, 0.14], [0.8, -0.14, 0.13], [FAR, 0, 0.14]],
  craft: [[0.3, 0.19, 0.18], [0.55, -0.12, 0.16], [0.76, -0.18, 0.14], [FAR, -0.05, 0.14]],
  work: [[0.3, -0.16, 0.17], [0.55, 0.18, 0.16], [0.8, 0.02, 0.13], [FAR, -0.08, 0.14]],
  cardLeft: [[0.3, 0.18, 0.16], [0.6, 0.08, 0.15], [FAR, 0.02, 0.14]],
  cardRight: [[0.3, -0.18, 0.16], [0.6, -0.08, 0.15], [FAR, -0.02, 0.14]],
  product: [[0.3, -0.2, 0.17], [0.65, 0, 0.15], [FAR, 0.12, 0.14]],
  contact: [[0.3, 0.2, 0.17], [0.6, 0.18, 0.15], [FAR, 0.15, 0.14]],
};

/** Joins the shapes of all scenes into one curve, ordered by distance. */
export function buildRoad(scenes) {
  const points = [];
  for (const { shape, anchor } of scenes) {
    for (const [d, x, y] of shapes[shape] ?? []) {
      const z = anchor + d;
      points.push({ z, x, y });
    }
  }
  points.sort((a, b) => a.z - b.z);
  // Points almost on top of each other would make the curve kink.
  return smooth(points.filter((p, i) => i === 0 || p.z - points[i - 1].z > 0.04));
}

/** Samples the spline at even steps, then rounds off its sharp turns. */
function smooth(knots) {
  if (knots.length < 2) return null;
  const from = knots[0].z;
  const length = Math.ceil((knots[knots.length - 1].z - from) / STEP) + 1;
  let table = Array.from({ length }, (_, i) => spline(knots, from + i * STEP));
  const reach = 4;
  for (let pass = 0; pass < 2; pass++) {
    table = table.map((_, i) => {
      // A narrower window at both ends keeps the first and last points in place.
      const r = Math.min(reach, i, table.length - 1 - i);
      let x = 0;
      let y = 0;
      for (let j = i - r; j <= i + r; j++) {
        x += table[j].x;
        y += table[j].y;
      }
      return { x: x / (2 * r + 1), y: y / (2 * r + 1) };
    });
  }
  return { from, table };
}

// Catmull-Rom between table entries, so the line stays round close to the camera.
function sample({ from, table }, z) {
  const at = Math.min(table.length - 1, Math.max(0, (z - from) / STEP));
  const i = Math.min(table.length - 2, Math.floor(at));
  const t = at - i;
  const a = table[Math.max(0, i - 1)];
  const b = table[i];
  const c = table[i + 1];
  const d = table[Math.min(table.length - 1, i + 2)];
  const curve = (key) =>
    b[key] +
    0.5 * t * (c[key] - a[key] + t * (2 * a[key] - 5 * b[key] + 4 * c[key] - d[key] + t * (3 * (b[key] - c[key]) + d[key] - a[key])));
  return { x: curve('x'), y: curve('y') };
}

function spline(points, z) {
  let low = 0;
  let high = points.length - 1;
  if (z <= points[0].z) return points[0];
  if (z >= points[high].z) return points[high];
  while (high - low > 1) {
    const mid = (low + high) >> 1;
    if (points[mid].z <= z) low = mid;
    else high = mid;
  }
  const a = points[low];
  const b = points[high];
  const before = points[low - 1] ?? a;
  const after = points[high + 1] ?? b;
  const span = b.z - a.z;
  const t = (z - a.z) / span;
  const t2 = t * t;
  const t3 = t2 * t;
  // Cubic Hermite spline with finite-difference slopes.
  const at = (key) => {
    const slopeA = (b[key] - before[key]) / (b.z - before.z);
    const slopeB = (after[key] - a[key]) / (after.z - a.z);
    return (
      (2 * t3 - 3 * t2 + 1) * a[key] +
      (t3 - 2 * t2 + t) * span * slopeA +
      (-2 * t3 + 3 * t2) * b[key] +
      (t3 - t2) * span * slopeB
    );
  };
  return { x: at('x'), y: at('y') };
}

/** Draws the visible stretch of road and the rider on it. `drawn` (0 to 1) animates it in. */
export function drawRoad(context, curve, { camera, width, height, colors, words, drawn = 1 }) {
  context.clearRect(0, 0, width, height);
  if (!curve) return null;

  const steps = 170;
  const far = NEAR + (FAR - NEAR) * drawn;
  const level = horizon(width);
  const place = (d) => {
    const p = sample(curve, camera + d);
    return [width / 2 + (p.x / d) * (width / 2), height * level + (p.y / d) * height * (1 - level)];
  };
  // Geometric steps put more samples near the camera, where the road is longest.
  const points = Array.from({ length: steps + 1 }, (_, i) => {
    const d = NEAR * (far / NEAR) ** (i / steps);
    const [x, y] = place(d);
    return { d, x, y, half: Math.min(WIDEST, HALF / d) };
  });
  const fade = (d) => (d < 0.55 ? 1 : Math.max(0.1, 1 - ((d - 0.55) / (FAR - 0.55)) * 0.9));

  // A faint graphite surface, so it reads as a road and the words stay clear.
  context.globalAlpha = 0.08;
  context.fillStyle = colors.edge;
  context.beginPath();
  for (const p of points) context.lineTo(p.x - p.half, p.y);
  for (let i = steps; i >= 0; i--) context.lineTo(points[i].x + points[i].half, points[i].y);
  context.fill();

  context.lineCap = 'round';
  const segment = (a, b, offset) => {
    context.beginPath();
    context.moveTo(a.x + a.half * offset, a.y);
    context.lineTo(b.x + b.half * offset, b.y);
    context.stroke();
  };
  for (let i = 1; i <= steps; i++) {
    const a = points[i - 1];
    const b = points[i];
    context.globalAlpha = fade(b.d);
    context.strokeStyle = colors.edge;
    context.lineWidth = Math.min(4.5, Math.max(1, 1.3 / b.d));
    segment(a, b, -1);
    segment(a, b, 1);
    // The dashes belong to the road, so they stream past as the camera moves.
    if (Math.floor((camera + b.d) / DASH) % 2) continue;
    context.strokeStyle = colors.centre;
    context.lineWidth = Math.min(3.5, Math.max(0.9, 1.1 / b.d));
    segment(a, b, 0);
  }
  context.globalAlpha = 1;

  if (drawn < 0.4) return null;
  const [x, y] = place(BIKE);
  // Lean into the bend that is coming.
  const bend = sample(curve, camera + BIKE + 0.12).x - sample(curve, camera + BIKE - 0.02).x;
  const scale = width < 700 ? 0.8 : 1.2;
  // `words` is the box of the scene on screen. Where it reaches the rider, he fades.
  const under = words && x > words.left - 28 * scale && x < words.right + 28 * scale;
  const overlap = under ? Math.max(0, Math.min(1, (words.bottom - (y - 88 * scale)) / 30)) : 0;
  const solid = 1 - 0.8 * overlap;
  drawRider(context, { x, y, lean: Math.max(-0.4, Math.min(0.4, bend * 1.8)), scale, solid, colors });
  return [x, y, solid];
}

// A motorcycle and its rider seen from behind. (x, y) is where the tyre meets the road.
function drawRider(context, { x, y, lean, scale, solid, colors }) {
  const box = (left, top, w, h, r, color) => {
    context.fillStyle = color;
    context.beginPath();
    context.roundRect(left, top, w, h, r);
    context.fill();
  };
  const line = (points, w) => {
    context.lineWidth = w;
    context.beginPath();
    points.forEach(([px, py], i) => (i ? context.lineTo(px, py) : context.moveTo(px, py)));
    context.stroke();
  };

  context.save();
  context.translate(x, y);
  context.scale(scale, scale);
  context.globalAlpha = 0.18 * solid;
  context.fillStyle = colors.ink;
  context.beginPath();
  context.ellipse(0, 1, 22, 4, 0, 0, Math.PI * 2);
  context.fill();
  context.globalAlpha = solid;
  context.rotate(lean);

  context.strokeStyle = colors.ink;
  context.lineCap = 'round';
  context.lineJoin = 'round';
  box(-6, -30, 12, 30, 6, colors.ink); // rear tyre
  box(7, -21, 11, 8, 4, colors.ink); // exhaust
  line([[-10, -40], [-17, -30], [-15, -14]], 6); // legs
  line([[10, -40], [17, -30], [15, -14]], 6);
  line([[-24, -50], [24, -50]], 2.5); // handlebar
  line([[-24, -50], [-27, -57]], 2.5); // mirrors
  line([[24, -50], [27, -57]], 2.5);
  line([[-12, -62], [-21, -50]], 6); // arms
  line([[12, -62], [21, -50]], 6);
  box(-14, -68, 28, 30, 9, colors.ink); // jacket
  box(-13, -42, 26, 14, 6, colors.accent); // tail
  box(-5, -35, 10, 4, 2, colors.flare); // tail light
  context.fillStyle = colors.flare;
  context.beginPath();
  context.arc(0, -77, 11, 0, Math.PI * 2); // helmet
  context.fill();
  box(-9, -77, 18, 3, 1.5, colors.paper);
  context.restore();
}
