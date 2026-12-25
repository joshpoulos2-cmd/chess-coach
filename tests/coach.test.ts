import { describe, expect, test } from 'vitest';
import { Chess, type Square } from 'chess.js';
import openings from '../src/content/openings';
import { bookIdeas } from '../src/core/coachBook';
import {
  afterResult, beforeMove, coachElo, coachLabel, demoLine, looseNote, scolds, does, hints, mistake, saidKey, stops, takeaway, threatNote, why,
  type Note, type Position, type Talk,
} from '../src/core/coach';
import { posKey, START_FEN, uciOf, VALUE, NAME } from '../src/core/chess';
import type { Analysis } from '../src/core/engine';
import { nullMove, threatFrom } from '../src/core/live';
import { newGame } from '../src/core/newGame';
import { worthAsking } from '../src/core/record';

const line = (cp: number, pv: string[], mate: number | null = null) => ({ cp, mate, pv });
const look = (lines: { cp: number; mate: number | null; pv: string[] }[]): Analysis =>
  ({ cp: lines[0]!.cp, mate: lines[0]!.mate, best: lines[0]!.pv[0]!, lines });
const at = (moves: string) => {
  const c = new Chess();
  for (const m of moves.split(' ').filter(Boolean)) c.move(m);
  return c.fen();
};
const ask = (fen: string, x: Partial<Position> = {}): Note | null =>
  beforeMove({ fen, now: null, threat: null, talk: 'key', said: new Map(), ply: 10, ...x });

describe('what comes first', () => {
  // White to move, in check from the queen.
  const check = at('e4 e5 d4 Qh4 Nc3 Qxe4+');
  test('check beats everything', () => expect(ask(check)?.text).toBe('You are in check from the queen on e4.'));
  // Their bishop attacks an undefended rook.
  const threat = '6k1/8/8/8/8/2b5/8/R5KN w - - 0 20';
  test('then a real threat, with an arrow', () => {
    const n = ask(threat, { threat: { from: 'c3', to: 'a1', mate: false } });
    expect(n).toMatchObject({ kind: 'threat', draw: { from: 'c3', to: 'a1', color: 'red' } });
    expect(n!.text).toBe('Your rook on a1 is undefended, and their bishop on c3 is attacking it.');
  });
  test('a tactic never names the move', () => {
    const fen = '4k3/8/8/3q4/8/2N5/8/4K3 w - - 0 30';
    const n = ask(fen, { now: look([line(500, ['c3d5']), line(-600, ['e1e2'])]) });
    expect(n?.kind).toBe('tactic');
    expect(n?.text).not.toMatch(/d5|Nx|knight|queen/);
  });
  test('then a loose piece, then the opening, then a plan', () => {
    expect(ask('4k3/8/8/8/7N/8/PPP5/4K3 w - - 0 30', { said: new Map() })?.kind).not.toBe('loose');
    expect(ask('4kb2/8/8/8/7N/8/PPP2PPP/R2QK2R w KQ - 0 9')?.text).toContain('Nothing defends your knight on h4');
    const book = { name: 'Italian Game', comment: 'The Italian bishop.' };
    expect(ask(at('e4 e5 Nf3 Nc6'), { book })?.text).toBe('Italian Game, next step: the Italian bishop.');
    expect(ask(at('e4 e5 Nf3 Nc6 Nc3 Nf6'))?.kind).toBe('plan');
  });
  test('nothing certain, nothing said', () => expect(ask(START_FEN)).toBeNull());
  test('a threat that wins nothing is not one', () => expect(threatNote(START_FEN, { from: 'b8', to: 'c6', mate: false })).toBeNull());
});

