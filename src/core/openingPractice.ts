import type { Opening } from '#openings';
import weights from '../content/replyWeights.json';
import { posKey } from './chess';
import type { LineMove } from './pgn';
import { lineKey, mastery } from './repertoire';
import type { Profile } from './types';

/** Seconds for each of your moves in timed practice. */
export const MOVE_SECONDS = 10;

const table = weights as unknown as Record<string, Record<string, number | undefined> | undefined>;
const plain = (san: string) => san.replace(/[+#]/g, '');

/**
 * How likely the opponent is to choose each reply: by how often master games play it. A rare reply
 * still comes up now and then. Without figures for the position, earlier lines come up more.
 */
export function replyWeights(options: Pick<LineMove, 'san'>[], fen: string): number[] {
  const known = table[posKey(fen)];
  const games = options.map((m) => known?.[plain(m.san)] ?? 0);
  const all = games.reduce((a, b) => a + b, 0);
  return all ? games.map((n) => Math.max(n, all * 0.03)) : options.map((_, i) => 1 / (i + 1));
}

export function pickReply<T extends Pick<LineMove, 'san'>>(options: T[], fen: string, rng: () => number = Math.random): T {
  const w = replyWeights(options, fen);
  let at = rng() * w.reduce((a, b) => a + b, 0);
  return options.find((_, i) => (at -= w[i]!) < 0) ?? options[options.length - 1]!;
}

/** Lines in practice that are not yet mastered: the learned ones, or all of them before any is learned. */
export function weakLines(p: Profile, o: Opening): number[] {
  const all = o.lines.map((_, i) => i);
  const learned = all.filter((i) => p.lines[lineKey(o.id, i)]?.learned);
  return (learned.length ? learned : all).filter((i) => mastery(p, o.id, i) < 1);
}
