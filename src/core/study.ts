/** Studies: chapters that are trees of moves with notes and arrows. */
import { Chess } from 'chess.js';
import { posKey, START_FEN, tryMove, uciOf } from './chess';

export type Brush = 'green' | 'red' | 'blue' | 'yellow';
/** An arrow, or a circle when `to` is missing. */
export interface Shape { from: string; to?: string; color: Brush }
export interface Branch { comment?: string; shapes?: Shape[]; children: MoveNode[] }
export interface MoveNode extends Branch { uci: string; san: string; nags?: number[] }
export interface Chapter { id: string; name: string; /** The side you train. */ side: 'white' | 'black'; start: string; root: Branch }
export interface Study { id: string; name: string; updated: number; chapters: Chapter[] }
/** Indices into children, from the start. */
export type Path = number[];

export const MAX = { chapters: 64, nodes: 3000, ply: 600, comment: 2000, name: 80 } as const;

/** Notes are kept in a form PGN can carry: one line, no braces, no commands. */
export const cleanText = (s: string, max: number = MAX.comment) =>
  s.replace(/\s+/g, ' ').replace(/\{/g, '(').replace(/\}/g, ')').replace(/\[%/g, '[ %').trim().slice(0, max).trim();

export const newChapter = (id: string, name: string, side: Chapter['side'] = 'white', start = START_FEN): Chapter =>
  ({ id, name: cleanText(name, MAX.name) || 'Chapter', side, start, root: { children: [] } });

export function nodeAt(ch: Chapter, path: Path): Branch {
  let b: Branch = ch.root;
  for (const i of path) b = b.children[i]!;
  return b;
}

export function movesTo(ch: Chapter, path: Path): MoveNode[] {
  let b: Branch = ch.root;
  return path.map((i) => (b = b.children[i]!) as MoveNode);
}

/** The longest part of a path that still exists. */
export function clampPath(ch: Chapter, path: Path): Path {
  let b: Branch = ch.root;
  const out: Path = [];
  for (const i of path) {
    const next = b.children[i];
    if (!next) break;
    out.push(i);
    b = next;
  }
  return out;
}

export function fenAt(ch: Chapter, path: Path): string {
  const c = new Chess(ch.start);
  for (const m of movesTo(ch, path)) tryMove(c, m.uci);
  return c.fen();
}

export function countNodes(root: Branch): number {
  let n = 0;
  const stack = [root];
  while (stack.length) {
    const b = stack.pop()!;
    n += b.children.length;
    stack.push(...b.children);
  }
  return n;
}

/** Changes a copy, so what is on screen is never altered in place. */
function edit(ch: Chapter, fn: (copy: Chapter) => void): Chapter {
  const copy = structuredClone(ch);
  fn(copy);
  return copy;
}

/** Plays a move after `path`, following an existing branch when there is one. Null if it cannot be added. */
export function addMove(ch: Chapter, path: Path, uci: string): { chapter: Chapter; path: Path } | null {
  const at = nodeAt(ch, path).children.findIndex((c) => c.uci === uci);
  if (at >= 0) return { chapter: ch, path: [...path, at] };
  const m = tryMove(new Chess(fenAt(ch, path)), uci);
  if (!m || path.length >= MAX.ply || countNodes(ch.root) >= MAX.nodes) return null;
  let index = 0;
  const chapter = edit(ch, (c) => { index = nodeAt(c, path).children.push({ uci: uciOf(m), san: m.san, children: [] }) - 1; });
  return { chapter, path: [...path, index] };
}

/** Removes the move at `path` and everything after it. */
export const removeAt = (ch: Chapter, path: Path): Chapter =>
  (path.length ? edit(ch, (c) => { nodeAt(c, path.slice(0, -1)).children.splice(path.at(-1)!, 1); }) : ch);

/** Moves the variation holding this move up to be the line its siblings branch from. */
export function promote(ch: Chapter, path: Path): { chapter: Chapter; path: Path } {
  let depth = path.length - 1;
  while (depth >= 0 && path[depth] === 0) depth--;
  if (depth < 0) return { chapter: ch, path };
  const chapter = edit(ch, (c) => {
    const list = nodeAt(c, path.slice(0, depth)).children;
    list.unshift(...list.splice(path[depth]!, 1));
  });
  return { chapter, path: path.map((i, d) => (d === depth ? 0 : i)) };
}

export const setComment = (ch: Chapter, path: Path, text: string): Chapter => edit(ch, (c) => {
  const b = nodeAt(c, path);
  const t = cleanText(text);
  if (t) b.comment = t; else delete b.comment;
});

/** Draws an arrow or circle; drawing the same one again in the same colour removes it. */
export const toggleShape = (ch: Chapter, path: Path, shape: Shape): Chapter => edit(ch, (c) => {
  const b = nodeAt(c, path);
  const old = b.shapes?.find((s) => s.from === shape.from && s.to === shape.to);
  const rest = (b.shapes ?? []).filter((s) => s !== old);
  if (old?.color !== shape.color) rest.push(shape);
  if (rest.length) b.shapes = rest.slice(-32); else delete b.shapes;
});

/** A chapter from a line of moves and, optionally, one side line branching at ply `at`. */
export function chapterFromMoves(
  id: string, name: string, side: Chapter['side'], start: string, main: string[], branch?: { at: number; moves: string[] } | null,
): Chapter {
  let ch = newChapter(id, name, side, start);
  const add = (from: Path, moves: string[]) => {
    let path = from;
    for (const u of moves) {
      const next = addMove(ch, path, u);
      if (!next) break;
      ({ chapter: ch, path } = next);
    }
  };
  add([], main);
  if (branch) add(Array<number>(Math.min(branch.at, main.length)).fill(0), branch.moves);
  return ch;
}

/** Every path from the start to the end of a line, main line first. */
export function leaves(root: Branch): Path[] {
  const out: Path[] = [];
  const stack: [Branch, Path][] = [[root, []]];
  while (stack.length) {
    const [b, path] = stack.pop()!;
    if (!b.children.length) { if (path.length) out.push(path); continue; }
    for (let i = b.children.length - 1; i >= 0; i--) stack.push([b.children[i]!, [...path, i]]);
  }
  return out;
}

/** Full moves along the main line, and how many other lines branch off it. Nodes count half moves, so they are not shown. */
export function lineSize(root: Branch): { moves: number; sides: number } {
  let plies = 0;
  for (let b = root; b.children.length; b = b.children[0]!) plies++;
  return { moves: Math.ceil(plies / 2), sides: Math.max(0, leaves(root).length - 1) };
}

const sideChar = (s: Chapter['side']) => (s === 'white' ? 'w' : 'b');
/** Whether the trained side moves at this ply of the chapter. */
export const yourPly = (ch: Chapter, ply: number) => (ch.start.split(' ')[1] === sideChar(ch.side)) === (ply % 2 === 0);

/** The lines that ask you for at least one move. */
export const trainLines = (ch: Chapter) =>
  leaves(ch.root).filter((p) => p.some((_, ply) => yourPly(ch, ply)));

export interface Position { fen: string; accept: string[]; main: string; comment: string }

/** Every position where you are to move, with the moves the chapter plays there. Transpositions merge. */
export function positions(ch: Chapter): Map<string, Position> {
  const out = new Map<string, Position>();
  const chess = new Chess(ch.start);
  const stack: [Branch, string, number][] = [[ch.root, chess.fen(), 0]];
  while (stack.length) {
    const [b, fen, ply] = stack.pop()!;
    if (b.children.length && yourPly(ch, ply)) {
      const key = posKey(fen);
      const entry = out.get(key) ?? { fen, accept: [], main: b.children[0]!.uci, comment: b.children[0]!.comment ?? '' };
      for (const c of b.children) if (!entry.accept.includes(c.uci)) entry.accept.push(c.uci);
      out.set(key, entry);
    }
    for (let i = b.children.length - 1; i >= 0; i--) {
      chess.load(fen, { skipValidation: true });
      if (tryMove(chess, b.children[i]!.uci)) stack.push([b.children[i]!, chess.fen(), ply + 1]);
    }
  }
  return out;
}

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown) => typeof v === 'string';
const SQUARE = /^[a-h][1-8]$/;
const BRUSHES = ['green', 'red', 'blue', 'yellow'];
const isShape = (s: unknown) => isObj(s) && str(s.from) && SQUARE.test(s.from as string)
  && (s.to === undefined || SQUARE.test(String(s.to))) && BRUSHES.includes(s.color as string);

