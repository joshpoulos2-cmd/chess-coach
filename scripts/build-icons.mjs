// Draws the app icons (white staunty knight on green) as PNG, with no extra dependencies.
import fs from 'node:fs';
import zlib from 'node:zlib';

const root = new URL('..', import.meta.url);
const svg = fs.readFileSync(new URL('public/pieces/staunty/wN.svg', root), 'utf8');
const paths = [...svg.matchAll(/ d="([^"]+)"/g)].map((m) => m[1]);
const find = (start) => paths.find((d) => d.startsWith(start));

/** SVG path -> list of polygons. Handles the commands used by the piece. */
function flatten(d) {
  const tokens = d.match(/[a-zA-Z]|-?(?:\d*\.\d+|\d+)(?:e-?\d+)?/g);
  const polys = [];
  let poly = [], cmd = '', i = 0, x = 0, y = 0, sx = 0, sy = 0, cx = null, cy = null;
  const num = () => Number(tokens[i++]);
  const line = (nx, ny) => { x = nx; y = ny; poly.push([x, y]); };
  const curve = (x1, y1, x2, y2, x3, y3) => {
    const x0 = x, y0 = y;
    for (let k = 1; k <= 24; k++) {
      const t = k / 24, u = 1 - t;
      poly.push([u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3,
        u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3]);
    }
    x = x3; y = y3; cx = x2; cy = y2;
  };
  while (i < tokens.length) {
    if (/[a-zA-Z]/.test(tokens[i])) cmd = tokens[i++];
    const rel = cmd === cmd.toLowerCase();
    const ox = rel ? x : 0, oy = rel ? y : 0;
    const c = cmd.toUpperCase();
    if (c === 'Z') { x = sx; y = sy; if (poly.length) polys.push(poly); poly = []; cmd = ''; continue; }
    if (c === 'M') { if (poly.length) polys.push(poly); sx = ox + num(); sy = oy + num(); poly = []; line(sx, sy); cmd = rel ? 'l' : 'L'; }
    else if (c === 'L') line(ox + num(), oy + num());
    else if (c === 'H') line(ox + num(), y);
    else if (c === 'V') line(x, oy + num());
    else if (c === 'C') curve(ox + num(), oy + num(), ox + num(), oy + num(), ox + num(), oy + num());
    else if (c === 'S') { const rx = cx === null ? x : 2 * x - cx, ry = cy === null ? y : 2 * y - cy; curve(rx, ry, ox + num(), oy + num(), ox + num(), oy + num()); }
    else throw new Error(`Unsupported path command ${cmd}`);
    if (c !== 'C' && c !== 'S') { cx = null; cy = null; }
  }
  if (poly.length) polys.push(poly);
  return polys;
}

const inside = (polys, x, y) => {
  let n = false;
  for (const p of polys)
    for (let i = 0, j = p.length - 1; i < p.length; j = i++)
      if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) n = !n;
  return n;
};

const layers = [
  { polys: flatten(find('M25.192')), color: [246, 247, 240] },
  { polys: flatten(find('M25 36.457')), color: [246, 247, 240] },
  { polys: flatten(find('M19.32')), color: [62, 92, 40] },
  { polys: flatten(find('M9.1916')), color: [62, 92, 40] },
];
const TOP = [118, 172, 74], BOTTOM = [86, 132, 52];

const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const v of b) c = crcTable[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => {
  const body = Buffer.concat([Buffer.from(type), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0); body.copy(out, 4); out.writeUInt32BE(crc(body), body.length + 4);
  return out;
};

/** share = how much of the icon the knight fills. */
function png(size, share) {
  const raw = Buffer.alloc((size * 3 + 1) * size);
  const scale = (size * share) / 40; // the piece is about 40 units tall
  const SS = 3;
  for (let py = 0; py < size; py++) {
    const bg = TOP.map((v, i) => v + ((BOTTOM[i] - v) * py) / size);
    for (let px = 0; px < size; px++) {
      const sum = [0, 0, 0];
      for (let a = 0; a < SS; a++) for (let b = 0; b < SS; b++) {
        const x = (px + (a + 0.5) / SS - size / 2) / scale + 23.5;
        const y = (py + (b + 0.5) / SS - size / 2) / scale + 25;
        let c = bg;
        for (const l of layers) if (inside(l.polys, x, y)) c = l.color;
        for (let i = 0; i < 3; i++) sum[i] += c[i];
      }
      for (let i = 0; i < 3; i++) raw[py * (size * 3 + 1) + 1 + px * 3 + i] = Math.round(sum[i] / (SS * SS));
    }
  }
  const head = Buffer.alloc(13);
  head.writeUInt32BE(size, 0); head.writeUInt32BE(size, 4); head[8] = 8; head[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

fs.mkdirSync(new URL('public/icons/', root), { recursive: true });
for (const [name, size, share] of [['apple-touch-icon', 180, 0.72], ['icon-192', 192, 0.72], ['icon-512', 512, 0.72], ['maskable-512', 512, 0.58]])
  fs.writeFileSync(new URL(`public/icons/${name}.png`, root), png(size, share));
console.log('icons written');