describe('amount of talk', () => {
  const plan = at('e4 e5 Nf3 Nc6 Nc3 Nf6');
  test('only mistakes says nothing before a move', () => expect(ask(at('e4 e5 d4 Qh4 Nc3 Qxe4+'), { talk: 'mistakes' })).toBeNull());
  test('key moments spaces plans out; every move does not', () => {
    const said = new Map([['plan:develop c1', 8]]);
    expect(ask(plan, { said, talk: 'key' })).toBeNull();
    expect(ask(plan, { said, talk: 'every' })?.kind).toBe('plan');
  });
  test('the same sentence is not repeated', () => {
    const said = new Map<string, number>();
    const first = ask(plan, { said, talk: 'every' })!;
    said.set(saidKey(first), 10);
    expect(ask(plan, { said, talk: 'every', ply: 10 })?.text).toBe(first.text);
    expect(ask(plan, { said, talk: 'every', ply: 12 })?.text).not.toBe(first.text);
  });
});

describe('after your move', () => {
  test('a hung piece is named, the better move is not', () => {
    const fen = at('e4 e5 Nf3 Nc6');
    const before = look([line(30, ['f1b5'])]);
    const after = look([line(-280, ['c6b4'])]);
    const m = mistake({ fen: at('e4 e5 Nf3 d6'), uci: 'f3g5', before, after: look([line(-280, ['d8g5'])]) });
    expect(m).toMatchObject({ cause: 'hung', reply: { from: 'd8', to: 'g5' } });
    expect(m.text).toBe('Ng5 puts your knight where Qxg5 takes it for nothing.');
    expect(fen && before && after).toBeTruthy();
  });
  test('mate allowed', () => {
    const m = mistake({ fen: at('f3 e5'), uci: 'g2g4', before: look([line(-80, ['e2e4'])]), after: look([line(-9990, ['d8h4'], -1)]) });
    expect(m.text).toBe('g4 allows Qh4, which is mate.');
  });
  test('a quiet slip says what the reply attacks', () => {
    const fen = at('e4 e5');
    const m = mistake({ fen, uci: 'g2g4', before: look([line(30, ['g1f3'])]), after: look([line(-150, ['g8f6'])]) });
    expect(m.text).toBe('After g4 they have Nf6, attacking your pawn on e4, and they are now clearly better.');
  });
  test('an opened line is between your piece and theirs', () => {
    expect(does('3qk3/8/8/8/3P4/8/8/3RK3 w - - 0 1', 'd4d5')).not.toContain('their rook');
  });
  test('what a good move does', () => {
    expect(does(START_FEN, 'e2e4')).toBe('e4 puts a pawn in the centre.');
    expect(does(START_FEN, 'g1f3')).toBe('Nf3 brings your knight into the game.');
    expect(why('best', look([line(20, ['e2e4']), line(15, ['d2d4'])]), START_FEN, 'e2e4')).not.toMatch(/find/);
  });
  test('inaccuracies never stop the game', () => {
    expect(stops('inaccuracy', { cp: 100, mate: null }, { cp: 20, mate: null }, 'w')).toBe(false);
    expect(stops('mistake', { cp: 100, mate: null }, { cp: -100, mate: null }, 'w')).toBe(true);
    expect(stops('miss', { cp: 500, mate: null }, { cp: 0, mate: null }, 'w')).toBe(true);
  });
});

describe('hints and showing', () => {
  const fen = '4k3/8/8/3q4/8/2N5/8/4K3 w - - 0 30';
  test('idea, then piece, then move', () => {
    const [idea, piece, move] = hints(fen, ['c3d5']);
    expect(idea!.text).not.toMatch(/c3|d5/);
    expect(piece).toMatchObject({ text: 'Look at your knight on c3.', draw: { from: 'c3' } });
    expect(move).toMatchObject({ text: 'The move is Nxd5.', draw: { from: 'c3', to: 'd5' } });
  });
  test('a line ends on your own move, at most three of yours', () => {
    const steps = demoLine(START_FEN, ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'g8f6']);
    expect(steps.map((s) => s.san)).toEqual(['e4', 'e5', 'Nf3', 'Nc6', 'Bc4']);
    expect(demoLine(START_FEN, ['e2e4', 'e7e5'])).toHaveLength(1);
  });
});

