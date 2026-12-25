// The moves actually played in your games, gathered by position, so different move orders meet.
import type { Opening } from '#openings';
import { posKey, replay, START_FEN } from './chess';
import { outcome } from './library';
import { isMine } from './mistakes';
import { linesOf } from './path';
import type { Color, Game } from './types';

/** How far into a game the tree goes, in half moves. */
export const DEPTH = 30;

export interface Tally { games: number; won: number; drawn: number; lost: number }
export interface Branch extends Tally { uci: string; san: string; key: string }
export interface TreeNode extends Tally {
  key: string;
  fen: string;
  /** One way of getting here. */
  path: string[];
  ids: string[];
  moves: Map<string, Branch>;
}
export type Tree = Map<string, TreeNode>;

/** Your average result over the finished games, 0 to 100, or null. */
export function score(t: Tally): number | null {
  const n = t.won + t.drawn + t.lost;
  return n ? Math.round((100 * (t.won + t.drawn / 2)) / n) : null;
}

interface Walk { keys: string[]; fens: string[]; sans: string[] }
const walks = new Map<string, Walk>();
function walk(g: Game): Walk {
  const moves = g.moves.slice(0, DEPTH);
  const at = `${g.id}:${moves.length}:${moves.at(-1)}`;
  let w = walks.get(at);
  if (!w) {
    const { fens, sans } = replay(g.startFen, moves);
    walks.set(at, (w = { keys: fens.map(posKey), fens, sans }));
  }
  return w;
}

const tally = (): Tally => ({ games: 0, won: 0, drawn: 0, lost: 0 });
function count(t: Tally, o: ReturnType<typeof outcome>) {
  t.games++;
  if (o !== 'open') t[o]++;
}

export function buildTree(games: Game[], colour: Color): Tree {
  const tree: Tree = new Map();
  for (const g of games) {
    if (g.userColor !== colour || g.startFen !== START_FEN || !g.moves.length || !isMine(g)) continue;
    const { keys, fens, sans } = walk(g);
    const result = outcome(g);
    // A position met twice in one game counts once.
    const seen = new Set<string>();
    for (const [i, key] of keys.entries()) {
      if (seen.has(key)) continue;
      seen.add(key);
      let node = tree.get(key);
      if (!node) tree.set(key, (node = { ...tally(), key, fen: fens[i]!, path: g.moves.slice(0, i), ids: [], moves: new Map() }));
      count(node, result);
      node.ids.push(g.id);
      if (i >= sans.length) continue;
      const uci = g.moves[i]!;
      let branch = node.moves.get(uci);
      if (!branch) node.moves.set(uci, (branch = { ...tally(), uci, san: sans[i]!, key: keys[i + 1]! }));
      count(branch, result);
    }
  }
  return tree;
}

export const branches = (node: TreeNode) => [...node.moves.values()].sort((a, b) => b.games - a.games || a.san.localeCompare(b.san));

/** The moves your chosen lines play from each position where it is your turn. */
export function bookOf(openings: Opening[], colour: Color): Map<string, Set<string>> {
  const book = new Map<string, Set<string>>();
  for (const o of openings.filter((x) => x.side === colour)) {
    for (const line of linesOf(o)) {
      for (const m of line) {
        if (m.before.split(' ')[1] !== colour[0]) continue;
        const key = posKey(m.before);
        (book.get(key) ?? book.set(key, new Set()).get(key)!).add(m.uci);
      }
    }
  }
  return book;
}

export interface Leaving { node: TreeNode; branch: Branch }
/** Where you played something your lines do not, most often first. */
export function leavings(tree: Tree, book: Map<string, Set<string>>): Leaving[] {
  const out: Leaving[] = [];
  for (const [key, own] of book) {
    const node = tree.get(key);
    if (!node) continue;
    for (const branch of node.moves.values()) if (!own.has(branch.uci)) out.push({ node, branch });
  }
  return out.sort((a, b) => b.branch.games - a.branch.games || a.node.path.length - b.node.path.length);
}

export const WEAK_GAMES = 3;
export const WEAK_SCORE = 40;

/** Positions reached at least three times where you score badly, costliest first. */
export function weakSpots(tree: Tree, max = 10): TreeNode[] {
  // The same games pass through a run of positions; name only the first.
  const first = new Map<string, TreeNode>();
  for (const node of tree.values()) {
    const s = score(node);
    if (node.path.length < 2 || node.won + node.drawn + node.lost < WEAK_GAMES || s === null || s >= WEAK_SCORE) continue;
    const same = [...node.ids].sort().join();
    const held = first.get(same);
    if (!held || node.path.length < held.path.length) first.set(same, node);
  }
  const lost = (n: TreeNode) => n.lost - n.won;
  return [...first.values()].sort((a, b) => lost(b) - lost(a) || b.games - a.games || a.path.length - b.path.length).slice(0, max);
}
