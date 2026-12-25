/**
 * PGN with comments, arrows and variations, to and from study chapters.
 * Pasted text is untrusted: size is limited, nothing recurses on the input, and bad moves only cut their own line short.
 */
import { Chess } from 'chess.js';
import { uciOf, START_FEN } from './chess';
import { checkPosition } from './position';
import { cleanText, MAX, newChapter, type Branch, type Chapter, type MoveNode, type Shape, type Study } from './study';

export const PGN_LIMIT = 500_000;
const MAX_MOVES = 6000;

const TOKEN = /\{([^}]*)(\}|$)|;([^\n\r]*)|^%[^\n\r]*|\[\s*(\w+)\s+"((?:\\[^\n]|[^"\\\n])*)"\s*\]|([()])|\$(\d{1,3})|(1-0|0-1|1\/2-1\/2|\*)|(0-0(?:-0)?[+#]?[!?]*)|(\d+\.*)|([A-Za-z][A-Za-z0-9=+#-]*[!?]*|--)|([!?]{1,2})/gm;
const NAG_GLYPHS = ['', '!', '?', '!!', '??', '!?', '?!'];
const BRUSH = { G: 'green', R: 'red', B: 'blue', Y: 'yellow' } as const;
const LETTER = { green: 'G', red: 'R', blue: 'B', yellow: 'Y' } as const;

/** Splits a comment into its words and its drawings. Other commands, such as clock times, are dropped. */
function readComment(raw: string): { text: string; shapes: Shape[] } {
  const shapes: Shape[] = [];
  const text = raw.replace(/\[%(\w+)([^[\]]*)\]/g, (_, name: string, body: string) => {
    if (name === 'cal' || name === 'csl') {
      for (const item of body.split(',')) {
        const m = /^\s*([GRBY])([a-h][1-8])([a-h][1-8])?\s*$/.exec(item);
        if (m && (name === 'cal') === !!m[3] && shapes.length < 32)
          shapes.push({ from: m[2]!, ...(m[3] ? { to: m[3] } : {}), color: BRUSH[m[1] as keyof typeof BRUSH] });
      }
    }
    return ' ';
  });
  return { text: cleanText(text), shapes };
}

const join = (a: string | undefined, b: string) => cleanText([a, b].filter(Boolean).join(' '));

function annotate(b: Branch, text: string, shapes: Shape[]) {
  if (text) b.comment = join(b.comment, text);
  if (shapes.length) b.shapes = [...(b.shapes ?? []), ...shapes].slice(0, 32);
}

/** Where reading is: the branch holding the last move, and the position after it. */
interface Cursor {
  node: Branch; fen: string; ply: number;
  /** The same before the last move, which is where a variation starts. */
  before: { node: Branch; fen: string; ply: number } | null;
  /** The move a following comment belongs to; null at the start of a variation and after one closes. */
  last: Branch | null;
  text: string; shapes: Shape[];
  /** An unreadable move: the rest of this line is ignored. */
  broken: boolean;
}

export interface Parsed { chapters: Chapter[]; warnings: string[]; /** From "Study: chapter" event names. */ study?: string }

