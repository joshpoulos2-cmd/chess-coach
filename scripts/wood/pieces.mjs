/**
 * The wood pieces, our own shapes: turned bodies (a side profile spun round) and a carved
 * knight, drawn by marching rays at them. Units: a square is 100 wide, y is up.
 */
import { clamp, noise, smooth } from './noise.mjs';

export const SIZE = 256;
const SS = 2; // supersampling
const TILT = (9 * Math.PI) / 180; // the eye looks very slightly down
const COS = Math.cos(TILT), SIN = Math.sin(TILT);

/* 2D shapes, baked into distance grids. */

const segment = (px, py, ax, ay, bx, by) => {
  const dx = bx - ax, dy = by - ay;
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1));
  return Math.hypot(px - ax - dx * t, py - ay - dy * t);
};

/** Signed distance to a closed polygon. */
function polygon(pts) {
  return (x, y) => {
    let d = Infinity, inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[j];
      d = Math.min(d, segment(x, y, ax, ay, bx, by));
      if ((ay > y) !== (by > y) && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
    }
    return inside ? -d : d;
  };
}

/** A smooth closed curve through the points; a third value of 1 keeps that corner sharp. */
function curve(pts, steps = 8) {
  const out = [];
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const p = [pts[(i + n - 1) % n], pts[i], pts[(i + 1) % n], pts[(i + 2) % n]];
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      out.push([0, 1].map((k) => {
        const m1 = p[1][2] ? 0 : (p[2][k] - p[0][k]) / 2, m2 = p[2][2] ? 0 : (p[3][k] - p[1][k]) / 2;
        const t2 = t * t, t3 = t2 * t;
        return (2 * t3 - 3 * t2 + 1) * p[1][k] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p[2][k] + (t3 - t2) * m2;
      }));
    }
  }
  return out;
}

/** A disc or bead: half width r, half height h about height y, corners rounded by c. */
const bead = (y, r, h, c = h) => (x, v) => {
  const qx = x - r + c, qy = Math.abs(v - y) - h + c;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - c;
};
const ball = (y, r) => (x, v) => Math.hypot(x, v - y) - r;
/** A turned stem or cup: [radius, height] pairs from bottom to top. */
const stem = (...side) => polygon([...side.map(([r, y]) => [r, y]), ...[...side].reverse().map(([r, y]) => [-r, y])]);

const STEP = 0.25, X0 = -55, Y0 = -5, W = 440, H = 440;
function bake(shapes) {
  const g = new Float32Array(W * H);
  for (let j = 0; j < H; j++) {
    for (let i = 0; i < W; i++) {
      const x = X0 + i * STEP, y = Y0 + j * STEP;
      let d = Infinity;
      for (const s of shapes) d = Math.min(d, s(x, y));
      g[j * W + i] = d;
    }
  }
  return (x, y) => {
    let fx = (x - X0) / STEP, fy = (y - Y0) / STEP;
    const cx = clamp(fx, 0, W - 1.001), cy = clamp(fy, 0, H - 1.001);
    const i = cx | 0, j = cy | 0, u = cx - i, v = cy - j, k = j * W + i;
    const d = (g[k] * (1 - u) + g[k + 1] * u) * (1 - v) + (g[k + W] * (1 - u) + g[k + W + 1] * u) * v;
    return d + Math.hypot(fx - cx, fy - cy) * STEP;
  };
}

/* 3D */

const box = (x, y, z, hx, hy, hz, c) => {
  const qx = Math.abs(x) - hx + c, qy = Math.abs(y) - hy + c, qz = Math.abs(z) - hz + c;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - c;
};

function turned(shapes) {
  const side = bake(shapes);
  return (x, y, z) => side(Math.hypot(x, z), y);
}

/** The foot every piece stands on: a wide plate, a groove and a second ring. */
const foot = (r) => [bead(10.5, r, 4, 2.6), stem([r - 2, 12], [r - 4.5, 17]), bead(18, r - 3.5, 2.6)];

function pawn() {
  return turned([
    ...foot(27),
    stem([21, 19], [14, 24], [10, 32], [8.4, 42]),
    bead(43, 16.5, 3), bead(46.4, 12, 1.9),
    ball(57.5, 13.8),
  ]);
}