describe('the coach game', () => {
  const choice = { elo: 800, colour: 'white' as const, coach: true, aided: true, control: { base: 600, inc: 0 } };
  test('a lesson is unrated, with no clock', () => {
    const g = newGame({ ...choice, lesson: true }, 'a', 1);
    expect(g).toMatchObject({ lesson: true, rated: false, coach: true });
    expect(g.clock).toBeUndefined();
  });
  test('the quiet coach can be rated', () => expect(newGame({ ...choice, aided: false }, 'a', 1)).toMatchObject({ rated: true, coach: true }));
  test('two in a row move the strength by 100', () => {
    let s = afterResult(undefined, 1);
    expect(coachElo(800, s)).toBe(800);
    s = afterResult(s, 1);
    expect(coachElo(800, s)).toBe(900);
    s = afterResult(afterResult(s, 0), 0.5);
    expect(coachElo(800, s)).toBe(900);
    s = afterResult(afterResult(s, 0), 0);
    expect(coachElo(800, s)).toBe(800);
  });
  test('one lesson, the commonest', () => {
    expect(takeaway(['hung', 'fork', 'hung', 'hung'], 20)).toMatchObject({ text: 'You left material to be taken three times.', path: '/lesson/safety' });
    expect(takeaway([], 20)?.button).toBeUndefined();
    expect(takeaway([], 1)).toBeNull();
  });
  test('opening ideas come from the repertoire when openings disagree', () => {
    const all = bookIdeas(openings, 'white', ['italian']);
    expect(all.get(posKey(START_FEN))?.name).toBe('Italian Game');
    expect(bookIdeas(openings, 'white').get(posKey(START_FEN))).toBeUndefined();
  });
});

/* Random positions: every claim is checked against the board by separate code. */
function rng(seed: number) {
  return () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
}
const TYPE = Object.fromEntries(Object.entries(NAME).map(([k, v]) => [v, k]));

function claims(text: string, c: Chess) {
  const me = c.turn();
  for (const [, whose, piece, sq] of text.matchAll(/\b([Yy]our|[Tt]heir)(?: undefended)? (pawn|knight|bishop|rook|queen|king) on ([a-h][1-8])/g)) {
    const p = c.get(sq as Square);
    expect(p?.type, `${text} | ${c.fen()}`).toBe(TYPE[piece!]);
    expect(p?.color, `${text} | ${c.fen()}`).toBe(/your/i.test(whose!) ? me : me === 'w' ? 'b' : 'w');
  }
  for (const [, sq] of text.matchAll(/Nothing defends your \w+ on ([a-h][1-8])/g)) expect(c.attackers(sq as Square, me)).toEqual([]);
  for (const [, sq] of text.matchAll(/your pawn on ([a-h][1-8]) is passed/gi)) {
    const rank = (s: string) => (me === 'w' ? Number(s[1]) : 9 - Number(s[1]));
    for (const p of c.board().flat()) {
      if (p?.type === 'p' && p.color !== me && Math.abs(p.square.charCodeAt(0) - sq!.charCodeAt(0)) <= 1) expect(rank(p.square)).toBeLessThanOrEqual(rank(sq!));
    }
  }
  for (const [, file] of text.matchAll(/The ([a-h])-file has no pawns/g))
    expect(c.board().flat().filter((p) => p?.type === 'p' && p.square[0] === file)).toEqual([]);
  if (/You can castle now/.test(text)) expect(c.moves().some((m) => m.startsWith('O-O'))).toBe(true);
  if (/You are in check/.test(text)) expect(c.inCheck()).toBe(true);
  if (/queens are gone/.test(text)) expect(c.board().flat().some((p) => p?.type === 'q')).toBe(false);
}