/** Reads one or more games. Throws with something to show the reader when nothing can be read. */
export function parsePgn(input: string, makeId: () => string, side: Chapter['side'] = 'white'): Parsed {
  if (input.length > PGN_LIMIT) throw new Error(`That is too long. The limit is ${PGN_LIMIT / 1000} thousand characters.`);
  const chapters: Chapter[] = [];
  const warnings = new Set<string>();
  const chess = new Chess();
  let headers: Record<string, string> = {};
  let game: { chapter: Chapter; cursor: Cursor; stack: Cursor[]; moves: number } | null = null;
  let skip = false; // a game this app cannot read
  let total = 0;
  let study = '';

  const begin = () => {
    if (game || skip) return game;
    const variant = headers.Variant?.toLowerCase();
    let start = START_FEN;
    if (variant && !['standard', 'from position'].includes(variant)) {
      warnings.add('Games of other chess variants were left out.');
      skip = true;
      return null;
    }
    if (headers.FEN) {
      try {
        start = new Chess(headers.FEN).fen();
        if (checkPosition(start)) throw new Error('illegal');
      } catch {
        warnings.add('A game with an illegal starting position was left out.');
        skip = true;
        return null;
      }
    }
    const players = headers.White && headers.Black && headers.White !== '?' ? `${headers.White} - ${headers.Black}` : '';
    const event = headers.Event && headers.Event !== '?' ? headers.Event : '';
    if (event.includes(': ')) study ||= cleanText(event.slice(0, event.indexOf(': ')), MAX.name);
    const name = headers.ChapterName || (event.includes(': ') ? event.slice(event.indexOf(': ') + 2) : players || event)
      || `Chapter ${chapters.length + 1}`;
    const orientation = headers.Orientation?.toLowerCase();
    const chapter = newChapter(makeId(), name, orientation === 'white' || orientation === 'black' ? orientation : side, start);
    game = {
      chapter, stack: [], moves: 0,
      cursor: { node: chapter.root, fen: start, ply: 0, before: null, last: chapter.root, text: '', shapes: [], broken: false },
    };
    return game;
  };

  /** Notes waiting for a move that never came go on the move before. */
  const settle = (c: Cursor) => { annotate(c.node, c.text, c.shapes); c.text = ''; c.shapes = []; };

  const end = () => {
    if (game) {
      settle(game.stack[0] ?? game.cursor);
      const { chapter } = game;
      const worth = chapter.root.children.length || chapter.root.comment || chapter.root.shapes || chapter.start !== START_FEN;
      if (worth && chapters.length < MAX.chapters) chapters.push(chapter);
      else if (worth) warnings.add(`Only the first ${MAX.chapters} games were read.`);
    }
    game = null;
    skip = false;
    headers = {};
  };

  for (const m of input.matchAll(TOKEN)) {
    const [, brace, , line, tag, value, paren, nag, result, castle, , word, glyph] = m;
    if (tag !== undefined) {
      if (game || skip) end();
      headers[tag] = value!.replace(/\\(.)/g, '$1').slice(0, 2000);
      continue;
    }
    if (result !== undefined) { begin(); end(); continue; }
    const comment = brace ?? line;
    const san = castle?.replace(/0/g, 'O') ?? word;
    if (comment === undefined && !paren && !nag && !san && !glyph) continue;
    const g = begin();
    if (!g) continue;
    const c = g.cursor;

    if (paren === '(') {
      const from = c.before;
      g.stack.push(c);
      g.cursor = from && !c.broken
        ? { node: from.node, fen: from.fen, ply: from.ply, before: null, last: null, text: '', shapes: [], broken: false }
        : { ...c, broken: true, text: '', shapes: [] };
    } else if (paren === ')') {
      const outer = g.stack.pop();
      if (!outer) continue;
      settle(c);
      g.cursor = { ...outer, last: null };
    } else if (c.broken) {
      continue;
    } else if (comment !== undefined) {
      const { text, shapes } = readComment(comment);
      if (c.last) annotate(c.last, text, shapes);
      else { c.text = join(c.text, text); c.shapes.push(...shapes); }
    } else if (nag !== undefined || glyph !== undefined) {
      const n = nag !== undefined ? Number(nag) : NAG_GLYPHS.indexOf(glyph!);
      const move = c.last as MoveNode | null;
      if (move?.uci && n > 0) move.nags = [...new Set([...(move.nags ?? []), n])].slice(0, 4);
    } else if (san) {
      if (san === 'e' || san === 'p') continue; // "e.p."
      const suffix = /[!?]+$/.exec(san)?.[0] ?? '';
      const bare = san.slice(0, san.length - suffix.length);
      if (c.ply >= MAX.ply || total >= MAX_MOVES || g.moves >= MAX.nodes) {
        warnings.add('This is too long to read in full. The rest was left out.');
        c.broken = true;
        continue;
      }
      if (chess.fen() !== c.fen) chess.load(c.fen, { skipValidation: true });
      let move;
      try { move = chess.move(bare); } catch {
        warnings.add(`Could not read the move "${bare.slice(0, 10)}". The rest of that line was left out.`);
        c.broken = true;
        continue;
      }
      const uci = uciOf(move);
      let next = c.node.children.find((x) => x.uci === uci);
      if (!next) {
        next = { uci, san: move.san, children: [] };
        c.node.children.push(next);
        total++;
        g.moves++;
      }
      if (NAG_GLYPHS.indexOf(suffix) > 0) next.nags = [...new Set([...(next.nags ?? []), NAG_GLYPHS.indexOf(suffix)])];
      annotate(next, c.text, c.shapes);
      c.text = '';
      c.shapes = [];
      c.before = { node: c.node, fen: c.fen, ply: c.ply };
      c.node = next;
      c.fen = chess.fen();
      c.ply++;
      c.last = next;
    }
  }
  end();
  if (!chapters.length) throw new Error([...warnings][0] ?? 'That is not a PGN I can read.');
  return { chapters, warnings: [...warnings], ...(study ? { study } : {}) };
}

