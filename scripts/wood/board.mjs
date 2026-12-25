/** The wood board: 64 squares, each cut from its own piece of maple or walnut. */
import { clamp, noise, smooth } from './noise.mjs';

export const BOARD = 1176; // 8 x 147: three device pixels per point on a 390 point screen

const MAPLE = { base: [224, 190, 141], deep: [183, 139, 90], pale: [240, 214, 170] };
const WALNUT = { base: [138, 95, 62], deep: [94, 61, 40], pale: [166, 119, 79] };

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
      v += (noise(u / 95, v / 70, id) - 0.5) * (dark ? 30 : 14) + (noise(u / 30, v / 26, id + 9) - 0.5) * (dark ? 8 : 3);

      const c = [...w.base];
      // Broad bands of darker and lighter wood.
      const band = noise(v / 27, u / 420, id + 1) - 0.5;
      blend(c, band > 0 ? w.pale : w.deep, clamp(Math.abs(band) * (dark ? 1.25 : 0.8)));
      // Growth lines: unevenly spaced, soft on one side and sharp on the other.
      const ring = (v / (11 + r(4) * 9) + noise(v / 33, u / 600, id + 2) * 2.4) % 1;
      const line = smooth(0.55, 0.93, ring) * (1 - smooth(0.93, 1, ring));
      blend(c, w.deep, line * (dark ? 0.5 : 0.34) * (0.35 + noise(v / 9, u / 130, id + 3)));
      // Fibres.
      const fibre = noise(v / 1.7, u / 26, id + 4) - 0.5 + (noise(v / 4.5, u / 60, id + 5) - 0.5) * 0.8;
      blend(c, fibre > 0 ? w.pale : w.deep, Math.abs(fibre) * (dark ? 0.27 : 0.22));
      if (dark) {
        blend(c, w.deep, smooth(0.66, 0.84, noise(v / 1.6, u / 7, id + 6)) * 0.34); // open pores
        blend(c, [74, 47, 31], smooth(0.62, 0.9, noise(v / 13, u / 190, id + 7)) * 0.4); // dark streaks
      } else {
        blend(c, w.deep, smooth(0.74, 0.92, noise(v / 1.5, u / 4, id + 6)) * 0.18);
        blend(c, w.pale, smooth(0.6, 0.85, noise(v / 16, u / 3.2, id + 8)) * 0.2); // ray fleck
      }
      // No two squares quite the same shade, and a little sheen across each.
      let k = 1 + (r(5) - 0.5) * 0.1 + (noise(px / 190, py / 190, 11) - 0.5) * 0.09;
      // Seams between the squares.
      const edge = Math.min(lx, ly, sq - 1 - lx, sq - 1 - ly);
      k *= 1 - (1 - smooth(0, 3, edge)) * 0.2;
      if (ly < 4 || lx < 4) k *= 1 + (1 - Math.abs(Math.min(lx, ly) - 2.5) / 2.5) * 0.035;
      // A slightly darker rim all round.
      const rim = Math.min(px, py, N - 1 - px, N - 1 - py);
      k *= 1 - (1 - smooth(0, 17, rim)) * 0.3;
      const at = (py * N + px) * 4;
      out[at] = c[0] * k; out[at + 1] = c[1] * k; out[at + 2] = c[2] * k; out[at + 3] = 255;
    }
  }
  return { width: N, height: N, data: out };
}
