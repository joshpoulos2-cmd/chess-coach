import { describe, expect, it } from 'vitest';
import { readMany, splitPgn, pgnToGame } from '../src/core/importGames';
import { chapterPgn, parsePgn } from '../src/core/studyPgn';

let n = 0;
const id = () => `c${n++}`;
const G1 = '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7 1-0';
const G2 = '1. d4 d5 2. c4 e6 3. Nc3 Nf6 0-1';

describe('importing several games', () => {
  it('splits files whose games do not start with an Event tag', () => {
    const text = `[White "A"]\n[Black "B"]\n[Result "1-0"]\n\n${G1}\n\n[White "C"]\n[Black "D"]\n[Result "0-1"]\n\n${G2}\n`;
    expect(splitPgn(text)).toHaveLength(2);
  });
  it('splits games separated only by a blank line, without headers', () => {
    expect(splitPgn(`${G1}\n\n${G2}\n`)).toHaveLength(2);
  });
  it('splits a file with a byte order mark and Windows line ends', () => {
    const one = (w: string, g: string) => `[Event "x"]\r\n[White "${w}"]\r\n[Black "Z"]\r\n[Result "*"]\r\n\r\n${g}\r\n`;
    expect(splitPgn(`\uFEFF${one('A', G1)}\r\n${one('B', G2)}`)).toHaveLength(2);
  });
  it('reads zero castling, glyphs, comments and clock notes', async () => {
    const text = `[Event "x"]\n[White "A"]\n[Black "B"]\n[Result "1-0"]\n\n1. e4 {[%clk 0:03:00]} e5 {[%clk 0:03:00]} 2. Nf3 $1 Nc6 3. Bc4?! Nf6 4. d3 Be7 5. 0-0 0-0 1-0\n`;
    const g = await readMany(splitPgn(text), 'pgn');
    expect(g).toHaveLength(1);
    expect(g[0]!.moves).toHaveLength(10);
  });
  it('keeps a game whose date is unknown', () => {
    const g = pgnToGame(`[Event "x"]\n[Date "????.??.??"]\n[White "A"]\n[Black "B"]\n\n${G1}`, 'pgn');
    expect(Number.isFinite(g.t)).toBe(true);
  });
});

describe('study PGN', () => {
  const text = `[Event "Mine: Italian"]\n[Result "*"]\n\n1. e4 e5 {Centre.} 2. Nf3 (2. Bc4 Nf6 (2... Bc5 {Quiet.}) 3. d3) 2... Nc6 3. Bb5 *\n\n[Event "Mine: Queen's Gambit"]\n[FEN "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"]\n[SetUp "1"]\n\n1. d4 d5 2. c4 *\n`;
  it('round trips variations and comments', () => {
    const a = parsePgn(text, id);
    expect(a.chapters).toHaveLength(2);
    expect(a.study).toBe('Mine');
    const out = a.chapters.map((c) => chapterPgn('Mine', c)).join('\n');
    const b = parsePgn(out, id);
    expect(b.chapters.map((c) => c.root)).toEqual(a.chapters.map((c) => c.root));
    expect(b.warnings).toEqual([]);
  });
  it('reads a chapter that starts from a position and one with black to move', () => {
    const fen = '4k3/8/8/8/8/8/4P3/4K3 b - - 0 1';
    const a = parsePgn(`[Event "x"]\n[FEN "${fen}"]\n[SetUp "1"]\n\n1... Ke7 2. e4 Kd6 *`, id);
    expect(a.chapters[0]!.start).toBe(fen);
    expect(a.chapters[0]!.root.children[0]!.san).toBe('Ke7');
    const b = parsePgn(chapterPgn('S', a.chapters[0]!), id);
    expect(b.chapters[0]!.root).toEqual(a.chapters[0]!.root);
  });
  it('survives odd input without throwing something unreadable', () => {
    for (const s of ['', '   ', '[Event "x"]', '1. e4 e5 2. Qxx9', '{{{', '(((1. e4)))', '1. e4 (1. d4 (1. c4 (1. Nf3', '\u0000\u0001', '$$$ 1-0 *']) {
      try { parsePgn(s, id); } catch (e) { expect((e as Error).message.length).toBeGreaterThan(5); }
    }
  });
});

describe('chapter size', () => {
  it('counts full moves on the main line and the side lines apart', async () => {
    const { lineSize } = await import('../src/core/study');
    const c = parsePgn('[Event "x"]\n\n1. e4 e5 2. Nf3 (2. Bc4 Nf6) 2... Nc6 3. Bb5 *', id).chapters[0]!;
    expect(lineSize(c.root)).toEqual({ moves: 3, sides: 1 });
    expect(lineSize({ children: [] })).toEqual({ moves: 0, sides: 0 });
  });
});
