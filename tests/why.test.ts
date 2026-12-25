import { describe, expect, it } from 'vitest';
import { tryMove } from '../src/core/chess';
import type { Analysis } from '../src/core/engine';
import { whyLine, whyNot } from '../src/core/why';
import { Chess } from 'chess.js';

// Real puzzles from public/data, one per theme across the rating bands. Each sentence was checked against the board.
const CASES: [number, string, string, string[]][] = [
  [600, '88LRO', 'fork', ['Ne7+ forks the king on g8 and the rook on c8.', 'Nxc8 takes the rook on c8.',
    'You have taken a rook so far, though Black still has a capture that gains material.']],
  [900, 'v5heL', 'smotheredMate', ["Nd6# is mate. The knight on d6 gives check, Black's own pieces fill f8, d8, e7, f7 and d7."]],
  [1200, 'QtZic', 'skewer', ['Re5+ gives check.',
    'Rxh2+ takes the pawn on h2 and checks the king on h4 with the knight on h7 behind it. White has only one legal reply.',
    'Rxh7 takes the knight on h7. Nothing can take back.', 'You win a knight and a pawn.']],
  [1500, '0e1Oi', 'mateIn1', ["Qe5# is mate. The queen on e5 gives check and covers e8, e6 and d6, Black's own pieces fill f7, d7, f8, f6 and d8."]],
  [1800, 'OjRY5', 'mateIn2', ['Qxg3+ takes the pawn on g3 and gives check.',
    'Qh3# is mate. The queen on h3 gives check and covers h2, the rook on g8 covers g1 and g2.']],
  [2100, 'npIPN', 'backRankMate', ['Rxe6 takes the pawn on e6, attacks the undefended rook on e8 and threatens Rxe8 mate.',
    'Bxe6+ takes the rook on e6 and gives check. Nothing can take back. Black has only one legal reply.',
    "Rd8# is mate. The rook on d8 gives check and covers g8, Black's own pieces fill h7 and g7."]],
  [600, 'p57gS', 'discoveredAttack', ['Bh7+ gives check and opens the line of the rook on d2 to the rook on d8.',
    'Rxd8 takes the rook on d8 and attacks the undefended rook on f8.', 'Rxd8 takes the rook on d8. Nothing can take back.',
    'You have taken a rook for a bishop so far, though Black still has a capture that gains material.']],
  [900, 'tSewc', 'capturingDefender', ['Bxb6 takes the rook on b6.', 'Rxa6 takes the pawn on a6.',
    'You win a rook and a pawn for a bishop.']],
  [1200, 'bw1Db', 'deflection', ['Ra1+ gives check. Black has only one legal reply.', 'Rb3+ gives check. Black has only one legal reply.',
    'Rxa2# is mate. The rook on a2 gives check and covers a5, the rook on b3 covers b4, a3 and b5, the pawn on c2 covers b3.']],
  [1500, 'AU2bu', 'hangingPiece', [
    'Rxd1+ takes the rook on d1, gives check, pins the bishop on c1 to the rook on a1 and removes a defender of the bishop on c1. Nothing can take back. White has only one legal reply.',
    "Rxe1# is mate. The rook on e1 gives check and covers h1 and f1, White's own pieces fill g2, h2 and f2."]],
  [1800, 'UAcJv', 'sacrifice', ['Qd1+ gives check.', 'Rxd1+ takes the rook on d1 and gives check. Nothing can take back. White has only one legal reply.',
    "Rxe1# is mate. The rook on e1 gives check and covers h1 and f1, the knight on f4 covers g2, White's own pieces fill h2 and f2."]],
  [2100, 'YxD7I', 'promotion', ['Rb1+ gives check. White has only one legal reply.', 'f2 leaves the pawn one step from promotion.',
    'f1=Q+ makes a new queen and gives check.', 'You get a queen for a rook and a pawn.']],
  [600, 'Ss7DO', 'quietMove', ['b5 is a quiet move.', 'b6 is a quiet move.', 'b7 leaves the pawn one step from promotion.',
    'b8=Q makes a new queen.', 'You get a queen for a pawn.']],
  [1200, 'cM21S', 'doubleCheck', ['Nh6+ checks with two pieces at once. Black has only one legal reply.',
    'Qg8+ gives check. Black has only one legal reply.', "Nf7# is mate. The knight on f7 gives check, Black's own pieces fill g8, h7 and g7."]],
  [1500, 'MOhfL', 'trappedPiece', ['R8b3 attacks the queen on c3.', 'Rxb2 takes the queen on b2. Nothing can take back.',
    'You have taken a queen for a rook so far, though White still has a capture that gains material.']],
];

