/**
 * A QR code, made on the phone: bytes only, error correction level M, versions 1 to 10, which holds any
 * invitation link. Written from the QR standard (ISO/IEC 18004), no outside code or service.
 */

/** Per version: error bytes in each block, then the data bytes of each block. */
const BLOCKS: [number, number[]][] = [
  [10, [16]], [16, [28]], [26, [44]], [18, [32, 32]], [24, [43, 43]], [16, [27, 27, 27, 27]], [18, [31, 31, 31, 31]],
  [22, [38, 38, 39, 39]], [22, [36, 36, 36, 37, 37]], [26, [43, 43, 43, 43, 44]],
];
const ALIGN = [[], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
const MASKS: ((r: number, c: number) => boolean)[] = [
  (r, c) => (r + c) % 2 === 0, (r) => r % 2 === 0, (_, c) => c % 3 === 0, (r, c) => (r + c) % 3 === 0,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0, (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0, (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
];

/** Multiplication in the field the error bytes live in. */
function times(a: number, b: number): number {
  let out = 0;
  for (let i = 7; i >= 0; i--) out = ((out << 1) ^ ((out >> 7) * 0x11d) ^ (((b >> i) & 1) * a)) & 255;
  return out;
}

function errorBytes(data: number[], length: number): number[] {
  // The generator polynomial: (x - 1)(x - 2)(x - 4) and so on, without its leading 1.
  const gen = new Array<number>(length).fill(0);
  gen[length - 1] = 1;
  for (let i = 0, root = 1; i < length; i++, root = times(root, 2))
    for (let j = 0; j < length; j++) gen[j] = times(gen[j]!, root) ^ (gen[j + 1] ?? 0);
  const rest = new Array<number>(length).fill(0);
  for (const byte of data) {
    const lead = byte ^ rest.shift()!;
    rest.push(0);
    for (let j = 0; j < length; j++) rest[j]! ^= times(gen[j]!, lead);
  }
  return rest;
}

/** The bytes that go into the symbol, blocks interleaved. */
function codewords(bytes: Uint8Array, version: number): number[] {
  const [ecc, sizes] = BLOCKS[version - 1]!;
  const room = sizes.reduce((a, b) => a + b, 0);
  const bits: number[] = [];
  const put = (value: number, length: number) => { for (let i = length - 1; i >= 0; i--) bits.push((value >> i) & 1); };
  put(4, 4);
  put(bytes.length, version < 10 ? 8 : 16);
  for (const b of bytes) put(b, 8);
  put(0, Math.min(4, room * 8 - bits.length));
  while (bits.length % 8) bits.push(0);
  const data: number[] = [];
  for (let i = 0; i < bits.length; i += 8) data.push(Number.parseInt(bits.slice(i, i + 8).join(''), 2));
  for (let pad = 0xec; data.length < room; pad ^= 0xec ^ 0x11) data.push(pad);
  let at = 0;
  const blocks = sizes.map((n) => data.slice(at, (at += n)));
  const checks = blocks.map((b) => errorBytes(b, ecc));
  const out: number[] = [];
  for (let i = 0; i < sizes.at(-1)!; i++) for (const b of blocks) if (i < b.length) out.push(b[i]!);
  for (let i = 0; i < ecc; i++) for (const c of checks) out.push(c[i]!);
  return out;
}

/** A value with its check bits after it. */
function checked(value: number, checkBits: number, divisor: number): number {
  let rest = value;
  for (let i = 0; i < checkBits; i++) rest = (rest << 1) ^ ((rest >> (checkBits - 1)) * divisor);
  return (value << checkBits) | (rest & ((1 << checkBits) - 1));
}

/** How hard a pattern would be to read: the standard's four penalties. */
function penalty(m: boolean[][]): number {
  const size = m.length;
  let score = 0, dark = 0;
  for (const lines of [m, m[0]!.map((_, c) => m.map((row) => row[c]!))])
    for (const line of lines) {
      const text = line.map(Number).join('');
      for (const run of text.match(/0+|1+/g)!) if (run.length >= 5) score += run.length - 2;
      for (let i = text.indexOf('1011101'); i >= 0; i = text.indexOf('1011101', i + 1))
        if (/^0*$/.test(text.slice(Math.max(0, i - 4), i)) || /^0*$/.test(text.slice(i + 7, i + 11))) score += 40;
    }
  for (let r = 0; r < size; r++)
    for (let c = 0; c < size; c++) {
      if (m[r]![c]) dark++;
      if (r && c && m[r]![c] === m[r - 1]![c] && m[r]![c] === m[r]![c - 1] && m[r]![c] === m[r - 1]![c - 1]) score += 3;
    }
  return score + Math.floor(Math.abs((dark * 20) / (size * size) - 10)) * 10;
}

/** The squares of the code, true for dark, without the quiet margin. */
export function qrMatrix(text: string): boolean[][] {
  const bytes = new TextEncoder().encode(text);
  const version = BLOCKS.findIndex(([, sizes], i) => bytes.length + (i < 9 ? 2 : 3) <= sizes.reduce((a, b) => a + b, 0)) + 1;
  if (!version) throw new Error('too long for a QR code');
  const size = 17 + 4 * version;
  const grid = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
  const fixed = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
  const set = (r: number, c: number, dark: boolean) => { grid[r]![c] = dark; fixed[r]![c] = true; };

  // Timing lines, then the three corner squares with their light borders, then the small alignment squares.
  for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  for (const [cr, cc] of [[3, 3], [3, size - 4], [size - 4, 3]] as const)
    for (let r = -4; r <= 4; r++)
      for (let c = -4; c <= 4; c++) {
        const d = Math.max(Math.abs(r), Math.abs(c));
        if (grid[cr + r]?.[cc + c] !== undefined) set(cr + r, cc + c, d !== 2 && d !== 4);
      }
  const centres = ALIGN[version - 1]!;
  for (const cr of centres)
    for (const cc of centres) {
      if ((cr === 6 && (cc === 6 || cc === size - 7)) || (cc === 6 && cr === size - 7)) continue;
      for (let r = -2; r <= 2; r++) for (let c = -2; c <= 2; c++) set(cr + r, cc + c, Math.max(Math.abs(r), Math.abs(c)) !== 1);
    }

  /** Which mask and correction level, twice over. */
  const format = (mask: number) => {
    const v = checked(mask, 10, 0x537) ^ 0x5412;
    const bit = (i: number) => ((v >> i) & 1) === 1;
    for (let i = 0; i <= 5; i++) set(i, 8, bit(i));
    set(7, 8, bit(6)); set(8, 8, bit(7)); set(8, 7, bit(8));
    for (let i = 9; i < 15; i++) set(8, 14 - i, bit(i));
    for (let i = 0; i < 8; i++) set(8, size - 1 - i, bit(i));
    for (let i = 8; i < 15; i++) set(size - 15 + i, 8, bit(i));
    set(size - 8, 8, true);
  };
  format(0);
  if (version >= 7) {
    const v = checked(version, 12, 0x1f25);
    for (let i = 0; i < 18; i++) {
      const dark = ((v >> i) & 1) === 1, a = size - 11 + (i % 3), b = Math.floor(i / 3);
      set(b, a, dark);
      set(a, b, dark);
    }
  }

  // The data runs up and down in pairs of columns from the right, skipping the upright timing line.
  const words = codewords(bytes, version);
  let at = 0;
  for (let right = size - 1; right > 0; right -= 2) {
    if (right === 6) right = 5;
    const upward = ((right + 1) & 2) === 0;
    for (let step = 0; step < size; step++) {
      const r = upward ? size - 1 - step : step;
      for (const c of [right, right - 1]) {
        if (fixed[r]![c]) continue;
        grid[r]![c] = (((words[at >> 3] ?? 0) >> (7 - (at & 7))) & 1) === 1;
        at++;
      }
    }
  }

  const masked = (mask: number) => {
    format(mask);
    return grid.map((row, r) => row.map((dark, c) => dark !== (!fixed[r]![c] && MASKS[mask]!(r, c))));
  };
  return MASKS.map((_, i) => masked(i)).reduce((best, m) => (penalty(m) < penalty(best) ? m : best));
}

/** One SVG path for the dark squares, inside the four square margin a camera needs. */
export function qrPath(matrix: boolean[][]): { path: string; size: number } {
  const path = matrix.flatMap((row, r) => row.flatMap((dark, c) => (dark ? [`M${c + 4} ${r + 4}h1v1h-1z`] : []))).join('');
  return { path, size: matrix.length + 8 };
}