function rook() {
  const body = turned([
    ...foot(29),
    stem([22, 19], [18.5, 24], [17, 34], [16.4, 48]),
    bead(50, 20, 2.8),
    stem([17.5, 51], [22.5, 56]),
    bead(64, 25, 9.5, 1.8),
  ]);
  return (x, y, z) => {
    let d = body(x, y, z);
    if (y > 56) {
      // A hollow top, then six notches: two face the front, with a merlon between them.
      const rho = Math.hypot(x, z), ang = Math.atan2(x, z), turn = Math.PI / 3;
      d = Math.max(d, -Math.max(rho - 17, 66 - y));
      const off = ang - (Math.floor(ang / turn) + 0.5) * turn;
      d = Math.max(d, -Math.max(Math.abs(rho * Math.sin(off)) - 4.3, 65.5 - y, 10 - rho));
    }
    return d;
  };
}

function bishop() {
  const mitre = curve([[0, 46], [9, 48], [13.6, 56], [12.4, 64], [7, 72], [2.2, 77.5, 0], [0, 78.5, 1], [-2.2, 77.5], [-7, 72], [-12.4, 64], [-13.6, 56], [-9, 48]]);
  const body = turned([
    ...foot(28),
    stem([21, 19], [13.5, 24], [9.4, 32], [8, 42]),
    bead(43, 16.5, 2.8), bead(46.4, 11.5, 1.9),
    polygon(mitre),
    ball(81.5, 5),
  ]);
  return (x, y, z) => {
    let d = body(x, y, z);
    if (y > 52 && y < 80 && z > -4) {
      // The slanting cut in the mitre.
      const cut = Math.abs((x - 1) * 0.766 - (y - 66) * 0.643) - 2;
      d = Math.max(d, -Math.max(cut, -z - 3, 54 - y));
    }
    return d;
  };
}

function queen() {
  const body = turned([
    ...foot(30),
    stem([23, 19], [15, 25], [10.5, 36], [9, 52]),
    bead(53, 17.5, 2.8), bead(56.6, 12.5, 2),
    stem([9.5, 57], [11, 62], [15, 69], [22.5, 79]),
    stem([10, 72], [8, 77], [4, 79.5]),
    ball(84, 5.2),
  ]);
  const N = 9, TURN = (Math.PI * 2) / N;
  return (x, y, z) => {
    let d = body(x, y, z);
    if (y < 62) return d;
    const rho = Math.hypot(x, z), ang = Math.atan2(x, z);
    // Scoops between the points, and a bead on each point.
    const gap = (Math.round(ang / TURN - 0.5) + 0.5) * TURN;
    d = Math.max(d, -(Math.hypot(rho * Math.sin(ang - gap), y - 81.5, rho * Math.cos(ang - gap) - 22) - 7.6));
    const tip = Math.round(ang / TURN) * TURN;
    return Math.min(d, Math.hypot(rho * Math.sin(ang - tip), y - 80.6, rho * Math.cos(ang - tip) - 21) - 3.5);
  };
}

function king() {
  const body = turned([
    ...foot(30.5),
    stem([23.5, 19], [15.5, 25], [11.5, 36], [10, 51]),
    bead(52, 18.5, 2.8), bead(55.6, 13.5, 2),
    stem([10.5, 56], [12, 61], [17.5, 70], [18.5, 73]),
    bead(73.5, 19.5, 2.4),
    stem([15, 75], [10, 78], [5, 79.5]),
  ]);
  return (x, y, z) => Math.min(
    body(x, y, z),
    box(x, y - 86, z, 3.7, 9.6, 3.4, 1.3),
    box(x, y - 87.6, z, 10.4, 3.7, 3.4, 1.3),
  );
}

/* The knight faces left. Its head is a slab with rounded edges, thinner at muzzle and ears. */
const HEAD = curve([
  [-16, 19, 1], [-15, 27], [-10, 35], [-4, 42], [-2.5, 47.5], [-8, 47], [-14.5, 43.5], [-21, 40.5], [-26.5, 42.5],
  [-29, 47.5], [-27, 53], [-20, 59], [-13.5, 66], [-9.5, 72], [-9, 76], [-7.5, 85, 1], [-1, 78], [2, 76.5],
  [6, 83.5, 1], [9.5, 74.5], [16, 68], [21.5, 58], [23, 47], [21, 36], [17, 27], [17.5, 19, 1],
]);
const along = (pts) => (x, y) => {
  let d = Infinity;
  for (let i = 1; i < pts.length; i++) d = Math.min(d, segment(x, y, ...pts[i - 1], ...pts[i]));
  return d;
};
// Carved lines: the edge of the mane, its locks, the mouth and the jaw.
const bend = (...pts) => {
  const out = [];
  for (let s = 0; s <= 16; s++) {
    const t = s / 16, [a, b, c] = pts;
    out.push([0, 1].map((k) => (1 - t) * (1 - t) * a[k] + 2 * t * (1 - t) * b[k] + t * t * c[k]));
  }
  return along(out);
};
const MANE = [bend([4, 74], [21, 56], [13, 29]), bend([13.6, 64.5], [17, 63], [21, 65]), bend([16.6, 53], [19, 51], [23, 52]), bend([16.8, 42], [19, 39.5], [22.5, 39])];
const MOUTH = bend([-28, 46.6], [-23, 46.5], [-19.5, 48.6]);
const JAW = bend([-4, 47], [6, 50], [3.5, 62]);