const bands = import.meta.glob<[string, string, string][]>('../public/data/puzzles/*.json', { eager: true, import: 'default' });
const load = (band: number, id: string) => {
  const row = bands[`../public/data/puzzles/${band}.json`]!.find((r) => r[0] === id)!;
  return { fen: row[1], moves: row[2].split(' ') };
};

describe('why it works', () => {
  it.each(CASES)('%i %s (%s)', (band, id, _theme, expected) => {
    const { fen, moves } = load(band, id);
    const why = whyLine(fen, moves);
    expect([...why.moves, ...(why.result ? [why.result] : [])]).toEqual(expected);
  });
});

describe('why not', () => {
  // Black to move can win the queen on d8 with the rook.
  const fen = '3q2k1/5ppp/8/8/8/8/r4PPP/3R2K1 w - - 0 1';
  const found = (cp: number, pv: string[], mate: number | null = null): Analysis => ({ cp, mate, best: pv[0]!, lines: [{ cp, mate, pv }] });
  const solution = ['d1d8'];

  it('shows the reply that takes something', () => {
    const r = whyNot(fen, 'g2g3', solution, found(-900, ['d8d1', 'g1g2']));
    expect(r.arrow).toEqual({ from: 'd8', to: 'd1' });
    expect(r.text).toBe('Black answers Qxd1+ and takes the rook on d1. You come out behind.');
  });
  it('is honest when the move loses nothing', () => {
    const r = whyNot(fen, 'd1c1', solution, found(0, ['d8e7']));
    expect(r.text).toBe('It does not lose, but it misses Rxd8#, which leads to mate.');
  });
  it('names a forced mate', () => {
    const r = whyNot(fen, 'd1c1', solution, found(-9990, ['d8d1'], -1));
    expect(r.text).toBe('Black answers Qd1+ and can force mate in 1.');
  });
  it('only ever points at a legal reply', () => {
    const c = new Chess(fen);
    tryMove(c, 'g2g3');
    expect(whyNot(fen, 'g2g3', solution, found(0, ['a8a1'])).arrow).toBeUndefined();
  });
});

describe('what falls next', () => {
  const run = (fen: string, moves: string) => whyLine(fen, moves.split(' '));

  it('names the piece that cannot be saved once the line stops short of taking it', () => {
    const why = run('6k1/ppp3pp/5q2/2PRP3/3p4/P5PP/6BK/8 b - - 0 1', 'f6e6 d5d8 g8f7 g2d5');
    expect(why.result).toBe('The queen on e6 cannot be saved.');
  });
  it('says only that material must go when the target depends on the reply', () => {
    // Pawn to d5 forks two knights: whichever steps away, the other goes.
    const why = run('6k1/8/2n1n3/8/3P4/8/8/6K1 b - - 0 1', 'g8g7 d4d5');
    expect(why.result).toBe('Black cannot avoid losing material.');
  });
  it('makes no material claim when nothing further is proven', () => {
    expect(run('4k3/8/8/8/8/8/4P3/4K3 b - - 0 1', 'e8d7 e2e4').result).toBeNull();
  });
});

describe('why not, while the puzzle is open', () => {
  it('never names the answer', () => {
    const r = whyNot('3q2k1/5ppp/8/8/8/8/r4PPP/3R2K1 w - - 0 1', 'h2h3', ['d1d8'], { cp: 0, mate: null, best: 'a2a1', lines: [{ cp: 0, mate: null, pv: ['a2a1'] }] }, true);
    expect(r.text).not.toContain('Rxd8');
  });
});
