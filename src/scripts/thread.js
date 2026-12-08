// The blue thread: one curve through the same space the camera flies through.
//
// Each scene lists how the thread should look while that scene is on screen, as
// [depth, x, y] points: x and y run from -1 to 1 across the viewport, and depth is
// the distance ahead of the camera. All scenes join into one curve, so scrolling
// makes the line rush past, bend and change shape between scenes.

const NEAR = 0.035;
const STEP = 0.02; // spacing of the pre-computed curve
const FAR = 1;

// A road: the line stays at one height below the camera, so it runs straight to
// the horizon, with a slight sway.
const road = (sway) => [0.28, 0.5, 0.74, FAR].map((d, i) => [d, (i % 2 ? sway : -sway) / d, 0.13 / d]);

export const shapes = {
  hero: [[0.22, 1.7, -0.25], [0.45, 1.04, 0.01], [0.62, 0.2, 0.2], [0.78, -0.86, 0.42], [0.87, -0.82, 0.22], [FAR, -0.44, 0.1]],
  about: [[0.3, -1.2, -0.2], [0.5, -0.45, -0.68], [0.66, 0.4, -0.76], [0.8, 0.92, -0.46], [FAR, 0.3, 0.02]],
  numbers: [[0.3, 1.25, 0.3], [0.52, 0.05, 0.62], [0.72, -0.84, 0.44], [0.84, -0.72, 0.16], [FAR, -0.26, 0.12]],
  journey: [[0.3, -0.75, 1.2], [0.55, -0.05, 0.62], [0.75, 0.16, 0.34], [FAR, 0, 0.18]],
  roadA: road(0.006),
  roadB: road(-0.006),
  beyond: [[0.3, -0.1, 1.2], [0.52, 0.22, 0.55], [0.7, 0.74, -0.12], [0.84, 0.9, -0.44], [FAR, 0.64, -0.34]],
  craft: [[0.3, 1.3, -0.5], [0.55, 0.1, -0.08], [0.76, -0.86, 0.34], [FAR, -0.26, 0.3]],
  work: [[0.3, -0.6, 1.2], [0.52, 0.45, 0.66], [0.7, 1.02, -0.12], [0.84, 0.74, -0.5], [FAR, 0.24, 0.04]],
  cardLeft: [[0.3, 1.25, 0.42], [0.5, 0.22, 0.68], [0.66, -0.04, 0.24], [0.8, 0.04, -0.34], [FAR, 0.16, 0.06]],
  cardRight: [[0.3, -0.25, 1.25], [0.5, -0.3, 0.16], [0.66, -0.14, -0.62], [0.8, 0.04, -0.46], [FAR, -0.04, 0.06]],
  product: [[0.3, -1.3, 0.62], [0.65, 0, 0.16], [FAR, 0.6, -0.3]],
  contact: [[0.3, 1.5, -0.2], [0.6, 1.1, -0.06], [FAR, 0.86, 0.06]],
};

/** Joins the shapes of all scenes into one curve, ordered by distance. */
export function buildThread(scenes) {
  const points = [];
  for (const { shape, anchor } of scenes) {
    for (const [d, x, y] of shapes[shape] ?? []) {
      const z = anchor + d;
      points.push({ z, x: x * d, y: y * d });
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

/** Draws the visible stretch of the thread. `drawn` (0 to 1) animates it in. */
export function drawThread(context, curve, { camera, width, height, color, drawn = 1 }) {
  context.clearRect(0, 0, width, height);
  if (!curve) return;

  const steps = 170;
  const far = NEAR + (FAR - NEAR) * drawn;
  const project = (d) => {
    const p = sample(curve, camera + d);
    return [width / 2 + (p.x / d) * (width / 2), height / 2 + (p.y / d) * (height / 2)];
  };

  context.lineCap = 'round';
  context.strokeStyle = color;
  let previous = project(NEAR);
  for (let i = 1; i <= steps; i++) {
    // Geometric steps put more samples near the camera, where the line is longest.
    const d = NEAR * (far / NEAR) ** (i / steps);
    const next = project(d);
    context.globalAlpha = d < 0.55 ? 1 : Math.max(0.1, 1 - ((d - 0.55) / (FAR - 0.55)) * 0.9);
    context.lineWidth = Math.min(3.8, Math.max(0.7, 1.15 / d));
    context.beginPath();
    context.moveTo(previous[0], previous[1]);
    context.lineTo(next[0], next[1]);
    context.stroke();
    previous = next;
  }

  context.fillStyle = color;
  context.globalAlpha = 0.22;
  context.beginPath();
  context.arc(previous[0], previous[1], 8, 0, Math.PI * 2);
  context.fill();
  context.globalAlpha = 1;
  context.beginPath();
  context.arc(previous[0], previous[1], 3.2, 0, Math.PI * 2);
  context.fill();
}