test('500 random positions: nothing the board contradicts', () => {
  const r = rng(7);
  const pick = <T>(xs: T[]) => xs[Math.floor(r() * xs.length)]!;
  let c = new Chess();
  let history: { fen: string; uci: string }[] = [];
  let spoken = 0;
  for (let n = 0; n < 500;) {
    if (c.isGameOver() || c.history().length > 90) { c = new Chess(); history = []; }
    const moves = c.moves({ verbose: true });
    const caps = moves.filter((m) => m.captured);
    const m = caps.length && r() < 0.5 ? pick(caps) : pick(moves);
    history.push({ fen: c.fen(), uci: uciOf(m) });
    c.move(m);
    if (c.isGameOver() || c.history().length < 4) continue;
    n++;
    const fen = c.fen();
    const mine = c.moves({ verbose: true });
    // A made-up engine: claims must hold on the board whatever it says.
    const flipped = nullMove(fen);
    let threat = null;
    if (flipped) {
      const free = new Chess(flipped).moves({ verbose: true });
      const t = pick(free.filter((x) => x.captured).concat(free.slice(0, 3)));
      if (t) threat = threatFrom(flipped, look([line(0, [uciOf(mine[0]!)])]), look([line(c.turn() === 'w' ? -400 : 400, [uciOf(t)])]));
    }
    const best = pick(mine);
    const reply = () => { const k = new Chess(fen); k.move(best); const rs = k.moves({ verbose: true }); return rs.length ? uciOf(pick(rs.filter((x) => x.captured).concat(rs.slice(0, 4)))) : ''; };
    const now = look([line(c.turn() === 'w' ? 300 : -300, [uciOf(best), reply()].filter(Boolean)), line(0, [uciOf(pick(mine))])]);
    for (const talk of ['every', 'key'] as Talk[]) {
      const said = beforeMove({ fen, now, threat, last: history.at(-1), talk, said: new Map(), ply: n });
      if (!said) continue;
      spoken++;
      claims(said.text, c);
      if (said.kind === 'tactic') expect(said.text).not.toMatch(/[a-h][1-8]/);
      if (said.draw) expect(c.get(said.draw.from as Square)).toBeTruthy();
    }
    // Claims after a move are about the position it was made from or reached.
    const played = pick(mine);
    const k = new Chess(fen);
    k.move(played);
    if (k.isGameOver()) continue;
    const replies = k.moves({ verbose: true });
    const answer = pick(replies.filter((x) => x.captured).concat(replies.slice(0, 4)));
    const sign = c.turn() === 'w' ? 1 : -1;
    const bad = mistake({ fen, uci: uciOf(played), before: now, after: look([line(-300 * sign, [uciOf(answer)])]) });
    expect(bad.text).not.toContain('undefined');
    for (const [, sq] of bad.text.matchAll(/\b[a-z]+ on ([a-h][1-8])/g))
      expect(k.get(sq as Square) || new Chess(answer.after).get(sq as Square), `${bad.text} | ${fen}`).toBeTruthy();
    const taken = /leaves your (\w+) on ([a-h][1-8]) to be taken by (\S+?)(, for nothing)?\.$/.exec(bad.text);
    if (taken) {
      expect(k.get(taken[2] as Square)?.type).toBe(TYPE[taken[1]!]);
      expect(replies.some((x) => x.san === taken[3] && x.to === taken[2])).toBe(true);
    }
    const good = does(fen, uciOf(played));
    const took = /(?:taking|takes) their (\w+) on ([a-h][1-8])/.exec(good);
    if (took) expect([c.get(took[2] as Square)?.type, played.to]).toEqual([TYPE[took[1]!], took[2]]);
    const win = /wins material by taking their (\w+)/.exec(good);
    if (win) expect(VALUE[played.captured!]).toBeGreaterThan(0);
    for (const h of hints(fen, [uciOf(best)])) expect(h.text).not.toContain('undefined');
  }
  expect(spoken).toBeGreaterThan(200);
}, 60000);