function validTree(root: unknown): boolean {
  const stack: [unknown, boolean, number][] = [[root, true, 0]];
  let n = 0;
  while (stack.length) {
    const [b, isRoot, ply] = stack.pop()!;
    if (!isObj(b) || !Array.isArray(b.children) || ++n > MAX.nodes + 1 || ply > MAX.ply) return false;
    if (!isRoot && !(str(b.uci) && str(b.san))) return false;
    if (b.comment !== undefined && !str(b.comment)) return false;
    if (b.shapes !== undefined && !(Array.isArray(b.shapes) && b.shapes.every(isShape))) return false;
    if (b.nags !== undefined && !(Array.isArray(b.nags) && b.nags.every((x) => Number.isInteger(x)))) return false;
    for (const c of b.children) stack.push([c, false, ply + 1]);
  }
  return true;
}

const validFen = (fen: unknown) => {
  try { new Chess(fen as string); return true; } catch { return false; }
};

/** For backups: the shape of every stored study. */
export const validStudies = (v: unknown) => isObj(v) && Object.values(v).every((s) =>
  isObj(s) && str(s.id) && str(s.name) && typeof s.updated === 'number' && Array.isArray(s.chapters)
  && s.chapters.every((c) => isObj(c) && str(c.id) && str(c.name) && (c.side === 'white' || c.side === 'black')
    && str(c.start) && validFen(c.start) && validTree(c.root)));