function knight() {
  const flat = bake([polygon(HEAD.map(([x, y]) => [x * 1.05, 19 + (y - 19) * 1.03]))]);
  const base = turned([...foot(29), bead(20.5, 22, 2.4)]);
  return (x, y, z) => {
    const d2 = flat(x, y);
    let thick = 12.5 - 4.6 * smooth(-10, -27, x) - 5 * smooth(72, 84, y) + 1.5 * smooth(40, 22, y);
    const c = Math.min(6.5, thick - 0.5);
    const qx = d2 + c, qz = Math.abs(z) - thick + c;
    let head = Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - c;
    if (z > 0 && d2 < 2) {
      const face = thick - z; // depth below the front surface
      const groove = (d, r) => { head = Math.max(head, r - Math.hypot(d, face + r * 0.25)); };
      for (const m of MANE) groove(m(x, y), 1.7);
      groove(MOUTH(x, y), 1.35);
      groove(JAW(x, y), 1.3);
      head = Math.max(head, 3.1 - Math.hypot(x + 8.5, y - 66, z - thick - 0.6)); // eye socket
      head = Math.min(head, Math.hypot(x + 8.3, y - 65.8, z - thick + 2.2) - 2); // eye
      head = Math.max(head, 2 - Math.hypot(x + 24, y - 51.5, z - thick)); // nostril
      head = Math.max(head, 2.4 - Math.hypot(segment(x, y, 2.2, 79, 5, 81), face)); // inner ear
    }
    return Math.min(head, base(x, y, z));
  };
}

export const SHAPES = { P: pawn, N: knight, B: bishop, R: rook, Q: queen, K: king };

/* Wood and light */

const unit = (x, y, z) => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; };
const KEY = unit(-0.55, 0.62, 0.56);
const HALF = unit(KEY[0], KEY[1] + SIN, KEY[2] + COS);

const WOODS = {
  w: { // boxwood: pale, close grained
    base: [249, 226, 182], dark: [219, 182, 126], grain: 0.5, shade: [150, 100, 56], shadow: 0.62, gloss: 0.34,
    rim: [255, 240, 210], rimAmt: 0.1, line: [78, 46, 22], lineA: 0.95,
  },
  b: { // dark rosewood: red brown with near black figure
    base: [88, 42, 27], dark: [38, 17, 12], grain: 0.75, shade: [8, 3, 3], shadow: 0.62, gloss: 0.42,
    rim: [214, 150, 108], rimAmt: 0.34, line: [20, 9, 5], lineA: 0.95,
  },
};

function material(wood, x, y, z) {
  // A log standing off to one side gives upright, gently wandering rings.
  const d = Math.hypot(x + 34, z - 52) + noise(x / 16, y / 34, z / 16) * 9 + y * 0.045;
  const ring = (d / 6.3) % 1;
  const line = smooth(0.45, 0.9, ring) * (1 - smooth(0.9, 1, ring));
  const fibre = noise(x * 0.9, y * 0.09, z * 0.9) - 0.5;
  const figure = smooth(0.45, 0.75, noise(x / 7, y / 30, z / 7 + 40));
  const t = clamp((line * 0.75 + figure * 0.45 + fibre * 0.55) * wood.grain);
  return wood.base.map((c, i) => c + (wood.dark[i] - c) * t);
}