describe('what the coach says after a slip, on real positions', () => {
  const f2 = at('e4 e5 Nf3 Nc6');
  const slow = { fen: f2, uci: 'a2a3', before: look([line(30, ['f1b5'])]), after: look([line(-60, ['d7d5'])]) };
  test('a trade of queens is said to be a trade, not a quiet attack', () => {
    const m = mistake({ fen: '3rk3/8/8/3q4/8/8/3Q4/3RK3 b - - 0 1', uci: 'e8e7', before: look([line(0, ['d5d2'])]), after: look([line(300, ['d2d5', 'd8d5'])]) });
    expect(m.text).toBe('Ke7 allows Qxd5, which takes your queen. You can take back, but they are now winning.');
  });
  test('an inaccuracy also says what was better; a stop does not name it', () => {
    expect(mistake({ ...slow, named: true }).text).toBe('After a3 they have d5, attacking your pawn on e4. A better move was Bb5, which brings your bishop into the game.');
    expect(mistake(slow).text).not.toMatch(/Bb5/);
  });
  test('a weakness is named without an unrelated reply', () => {
    const fen = 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 0 3';
    const m = mistake({ fen, uci: 'e8e7', before: look([line(-20, ['g8f6'])]), after: look([line(120, ['h2h3'])]) });
    expect(m.text).toBe('Ke7 gives up the right to castle, and they are now clearly better.');
  });
  test('the first moves are not scolded for a quiet slip, but a hung piece is', () => {
    expect(scolds(4, 12, 'opening')).toBe(false);
    expect(scolds(4, 12, 'hung')).toBe(true);
    expect(scolds(4, 16, 'opening')).toBe(true);
    expect(scolds(12, 12, 'opening')).toBe(true);
  });
  test('a pawn in front of its rook on a file is not called pinned, but one on a diagonal to the king is', () => {
    expect(does(at('e4 e5'), 'd1h5')).toBe('Qh5 pins their pawn on f7 to their king on e8 and attacks the undefended pawn on e5.');
    expect(does(at('e4 e5 Nf3 Nc6 Bc4 Nf6'), 'f3g5')).not.toMatch(/pins/);
  });
  test('a loose piece is not worth a word in the first five moves', () => {
    const open = '4kb2/8/8/8/7N/8/PPP2PPP/R2QK2R w KQ - 0 9';
    expect(looseNote(open)).not.toBeNull();
    expect(looseNote(open.replace('0 9', '0 4'))).toBeNull();
  });
  test('the coach card says why its strength moved', () => {
    expect(coachLabel(800, 800)).toBe('Matched to you');
    expect(coachLabel(900, 900, { step: 1, run: 0 })).toBe('Stepped up after your wins');
    expect(coachLabel(700, 700, { step: -1, run: 0 })).toBe('Eased off after your losses');
    expect(coachLabel(1000, 800, { step: 1, run: 0 })).toBe('Stronger than you');
  });
  test('a slip with no tactic names the idea behind the better move, not the move', () => {
    const fen = at('e4 e6 Nf3 a6 Bc4 h5 d3 Nc6 O-O b6');
    const m = mistake({ fen, uci: 'c2c3', before: look([line(131, ['d3d4'])]), after: look([line(20, ['h5h4'])]) });
    expect(m.text).toBe('c3 was not the strongest move here, and your advantage is gone. Think about this: fight for the centre with a pawn.');
  });
  test('passing up a capture says which kind of piece, not where', () => {
    const m = mistake({ fen: '4k3/8/8/3q4/8/2N5/8/4K3 w - - 0 30', uci: 'e1e2', before: look([line(900, ['c3d5'])]), after: look([line(300, ['d5e5'])]) });
    expect(m.text).toBe('Ke2 passes up a capture: taking their queen would have won material.');
  });
  test('a game with moves in it is asked about before it is replaced, rated or not', () => {
    const g = newGame({ elo: 800, colour: 'white', coach: true, aided: true, control: null }, 'a', 1);
    expect(worthAsking(g)).toBe(false);
    expect(worthAsking({ ...g, moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6'] })).toBe(true);
    expect(worthAsking({ ...g, rated: true, moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6'] })).toBe(true);
  });
  test('a capture just made is not "for nothing"', () => {
    const fen = at('e4 e6 Nf3 a6 Bc4 h5 d3 Nc6');
    const m = mistake({ fen, uci: 'c4e6', before: look([line(60, ['c4b3'])]), after: look([line(-250, ['d7e6'])]) });
    expect(m.text).toBe('Bxe6 puts your bishop where dxe6 takes it. You won a pawn for it.');
  });
});