const tagValue = (s: string) => s.replace(/[\r\n]+/g, ' ').replace(/\\/g, '\\\\').replace(/"/g, '\\"');

function commentOf(b: Branch): string {
  const list = (arrows: boolean) => (b.shapes ?? []).filter((s) => !!s.to === arrows)
    .map((s) => LETTER[s.color] + s.from + (s.to ?? '')).join(',');
  const circles = list(false);
  const arrows = list(true);
  const parts = [circles && `[%csl ${circles}]`, arrows && `[%cal ${arrows}]`, b.comment].filter(Boolean);
  return parts.length ? `{ ${parts.join(' ')} }` : '';
}

export function chapterPgn(study: string, ch: Chapter): string {
  const headers: [string, string][] = [
    ['Event', `${study}: ${ch.name}`], ['ChapterName', ch.name], ['Orientation', ch.side === 'white' ? 'White' : 'Black'],
    ...(ch.start === START_FEN ? [] : [['SetUp', '1'], ['FEN', ch.start]] as [string, string][]),
    ['Result', '*'],
  ];
  const field = ch.start.split(' ');
  const first = (Number(field[5] ?? 1) - 1) * 2 + (field[1] === 'b' ? 1 : 0);
  const out: string[] = [];
  const emit = (node: MoveNode, ply: number, numbered: boolean) => {
    const half = first + ply;
    const number = half % 2 === 0 ? `${half / 2 + 1}. ` : numbered ? `${(half + 1) / 2}... ` : '';
    const glyphs = (node.nags ?? []).filter((n) => n < NAG_GLYPHS.length).slice(0, 1);
    const dollars = (node.nags ?? []).filter((n) => !glyphs.includes(n));
    out.push(number + node.san + glyphs.map((n) => NAG_GLYPHS[n]).join(''), ...dollars.map((n) => `$${n}`));
    const comment = commentOf(node);
    if (comment) out.push(comment);
    return !!comment;
  };
  /** The moves after `from`: the main move, then its alternatives in brackets, then onwards. */
  const walk = (from: Branch, ply: number, numbered: boolean) => {
    for (let b = from; b.children.length; ply++) {
      const [main, ...others] = b.children as [MoveNode, ...MoveNode[]];
      numbered = emit(main, ply, numbered);
      for (const alt of others) {
        out.push('(');
        walk(alt, ply + 1, emit(alt, ply, true));
        out.push(')');
        numbered = true;
      }
      b = main;
    }
  };
  const intro = commentOf(ch.root);
  if (intro) out.push(intro);
  walk(ch.root, 0, true);
  out.push('*');
  return `${headers.map(([k, v]) => `[${k} "${tagValue(v)}"]`).join('\n')}\n\n${out.join(' ')}\n`;
}

export const studyPgn = (s: Study) => s.chapters.map((c) => chapterPgn(s.name, c)).join('\n');
