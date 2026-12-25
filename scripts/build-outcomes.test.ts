// Writes public/data/puzzles/outcomes.json. It works in slices of a few minutes and resumes from
// scripts/.outcomes-done.jsonl, so run it until it says there is nothing left:
//   npx vitest run -c scripts/outcomes.config.ts
import { Chess } from 'chess.js';
import { appendFileSync, existsSync, readdirSync, readFileSync, writeFileSync } from 'fs';
import { test } from 'vitest';
import { tryMove } from '../src/core/chess';
import { terminalEval } from '../src/core/review';
import { lineResult } from '../src/core/why';
import type { OutcomeFile } from '../src/core/outcome';
import { nodeEngine } from './engine-node';

const DIR = 'public/data/puzzles';
const TARGETS = 'scripts/.outcomes-targets.json';
const DONE = 'scripts/.outcomes-done.jsonl';
const SLICE = 360_000;
type Target = [id: string, fen: string, moves: string];
/** Centipawns for the solver at the end, and before the other side's first move. */
type Row = [id: string, end: number, before: number | null];

/** Lines that end with material given up, or with nothing gained and no mate. */
function targets(): Target[] {
  if (existsSync(TARGETS)) return JSON.parse(readFileSync(TARGETS, 'utf8')) as Target[];
  const out: Target[] = [];
  for (const f of readdirSync(DIR).filter((f) => /^\d+\.json$/.test(f))) {
    for (const [id, fen, moves] of JSON.parse(readFileSync(`${DIR}/${f}`, 'utf8')) as Target[]) {
      const w = lineResult(fen, moves.split(' '));
      if (w.result === null ? !w.mated : /^In this line you give up|win (it all back|back more)/.test(w.result)) out.push([id, fen, moves]);
    }
  }
  writeFileSync(TARGETS, JSON.stringify(out));
  return out;
}

test('outcomes', async () => {
  const all = targets();
  const rows = new Map<string, Row>(existsSync(DONE) ? readFileSync(DONE, 'utf8').split('\n').filter(Boolean).map((l) => [(JSON.parse(l) as Row)[0], JSON.parse(l) as Row]) : []);
  const engine = nodeEngine();
  const started = Date.now();
  const solverCp = async (fen: string, solver: string) => {
    // A quick look settles the lopsided ones; anything near a border is searched properly.
    let e = terminalEval(fen) ?? await engine.analyse(fen, { depth: 10 });
    if (e.mate === null && Math.abs(e.cp) < 600) e = terminalEval(fen) ?? await engine.analyse(fen, { depth: 16 });
    return solver === 'w' ? e.cp : -e.cp;
  };
  for (const [id, fen, moves] of all) {
    if (rows.has(id)) continue;
    if (Date.now() - started > SLICE) break;
    const c = new Chess(fen);
    const solver = c.turn() === 'w' ? 'b' : 'w';
    for (const u of moves.split(' ')) tryMove(c, u);
    const end = await solverCp(c.fen(), solver);
    // Only a line that merely holds needs to know how things stood before.
    const row: Row = [id, end, end < 100 && end > -100 ? await solverCp(fen, solver) : null];
    rows.set(id, row);
    appendFileSync(DONE, `${JSON.stringify(row)}\n`);
  }
  const file: Record<keyof OutcomeFile, string[]> = { winning: [], better: [], holds: [] };
  let silent = 0;
  for (const [id, end, before] of rows.values()) {
    if (end >= 300) file.winning.push(id);
    else if (end >= 100) file.better.push(id);
    else if (end > -100 && before !== null && before <= -100) file.holds.push(id);
    else silent++;
  }
  writeFileSync(`${DIR}/outcomes.json`, JSON.stringify(Object.fromEntries(Object.entries(file).map(([k, v]) => [k, v.join(' ')]))));
  writeFileSync('scripts/.outcomes-status', `done ${rows.size} of ${all.length}: winning ${file.winning.length}, better ${file.better.length}, holds ${file.holds.length}, silent ${silent}\n`);
}, 2_400_000);
