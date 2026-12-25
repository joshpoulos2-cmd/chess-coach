import { Chess, type Move, type Square } from 'chess.js';
import { captureGain, lineSan, NAME, offset, pvGain, tryMove, VALUE } from './chess';
import { facts, toMove } from './why';
import type { Evaluation } from './types';

export interface MoveContext {
  fen: string;
  played: string;
  before: Evaluation; // white relative, position before the move
  after: Evaluation;
  bestPv: string[]; // from the position before
  replyPv: string[]; // from the position after the played move
}

export type ProblemKind = 'allowedMate' | 'missedMate' | 'hanging' | 'missedCapture' | 'fork' | 'pin' | 'skewer' | 'other';
export interface Explanation { kind: ProblemKind; text: string; /** Says what is wrong without giving the answer. */ hint: string }

/** Fork, pin or skewer made by the move, checked on the board. */
function motif(after: Chess, m: Move): { kind: 'fork' | 'pin' | 'skewer'; text: string } | null {
  const piece = m.promotion ?? m.piece;
  const enemy = m.color === 'w' ? 'b' : 'w';
  const targets: { sq: Square; type: Move['piece'] }[] = [];
  for (const row of after.board())
    for (const p of row) {
      if (!p || p.color !== enemy || !after.attackers(p.square, m.color).includes(m.to)) continue;
      const loose = after.attackers(p.square, enemy).length === 0;
      if (p.type === 'k' || VALUE[p.type] > VALUE[piece] || (loose && p.type !== 'p')) targets.push({ sq: p.square, type: p.type });
    }
  if (targets.length >= 2) {
    const [a, b] = targets.sort((x, y) => VALUE[y.type] - VALUE[x.type]);
    return { kind: 'fork', text: `a fork of the ${NAME[a!.type]} on ${a!.sq} and the ${NAME[b!.type]} on ${b!.sq}` };
  }
  const straight = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const diagonal = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  const dirs = piece === 'r' ? straight : piece === 'b' ? diagonal : piece === 'q' ? [...straight, ...diagonal] : [];
  for (const d of dirs) {
    const hit: { sq: Square; type: Move['piece']; color: string }[] = [];
    for (let n = 1; n < 8 && hit.length < 2; n++) {
      const sq = offset(d, m.to, n);
      if (!sq) break;
      const p = after.get(sq);
      if (p) hit.push({ sq, type: p.type, color: p.color });
    }
    const [front, back] = hit;
    if (!front || !back || front.color !== enemy || back.color !== enemy) continue;
    if (VALUE[back.type] > VALUE[front.type] && front.type !== 'p')
      return { kind: 'pin', text: `a pin of the ${NAME[front.type]} on ${front.sq} against the ${NAME[back.type]}` };
    if (VALUE[front.type] > VALUE[back.type] && VALUE[front.type] > VALUE[piece] && back.type !== 'p')
      return { kind: 'skewer', text: `a skewer through the ${NAME[front.type]} on ${front.sq} to the ${NAME[back.type]} on ${back.sq}` };
  }
  return null;
}

/**
 * What the other side can now take or threaten after `after`, without a word about what you should
 * have played. Empty when nothing is plain to see.
 */
function danger(after: Chess, reply: Move | null, taken: number): string {
  // The most valuable catch; between equals, the one the engine would play.
  const wins = (m: Move) => captureGain(after, m) * 10 + (m.lan === reply?.lan ? 1 : 0);
  const takes = after.moves({ verbose: true }).filter((m) => m.captured && captureGain(after, m) - taken >= 1)
    .sort((a, b) => wins(b) - wins(a))[0];
  if (takes) return `Your ${NAME[takes.captured!]} on ${takes.to} can be taken with ${takes.san}.`;
  if (!reply) return '';
  const safe = !new Chess(reply.after).moves({ verbose: true }).some((r) => r.to === reply.to && captureGain(new Chess(reply.after), r) > 0);
  const found = safe ? facts(after, reply).find((f) => ['fork', 'pin', 'skewer', 'attack', 'threat', 'promotes', 'near'].includes(f.kind)) : undefined;
  if (!found) return '';
  // What it hits is yours; a pawn running is theirs.
  const hits = found.kind !== 'promotes' && found.kind !== 'near';
  const text = hits ? found.text.replace(/\bthe (undefended )?(pawn|knight|bishop|rook|queen|king)\b/g, 'your $1$2') : found.text;
  return `Look out for ${reply.san}, which ${text}.`;
}

