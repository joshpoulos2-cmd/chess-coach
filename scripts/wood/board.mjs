/** The wood board: 64 squares, each cut from its own piece of maple or walnut. */
import { clamp, noise, smooth } from './noise.mjs';

export const BOARD = 1176; // 8 x 147: three device pixels per point on a 390 point screen

const MAPLE = { base: [195, 170, 122], deep: [170, 133, 80], pale: [216, 197, 152] };
const WALNUT = { base: [124, 92, 60], deep: [97, 66, 38], pale: [143, 111, 80] };

const blend = (c, to, t) => { for (let i = 0; i < 3; i++) c[i] += (to[i] - c[i]) * t; };

export function renderBoard() {
  const N = BOARD, sq = N / 8;
  const out = new Uint8ClampedArray(N * N * 4);
  for (let py = 0; py < N; py++) {
    for (let px = 0; px < N; px++) {
      const i = Math.floor(px / sq), j = Math.floor(py / sq);
      const dark = (i + j) % 2 === 1;
      const id = j * 8 + i;
      const r = (k) => noise(id * 7.31 + k, k * 3.17, 5.5); // a number of this square's own
      const w = dark ? WALNUT : MAPLE;
      const lx = px - i * sq, ly = py - j * sq;
      // Grain runs up the board, each square a few degrees off.
      const a = (r(1) - 0.5) * 0.22;
      const u = ly * Math.cos(a) - lx * Math.sin(a) + r(2) * 900; // along the grain
      let v = lx * Math.cos(a) + ly * Math.sin(a) + r(3) * 900; // across it
      // Figure: the lines wander, walnut far more than maple.
      v += (noise(u / 260, v / 60, id) - 0.5) * (dark ? 22 : 26) + (noise(u / 48, v / 14, id + 9) - 0.5) * 1.6;

      const c = [...w.base];
      // Broad bands of darker and lighter wood.
      const band = noise(v / 27, u / 420, id + 1) - 0.5;
      blend(c, band > 0 ? w.pale : w.deep, clamp(Math.abs(band) * (dark ? 0.95 : 0.75)));
      // Growth lines: soft, straight and unevenly spaced.
      const ring = (v / (13 + r(4) * 9) + noise(v / 33, u / 900, id + 2) * 2.4) % 1;
      blend(c, w.deep, smooth(0.45, 0.8, ring) * (1 - smooth(0.8, 1, ring)) * (dark ? 0.3 : 0.42) * noise(v / 9, u / 170, id + 3));
      // Fibres: long hairlines, then finer broken ones.
      const fibre = noise(v / 1.9, u / 90, id + 4) - 0.5 + (noise(v / 4.6, u / 150, id + 5) - 0.5) * 0.9;
      blend(c, fibre > 0 ? w.pale : w.deep, Math.abs(fibre) * (dark ? 0.36 : 0.62));
      const fleck = noise(v / 1.2, u / 9, id + 6) - 0.5;
      blend(c, fleck > 0 ? w.pale : w.deep, Math.abs(fleck) * (dark ? 0.24 : 0.3));
      if (dark) blend(c, [92, 60, 33], smooth(0.6, 0.9, noise(v / 12, u / 260, id + 7)) * 0.4); // darker streaks
      else blend(c, [178, 141, 84], smooth(0.62, 0.9, noise(v / 10, u / 210, id + 7)) * 0.5); // honey streaks
      // No two squares quite the same shade, and a little sheen across each.
      let k = 1 + (r(5) - 0.5) * 0.07 + (noise(px / 190, py / 190, 11) - 0.5) * 0.09;
      // Seams between the squares.
      const edge = Math.min(lx, ly, sq - 1 - lx, sq - 1 - ly);
      k *= 1 - (1 - smooth(0, 1.6, edge)) * 0.14;
      const at = (py * N + px) * 4;
      out[at] = c[0] * k; out[at + 1] = c[1] * k; out[at + 2] = c[2] * k; out[at + 3] = 255;
    }
  }
  return { width: N, height: N, data: out };
}

/** The dark walnut plank behind a game: 390 x 844 points, drawn once at 1.5 pixels a point. */
export function renderPlank() {
  const W = 585, H = 1266;
  const out = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    // Grain runs across, bending round a few knots.
    let v = y + (noise(x / 420, y / 90, 3) - 0.5) * 40 + (noise(x / 150, y / 30, 4) - 0.5) * 5;
    for (const [kx, ky, r] of [[470, 215, 46], [60, 1010, 40]]) {
      const d = ((x - kx) / (r * 3.4)) ** 2 + ((y - ky) / r) ** 2;
      v += Math.sign(y - ky || 1) * Math.exp(-d) * r * 0.5;
    }
    const c = [66, 50, 37];
    const band = noise(x / 520, v / 19, 5) - 0.5;
    blend(c, band > 0 ? [96, 76, 58] : [36, 26, 18], Math.abs(band) * 0.95);
    const ring = (v / 23 + noise(x / 400, v / 40, 6) * 2) % 1;
    blend(c, [30, 21, 14], smooth(0.5, 0.95, ring) * (1 - smooth(0.95, 1, ring)) * 0.4);
    const fibre = noise(x / 70, v / 1.4, 7) - 0.5;
    blend(c, fibre > 0 ? [110, 90, 72] : [24, 17, 12], Math.abs(fibre) * 0.42);
    blend(c, [22, 15, 10], smooth(0.66, 0.86, noise(x / 26, v / 1.2, 8)) * 0.42);
    const k = 1.12 - 0.42 * (y / H); // lighter at the top, as if lit from there
    const at = (y * W + x) * 4;
    out[at] = c[0] * k; out[at + 1] = c[1] * k; out[at + 2] = c[2] * k; out[at + 3] = 255;
  }
  return { width: W, height: H, data: out };
}
