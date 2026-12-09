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
const HALF = 14; // half the road's width in pixels, one unit ahead
const WIDEST = 150;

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

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const rgba = (c, alpha) => `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${alpha})`;

// Two rows of soft hills and a warm glow, so the road has somewhere to go.
// The hills slide sideways a little as the road bends, which makes the road feel real.
function drawLand(context, curve, { camera, width, height, night, alpha }) {
  const base = height * horizon(width);
  const day = 1 - night;
  const shift = -sample(curve, camera + 0.9).x * width * 0.5;

  const glow = context.createRadialGradient(width / 2, base - height * 0.03, 0, width / 2, base - height * 0.03, width * 0.36);
  glow.addColorStop(0, rgba([255, 224, 150], 0.5 * day * alpha));
  glow.addColorStop(1, rgba([255, 224, 150], 0));
  context.fillStyle = glow;
  context.fillRect(0, 0, width, height);

  const ground = context.createLinearGradient(0, base, 0, height);
  ground.addColorStop(0, rgba(mix([232, 220, 194], [30, 29, 26], night), 0.35 * alpha));
  ground.addColorStop(1, rgba(mix([232, 220, 194], [30, 29, 26], night), 0));
  context.fillStyle = ground;
  context.fillRect(0, base, width, height - base);

  const rows = [
    { rise: 0.15, phase: 1.3, slow: 0.5, fill: [[234, 222, 196], [38, 36, 32]], ridge: [[188, 170, 136], [96, 91, 80]], opacity: 0.55 },
    { rise: 0.085, phase: 4.1, slow: 1, fill: [[226, 212, 184], [30, 29, 26]], ridge: [[176, 156, 120], [110, 104, 90]], opacity: 0.8 },
  ];
  for (const row of rows) {
    const top = (x) => {
      const u = (x + shift * row.slow) / width;
      const bumps = Math.sin(u * 7 + row.phase) + 0.55 * Math.sin(u * 17 + row.phase * 2) + 0.25 * Math.sin(u * 41 + row.phase);
      // Low in the middle, where the road meets the sky, and higher at the sides.
      const away = clamp01(Math.abs(x - width / 2) / (width * 0.34));
      return base - height * row.rise * (0.18 + 0.82 * away) * (0.55 + 0.3 * bumps);
    };
    context.beginPath();
    context.moveTo(-8, base + 2);
    for (let x = -8; x <= width + 8; x += 6) context.lineTo(x, top(x));
    context.lineTo(width + 8, base + 2);
    context.closePath();
    context.fillStyle = rgba(mix(row.fill[0], row.fill[1], night), row.opacity * alpha);
    context.fill();
    context.beginPath();
    for (let x = -8; x <= width + 8; x += 6) context[x === -8 ? 'moveTo' : 'lineTo'](x, top(x));
    context.strokeStyle = rgba(mix(row.ridge[0], row.ridge[1], night), 0.6 * alpha);
    context.lineWidth = 1.2;
    context.stroke();
  }
}

let layer;
/** A cleared layer the same size and scale as the screen canvas. */
function roadLayer(context) {
  const { width, height } = context.canvas;
  layer ??= document.createElement('canvas');
  if (layer.width !== width || layer.height !== height) {
    layer.width = width;
    layer.height = height;
  }
  const g = layer.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, width, height);
  g.setTransform(context.getTransform());
  return g;
}

