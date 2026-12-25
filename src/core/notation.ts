import games from '#games';
import { Chess, type Move, type Square } from 'chess.js';
import { buildLine } from './pgn';

/** The two notation drills. Moves come from the model games, so castling and checks turn up. */

export const ROUND = 10;
const SQUARES = [...'abcdefgh'].flatMap((f) => [...'12345678'].map((r) => (f + r) as Square));

const shuffled = <T>(list: T[], rng: () => number) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j]!, a[i]!]; }
  return a;
};
const file = (s: string) => s.charCodeAt(0) - 97;
const square = (f: number, r: number) => (f >= 0 && f < 8 && r >= 1 && r <= 8 ? `${String.fromCharCode(97 + f)}${r}` : null);

/** Four squares to choose from: the answer and the ones it is most often mistaken for. */
export function squareOptions(answer: Square, rng: () => number = Math.random): Square[] {
  const f = file(answer), r = Number(answer[1]);
  // Mirrored file or rank (the board read from the wrong side), and the neighbours.
  const near = [square(7 - f, r), square(f, 9 - r), square(f + 1, r), square(f - 1, r), square(f, r + 1), square(f, r - 1), square(7 - f, 9 - r)]
    .filter((s): s is Square => !!s && s !== answer);
  return shuffled([answer, ...shuffled([...new Set(near)], rng).slice(0, 3)], rng);
}

export const squares = (n: number, rng: () => number = Math.random) => shuffled(SQUARES, rng).slice(0, n);

export interface MoveTask {
  fen: string; san: string; uci: string;
  /** 'play' the written move, or 'name' the one you see. */
  kind: 'play' | 'name';
  options: string[];
  orientation: 'white' | 'black';
}

/** Other legal moves that look like this one: the same destination or the same piece first. */
export function sanOptions(fen: string, san: string, rng: () => number = Math.random): string[] {
  const moves = new Chess(fen).moves({ verbose: true });
  const answer = moves.find((m) => m.san === san)!;
  const score = (m: Move) => (m.to === answer.to ? 2 : 0) + (m.piece === answer.piece ? 2 : 0) + (m.captured && answer.captured ? 1 : 0);
  const others = shuffled(moves.filter((m) => m.san !== san), rng).sort((a, b) => score(b) - score(a));
  return shuffled([san, ...[...new Set(others.map((m) => m.san))].slice(0, 3)], rng);
}

export function moveTasks(level: number, rng: () => number = Math.random): MoveTask[] {
  interface Seen { fen: string; san: string; uci: string }
  const plain: Seen[] = [], tricky: Seen[] = [];
  for (const g of shuffled(games, rng).slice(0, 4)) {
    for (const m of buildLine(g.pgn)) {
      (/[x+#=O]/.test(m.san) || m.san.length > 3 ? tricky : plain).push({ fen: m.before, san: m.san, uci: m.uci });
    }
  }
  const a = shuffled(plain, rng), b = shuffled(tricky, rng);
  // Harder levels draw mostly on captures, checks, castling and moves that need a second letter.
  const hard = level >= 4 ? ROUND : level === 3 ? 7 : 2;
  const picked = shuffled([...b.slice(0, hard), ...a.slice(0, ROUND - hard)], rng);
  return picked.map(({ fen, san, uci }, i): MoveTask => {
    const turn = fen.split(' ')[1] === 'w' ? 'white' : 'black';
    return {
      fen, san, uci,
      kind: level === 1 ? 'play' : level === 2 ? 'name' : i % 2 ? 'name' : 'play',
      options: sanOptions(fen, san, rng),
      // Below level 4 you look from the side that is moving.
      orientation: level >= 4 ? (rng() < 0.5 ? 'white' : 'black') : turn,
    };
  });
}