export function renderPiece(color, type) {
  const sdf = SHAPES[type]();
  const wood = WOODS[color];
  const n = SIZE * SS, px = 100 / n;
  const rgb = new Float32Array(n * n * 3), cover = new Uint8Array(n * n);
  // Ray march: the eye is far away along (0, sin, cos).
  for (let j = 0; j < n; j++) {
    const v = 100 - (j + 0.5) * px - 0.5;
    for (let i = 0; i < n; i++) {
      const sx = (i + 0.5) * px - 50;
      const ox = sx, oy = v * COS + SIN * 90, oz = -v * SIN + COS * 90;
      let t = 0, hit = false;
      for (let s = 0; s < 220 && t < 140; s++) {
        const d = sdf(ox, oy - SIN * t, oz - COS * t);
        if (d < 0.03) { hit = true; break; }
        t += Math.max(d * 0.8, 0.02);
      }
      if (!hit) continue;
      const x = ox, y = oy - SIN * t, z = oz - COS * t;
      const e = 0.3;
      const a = sdf(x + e, y - e, z - e), b = sdf(x - e, y - e, z + e), c = sdf(x - e, y + e, z - e), f = sdf(x + e, y + e, z + e);
      const [nx, ny, nz] = unit(a - b - c + f, -a - b + c + f, -a + b - c + f);
      let occ = 0;
      for (const [h, w] of [[1.2, 1], [3, 0.6], [6, 0.35]]) occ += clamp(1 - sdf(x + nx * h, y + ny * h, z + nz * h) / h) * w;
      const ao = clamp(1 - occ * 0.42);
      let lit = 1;
      for (let s = 0.8; s < 45;) {
        const d = sdf(x + nx * 0.4 + KEY[0] * s, y + ny * 0.4 + KEY[1] * s, z + nz * 0.4 + KEY[2] * s);
        lit = Math.min(lit, clamp((7 * d) / s));
        if (lit < 0.01) break;
        s += Math.max(d, 0.7);
      }
      const ndl = nx * KEY[0] + ny * KEY[1] + nz * KEY[2];
      const diffuse = clamp((ndl + 0.35) / 1.35) * (1 - wood.shadow * 0.5 * (1 - lit));
      const nv = clamp(ny * SIN + nz * COS);
      const nh = clamp(nx * HALF[0] + ny * HALF[1] + nz * HALF[2]);
      // Lacquer: a tight highlight, a broad glow, and a soft reflection of the sky.
      const spec = (Math.pow(nh, 60) * 1.1 + Math.pow(nh, 9) * 0.22) * wood.gloss * lit;
      const ry = 2 * nv * ny - SIN;
      const sky = smooth(0.35, 0.95, ry) * 0.12 * wood.gloss;
      const fres = Math.pow(1 - nv, 3) * wood.rimAmt * (0.6 + 0.6 * clamp(nx));
      const tex = material(wood, x, y, z);
      const k = j * n + i;
      cover[k] = 1;
      for (let q = 0; q < 3; q++) {
        const tone = wood.shade[q] * (1 - diffuse) * 0.55 + tex[q] * (0.3 + 0.8 * diffuse);
        const col = tone * (0.45 + 0.55 * ao);
        rgb[k * 3 + q] = col + (wood.rim[q] - col) * fres + [255, 243, 222][q] * (spec + sky);
      }
    }
  }
  return compose(n, rgb, cover, wood);
}

/** Outline, contact shadow, then down to the final size. */
function compose(n, rgb, cover, wood) {
  const reach = 1.15 * (n / 100); // outline width in supersampled pixels
  const R = Math.ceil(reach);
  const ring = new Float32Array(n * n);
  const offsets = [];
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) if (Math.hypot(dx, dy) <= reach) offsets.push([dx, dy]);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      if (cover[j * n + i]) continue;
      for (const [dx, dy] of offsets) {
        if (cover[(j + dy) * n + i + dx] && i + dx >= 0 && i + dx < n) { ring[j * n + i] = 1; break; }
      }
    }
  }
  const data = new Uint8ClampedArray(SIZE * SIZE * 4);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let dy = 0; dy < SS; dy++) {
        for (let dx = 0; dx < SS; dx++) {
          const k = (y * SS + dy) * n + x * SS + dx;
          // Contact shadow: a soft ellipse where the foot meets the board, falling down and right.
          const ux = ((x * SS + dx) * 100) / n - 52, uy = ((y * SS + dy) * 100) / n - 91;
          const shadow = 0.5 * (1 - smooth(0.45, 1.25, Math.hypot(ux / 33, uy / 8)));
          let col, al;
          if (cover[k]) { col = [rgb[k * 3], rgb[k * 3 + 1], rgb[k * 3 + 2]]; al = 1; }
          else if (ring[k]) {
            al = wood.lineA + shadow * (1 - wood.lineA);
            col = wood.line.map((c) => (c * wood.lineA) / al);
          } else { al = shadow; col = [30, 14, 4]; }
          r += col[0] * al; g += col[1] * al; b += col[2] * al; a += al;
        }
      }
      const at = (y * SIZE + x) * 4;
      if (a) { data[at] = r / a; data[at + 1] = g / a; data[at + 2] = b / a; data[at + 3] = (a / (SS * SS)) * 255; }
    }
  }
  return { width: SIZE, height: SIZE, data };
}