/** Draws the hills, the visible stretch of road and the rider on it. `drawn` (0 to 1) animates it in. */
export function drawRoad(context, curve, { camera, width, height, colors, words, drawn = 1 }) {
  context.clearRect(0, 0, width, height);
  if (!curve) return null;

  drawLand(context, curve, { camera, width, height, night: colors.night ?? 0, alpha: clamp01(drawn * 3) });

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
  const haze = (d) => (d < 0.55 ? 1 : Math.max(0.1, 1 - ((d - 0.55) / (FAR - 0.55)) * 0.9));
  const seen = points.map((p) => haze(p.d));

  // The road goes on its own layer, so it can fade behind the words without banding.
  const g = roadLayer(context);
  // The surface, from far to near so each piece covers the seam of the one behind it.
  g.fillStyle = colors.asphalt;
  for (let i = steps; i >= 1; i--) {
    const a = points[i - 1];
    const b = points[i];
    g.globalAlpha = seen[i];
    g.beginPath();
    g.moveTo(b.x - b.half, b.y - 0.7);
    g.lineTo(b.x + b.half, b.y - 0.7);
    g.lineTo(a.x + a.half, a.y + 0.2);
    g.lineTo(a.x - a.half, a.y + 0.2);
    g.fill();
  }

  g.lineCap = 'round';
  const segment = (a, b, offset) => {
    g.beginPath();
    g.moveTo(a.x + a.half * offset, a.y);
    g.lineTo(b.x + b.half * offset, b.y);
    g.stroke();
  };
  for (let i = 1; i <= steps; i++) {
    const a = points[i - 1];
    const b = points[i];
    g.globalAlpha = seen[i];
    // The dark strip along each side, with a white line just inside it.
    g.strokeStyle = colors.edge;
    g.lineWidth = Math.min(5, Math.max(1.2, 1.7 / b.d));
    segment(a, b, -1);
    segment(a, b, 1);
    g.strokeStyle = 'rgb(246, 244, 237)';
    g.lineWidth = Math.min(2.6, Math.max(0.5, 0.75 / b.d));
    segment(a, b, -0.8);
    segment(a, b, 0.8);
    // The dashes belong to the road, so they stream past as the camera moves.
    if (Math.floor((camera + b.d) / DASH) % 2) continue;
    g.strokeStyle = colors.centre;
    g.lineWidth = Math.min(5, Math.max(1, 1.5 / b.d));
    segment(a, b, 0);
  }
  g.globalAlpha = 1;
  if (words?.length) {
    g.globalCompositeOperation = 'destination-out';
    for (const [grow, strength] of [[14, 0.25], [5, 0.35]]) {
      g.fillStyle = `rgba(0, 0, 0, ${strength})`;
      for (const box of words) {
        g.beginPath();
        g.roundRect(box.left - grow, box.top - grow / 2, box.width + grow * 2, box.height + grow, 8);
        g.fill();
      }
    }
    g.globalCompositeOperation = 'source-over';
  }
  context.save();
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.drawImage(layer, 0, 0);
  context.restore();

  if (drawn < 0.4) return null;
  const [x, y] = place(BIKE);
  // Lean into the bend that is coming.
  const bend = sample(curve, camera + BIKE + 0.12).x - sample(curve, camera + BIKE - 0.02).x;
  const scale = width < 700 ? 0.95 : 1.4;
  // `words` are the boxes of the words on screen. Where one reaches the rider, he fades.
  let overlap = 0;
  for (const box of words ?? []) {
    if (x <= box.left - 28 * scale || x >= box.right + 28 * scale) continue;
    overlap = Math.max(overlap, Math.max(0, Math.min(1, (box.bottom - (y - 88 * scale)) / 30)));
  }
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
  const line = (points, w, color) => {
    context.strokeStyle = color;
    context.lineWidth = w;
    context.beginPath();
    points.forEach(([px, py], i) => (i ? context.lineTo(px, py) : context.moveTo(px, py)));
    context.stroke();
  };
  const dark = '#1c1e21';
  const chrome = '#c5c8cc';
  const jacket = '#6f5d43';
  const jeans = '#3f5f86';

  context.save();
  context.translate(x, y);
  context.scale(scale, scale);
  context.globalAlpha = 0.3 * solid;
  context.fillStyle = '#000';
  context.beginPath();
  context.ellipse(0, 1, 24, 4.5, 0, 0, Math.PI * 2);
  context.fill();
  context.globalAlpha = solid;
  context.rotate(lean);
  context.lineCap = 'round';
  context.lineJoin = 'round';

  box(-6, -30, 12, 30, 6, dark); // rear tyre
  box(-1.5, -26, 3, 20, 1.5, '#3d4044'); // tread
  box(-9, -37, 18, 9, 4, dark); // mudguard
  line([[-13, -17], [-11, -40]], 2.4, chrome); // shocks
  line([[13, -17], [11, -40]], 2.4, chrome);
  box(7, -23, 13, 7, 3.5, chrome); // exhaust
  box(16, -23, 4, 7, 3, dark);
  context.fillStyle = colors.flare; // tail light
  context.beginPath();
  context.arc(0, -33, 2.8, 0, Math.PI * 2);
  context.fill();
  box(-12, -45, 24, 9, 4.5, '#8a5a34'); // seat
  line([[-10, -44], [-17, -33], [-15, -16]], 6, jeans); // legs
  line([[10, -44], [17, -33], [15, -16]], 6, jeans);
  box(-19, -18, 7, 6, 2.5, dark); // boots
  box(12, -18, 7, 6, 2.5, dark);
  line([[-24, -53], [24, -53]], 2.5, dark); // handlebar
  line([[-24, -53], [-27, -60]], 2.5, dark); // mirrors
  line([[24, -53], [27, -60]], 2.5, dark);
  line([[-12, -64], [-21, -53]], 6, jacket); // arms
  line([[12, -64], [21, -53]], 6, jacket);
  box(-14, -71, 28, 31, 9, jacket); // jacket
  box(-1, -69, 2, 25, 1, 'rgba(0, 0, 0, 0.2)');
  box(11, -56, 12, 15, 4, '#b58b55'); // bag
  context.fillStyle = '#efe7d3'; // helmet, outlined so it still shows against a pale sky
  context.strokeStyle = dark;
  context.lineWidth = 2;
  context.beginPath();
  context.arc(0, -81, 11, 0, Math.PI * 2);
  context.fill();
  context.stroke();
  box(-1.8, -92, 3.6, 13, 1.8, colors.flare);
  box(-9, -74, 18, 3, 1.5, dark);
  context.restore();
}
