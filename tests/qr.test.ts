/**
 * The code is read back here the way a camera app would: find the mask, undo it, gather the blocks,
 * check the error bytes and unpack the text. The same output was also read by Apple's Vision framework,
 * versions 1 to 10, on 24 December 2026.
 */
import { describe, expect, it } from 'vitest';
import { qrMatrix, qrPath } from '../src/core/qr';

const EC = [10, 16, 26, 18, 24, 16, 18, 22, 22, 26];
const DATA = [[16], [28], [44], [32, 32], [43, 43], [27, 27, 27, 27], [31, 31, 31, 31], [38, 38, 39, 39], [36, 36, 36, 37, 37], [43, 43, 43, 43, 44]];

/** Powers of 2 in the field of the error bytes. */
const EXP: number[] = [];
for (let i = 0, x = 1; i < 255; i++, x = x & 128 ? (x << 1) ^ 0x11d : x << 1) EXP.push(x);
const mul = (a: number, b: number) => (a && b ? EXP[(EXP.indexOf(a) + EXP.indexOf(b)) % 255]! : 0);

function read(m: boolean[][]): string {
  const size = m.length, version = (size - 17) / 4;
  const bit = (r: number, c: number) => (m[r]![c] ? 1 : 0);
  let format = 0;
  const cells = [[0, 8], [1, 8], [2, 8], [3, 8], [4, 8], [5, 8], [7, 8], [8, 8], [8, 7], [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0]];
  cells.forEach(([r, c], i) => { format |= bit(r!, c!) << i; });
  format ^= 0x5412;
  expect(format >> 13).toBe(0); // level M
  const mask = (format >> 10) & 7;
  const masked = (r: number, c: number) => [
    (r + c) % 2, r % 2, c % 3, (r + c) % 3, (Math.floor(r / 2) + Math.floor(c / 3)) % 2,
    ((r * c) % 2) + ((r * c) % 3), (((r * c) % 2) + ((r * c) % 3)) % 2, (((r + c) % 2) + ((r * c) % 3)) % 2,
  ][mask] === 0;
  const centres = version === 1 ? [] : version < 7 ? [6, size - 7] : [6, size / 2 - 0.5, size - 7];
  const near = (v: number) => centres.find((c) => Math.abs(v - c) <= 2);
  const reserved = (r: number, c: number) => {
    if (r === 6 || c === 6 || (r < 9 && c < 9) || (r < 9 && c >= size - 8) || (r >= size - 8 && c < 9)) return true;
    if (version >= 7 && ((r < 6 && c >= size - 11) || (c < 6 && r >= size - 11))) return true;
    const a = near(r), b = near(c);
    return a !== undefined && b !== undefined && !(a === 6 && (b === 6 || b === size - 7)) && !(b === 6 && a === size - 7);
  };
  const bits: number[] = [];
  let up = true;
  for (let right = size - 1; right > 0; right -= 2, up = !up) {
    if (right === 6) right--;
    for (let step = 0; step < size; step++) {
      const r = up ? size - 1 - step : step;
      for (const c of [right, right - 1]) if (!reserved(r, c)) bits.push(bit(r, c) ^ (masked(r, c) ? 1 : 0));
    }
  }
  const words: number[] = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) words.push(Number.parseInt(bits.slice(i, i + 8).join(''), 2));
  const sizes = DATA[version - 1]!, blocks = sizes.map(() => [] as number[]);
  let at = 0;
  for (let i = 0; i < Math.max(...sizes); i++) sizes.forEach((n, b) => { if (i < n) blocks[b]!.push(words[at++]!); });
  for (let i = 0; i < EC[version - 1]!; i++) blocks.forEach((b) => b.push(words[at++]!));
  // A block with no damage is zero at every root of the generator.
  for (const block of blocks)
    for (let i = 0; i < EC[version - 1]!; i++) expect(block.reduce((sum, byte) => mul(sum, EXP[i]!) ^ byte, 0)).toBe(0);
  const data = blocks.flatMap((b, i) => b.slice(0, sizes[i])).map((w) => w.toString(2).padStart(8, '0')).join('');
  expect(data.slice(0, 4)).toBe('0100'); // bytes
  const head = version < 10 ? 8 : 16;
  const length = Number.parseInt(data.slice(4, 4 + head), 2);
  const bytes = Array.from({ length }, (_, i) => Number.parseInt(data.slice(4 + head + i * 8, 12 + head + i * 8), 2));
  return new TextDecoder().decode(new Uint8Array(bytes));
}

describe('the invitation as a QR code', () => {
  it('reads back as the link, at every size', () => {
    for (const text of [
      'A', 'https://example.github.io/chess-coach/#/friend/ABC234',
      'https://a-rather-longer-name.example.github.io/chess-coach-public/index.html#/friend/XYZ789',
      ...[60, 100, 115, 150, 180, 213].map((n) => 'q'.repeat(n)), 'ünïcode',
      'https://somebodys-phone.github.io/chess-coach/#/friend/ABC234/ABCDEFGHJKMNPQRS',
    ]) expect(read(qrMatrix(text))).toBe(text);
  });

  it('has the three corner squares, and a white margin around the drawing', () => {
    const m = qrMatrix('https://example.test/#/friend/ABC234');
    for (const [r, c] of [[0, 0], [0, m.length - 7], [m.length - 7, 0]])
      expect([0, 1, 2, 3].map((i) => m[r! + i]![c! + i])).toEqual([true, false, true, true]);
    const drawn = qrPath(m);
    expect(drawn.size).toBe(m.length + 8);
    expect(drawn.path.startsWith('M4 4h1')).toBe(true);
  });

  it('says so when the text is too long', () => {
    expect(() => qrMatrix('x'.repeat(214))).toThrow();
  });
});