const THREATENED = /(?:can be taken with|where|to be taken by|allows|Look out for) ([a-hKQRBN][a-h1-8]?x[a-h][1-8](?:=[QRBN])?)/;

/** `text` without the sentences about a capture of theirs that cannot be made in `fen`, after their answer. */
export function afterReply(text: string, fen: string): string {
  // It is your turn again, so the question is what they could take if it were theirs.
  const now = new Chess(fen);
  const legal = new Set(toMove(now, now.turn() === 'w' ? 'b' : 'w').moves().map((m) => m.replace(/[+#]$/, '')));
  let gone = false;
  return text.split(/(?<=\.) /).filter((s) => {
    const san = THREATENED.exec(s)?.[1];
    // A sentence that leans on a dropped one goes with it.
    gone = san ? !legal.has(san) : gone && /^You (can take back|won .* for it)/.test(s);
    return !gone;
  }).join(' ');
}

/** Everything said here is checked against the position or the engine line. */
export function explain(x: MoveContext): Explanation {
  const chess = new Chess(x.fen);
  const me = chess.turn() === 'w' ? 1 : -1;
  const after = new Chess(x.fen);
  const played = tryMove(after, x.played)!;
  const bestBoard = new Chess(x.fen);
  const best = x.bestPv[0] ? tryMove(bestBoard, x.bestPv[0]) : null;
  const bestSan = best?.san ?? '';

  const mateFor = (e: Evaluation) => (e.mate === null ? 0 : e.mate * me);
  if (mateFor(x.after) < 0 && mateFor(x.before) >= 0) {
    const n = Math.abs(mateFor(x.after));
    return {
      kind: 'allowedMate',
      text: `${played.san} allows mate in ${n}: ${lineSan(after.fen(), x.replyPv, n * 2 - 1)}. ${bestSan} avoided it.`,
      hint: `This lets your opponent force checkmate in ${n}. Look at their checks.`,
    };
  }
  if (mateFor(x.before) > 0 && !(mateFor(x.after) > 0) && !after.isCheckmate()) {
    const n = mateFor(x.before);
    return {
      kind: 'missedMate',
      text: `You had mate in ${n} starting with ${bestSan}: ${lineSan(x.fen, x.bestPv, n * 2 - 1)}.`,
      hint: `There was a forced mate in ${n}. Look at every check.`,
    };
  }

  const reply = x.replyPv[0] ? tryMove(new Chess(after.fen()), x.replyPv[0]) : null;
  const taken = played.captured ? VALUE[played.captured] : 0;
  if (reply?.captured) {
    const net = captureGain(after, reply) - taken;
    if (net >= 1 && pvGain(after.fen(), x.replyPv) - taken >= 1) {
      const what = `${NAME[reply.captured]} on ${reply.to}`;
      return {
        kind: 'hanging',
        text: `${played.san} loses material. Your ${what} can be taken with ${reply.san}. ${bestSan} was better.`,
        hint: `Your ${what} can be taken and you lose material.`,
      };
    }
  }
  if (best && best.from + best.to !== played.from + played.to) {
    if (best.captured) {
      const gain = captureGain(chess, best);
      if (gain >= 1 && gain > taken && pvGain(x.fen, x.bestPv) >= 1)
        return {
          kind: 'missedCapture',
          text: `You missed ${best.san}, which wins material by taking the ${NAME[best.captured]} on ${best.to}.`,
          hint: 'There is a capture that wins material. Check every capture.',
        };
    }
    const found = motif(bestBoard, best);
    if (found && pvGain(x.fen, x.bestPv) >= 2)
      return {
        kind: found.kind,
        text: `You missed ${best.san}, ${found.text}.`,
        hint: `There was a ${found.kind} available. Look for a move that attacks two things or a line of pieces.`,
      };
  }
  return {
    kind: 'other',
    text: `${bestSan} was stronger, the line goes ${lineSan(x.fen, x.bestPv, 5)}.`,
    hint: danger(after, reply, taken) || (reply ? 'Before your next move, ask what they can do now.' : 'There was something clearly stronger here.'),
  };
}
