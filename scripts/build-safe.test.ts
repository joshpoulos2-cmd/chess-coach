// Builds public/data/safe.json ("Is it safe?") and public/data/clock.json ("Use your clock")
// from the bundled puzzles and model games. Resumable: run until it says it is complete.
//
//   STEP=safe   npx vitest run --config scripts/safe.config.ts   candidates at depth 13
//   STEP=verify npx vitest run --config scripts/safe.config.ts   every one again at depth 16, then writes safe.json
//   STEP=deep   npx vitest run --config scripts/safe.config.ts   the finished file once more, deeper
//   STEP=check  npx vitest run --config scripts/safe.config.ts   100 random ones at depth 20; prints the error rate
//   STEP=clock  / STEP=clockdeep / STEP=clockcheck                                the same for the clock positions
//
// SECS limits one run (default 55). STATE is the folder for progress between runs.
import { Chess, type Move } from 'chess.js';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { test } from 'vitest';
import games from '../content/all/games.mjs';
import { captureGain, pvGain, tryMove, uciOf, VALUE } from '../src/core/chess';
import type { Analysis } from '../src/core/engine';
import { buildLine } from '../src/core/pgn';
import { materialLoss, reasonFor, staticallySafe, type SafeCand, type SafeRow } from '../src/core/safety';
import type { ClockRow } from '../src/core/clockDrill';
import { nodeEngine } from './engine-node';

const SECS = Number(process.env.SECS ?? 55);
const DIR = process.env.STATE ?? `${tmpdir()}/chess-coach-safe`;
const OUT = 'public/data/safe.json';
const CLOCK = 'public/data/clock.json';
const ROWS = 790;
const CLOCKS = 150; // of each kind
/** Most rows whose first unsafe move has this reason, so the reasons stay varied. */
const CAPS: Record<string, number> = { undefended: 250, exchange: 130, material: 140 };

const read = <T>(path: string, other: T): T => (existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) as T : other);
const save = (name: string, value: unknown) => writeFileSync(`${DIR}/${name}.json`, JSON.stringify(value));

let seed = Number(process.env.SEED ?? 11);
const rng = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
const shuffled = <T>(a: T[]) => {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j]!, a[i]!]; }
  return a;
};

interface Source { fen: string; blunder?: string; played?: string; from: string }

function sources(): Source[] {
  const puzzles: Source[] = [];
  for (let band = 600; band <= 1800; band += 100) {
    const rows = JSON.parse(readFileSync(`public/data/puzzles/${band}.json`, 'utf8')) as [string, string, string][];
    for (const [, fen, moves] of shuffled(rows).slice(0, 260)) puzzles.push({ fen, blunder: moves.split(' ')[0]!, from: 'From a puzzle game' });
  }
  const master: Source[] = [];
  for (const g of games) {
    buildLine(g.pgn).forEach((m, i) => {
      if (i >= 11 && i % 3 === 0) master.push({ fen: m.before, played: m.uci, from: `From ${g.white} against ${g.black}, ${g.year}` });
    });
  }
  shuffled(puzzles); shuffled(master);
  // About one position in six from the model games.
  const out: Source[] = [];
  while (puzzles.length) { out.push(...puzzles.splice(0, 5), ...master.splice(0, 1)); }
  return out;
}

const engine = nodeEngine();
const look = (fen: string, depth: number, multipv = 1) => engine.analyse(fen, { depth, multipv, fresh: true, movetime: 90_000 });
const signOf = (fen: string) => (fen.split(' ')[1] === 'w' ? 1 : -1);
const takenBy = (m: Move) => (m.captured ? VALUE[m.captured] : 0) + (m.promotion ? VALUE[m.promotion] - 1 : 0);
const played = (fen: string, uci: string) => {
  const c = new Chess(fen);
  const m = tryMove(c, uci)!;
  return { c, m };
};

/** The mover's value of the position, and whether it can be judged at all. */
function baseline(fen: string, a: Analysis): number | null {
  const v = a.cp * signOf(fen);
  return a.mate === null && v >= -300 && v <= 500 ? v : null;
}

/** Losses (centipawns, against the best move) that count as punished, unclear, or not punished. */
interface Bar { yes: number; no: number }

function punishments(fen: string, uci: string, base: number, a: Analysis, bar: Bar): { replies: string[]; pv: string[] } | null {
  const sign = signOf(fen);
  const drop = a.lines.map((l) => base - l.cp * sign);
  if (!drop.length || drop[0]! < bar.yes) return null;
  if (drop.some((d) => d < bar.yes && d > bar.no)) return null;
  const replies = a.lines.filter((_, i) => drop[i]! >= bar.yes).map((l) => l.pv[0]!);
  const legal = played(fen, uci).c.moves().length;
  // Too many ways to punish it makes a poor question, and the list might not be complete.
  if (replies.length > 4 || (replies.length === a.lines.length && legal > replies.length)) return null;
  const pv = a.lines[0]!.pv.slice(0, 7);
  return materialLoss(fen, uci, pv) ? { replies, pv } : null;
}

async function unsafeCand(fen: string, uci: string, base: number, depth: number, bar: Bar): Promise<SafeCand | null> {
  const { c, m } = played(fen, uci);
  if (!m || c.isGameOver()) return null;
  const found = punishments(fen, uci, base, await look(c.fen(), depth, 6), bar);
  return found && [uci, found.replies.join(' '), found.pv.join(' ')];
}

async function safeCand(fen: string, uci: string, base: number, depth: number, loss: number): Promise<boolean> {
  const { c, m } = played(fen, uci);
  if (!m || c.isGameOver() || !staticallySafe(fen, uci)) return false;
  const a = await look(c.fen(), depth);
  const sign = signOf(fen);
  if (a.mate !== null && a.mate * sign < 0) return false;
  return base - a.cp * sign <= loss && pvGain(c.fen(), a.lines[0]?.pv ?? [a.best]) - takenBy(m) <= 0;
}

/** Moves that leave something to be taken: the usual way to go wrong. */
function hanging(fen: string): string[] {
  return new Chess(fen).moves({ verbose: true }).filter((m) => {
    if (m.san.includes('#')) return false;
    const c = new Chess(m.after);
    return c.moves({ verbose: true }).some((r) => r.captured && captureGain(c, r) - takenBy(m) >= 2);
  }).map(uciOf);
}

/** How much a move looks like it needs thought: moving into contact, taking or checking. */
function tempting(fen: string, uci: string) {
  const { c, m } = played(fen, uci);
  return (c.isAttacked(m.to, c.turn()) ? 3 : 0) + (m.captured ? 2 : 0) + (m.san.includes('+') ? 1 : 0) + (m.piece !== 'p' && m.piece !== 'k' ? 1 : 0);
}

async function row(s: Source, counts: Record<string, number>): Promise<SafeRow | null> {
  const chess = new Chess(s.fen);
  if (chess.inCheck() || chess.isGameOver()) return null;
  // Cheap look first: is there anything here to ask?
  const risky = hanging(s.fen);
  if (!s.blunder && !risky.length) return null;
  const before = await look(s.fen, 13, 6);
  const base = baseline(s.fen, before);
  if (base === null) return null;
  const sign = signOf(s.fen);
  const bar: Bar = { yes: 180, no: 100 };

  const unsafe: SafeCand[] = [];
  const known = new Set(before.lines.filter((l) => base - l.cp * sign < 100).map((l) => l.pv[0]!));
  const wanted = rng() < 0.45 ? 2 : 1;
  // A real mistake first, then other natural moves that leave something loose.
  const others = shuffled(risky.filter((u) => u !== s.blunder && !known.has(u)));
  let tries = 0;
  for (const u of [...(s.blunder && !known.has(s.blunder) ? [s.blunder] : []), ...others]) {
    if (unsafe.length >= wanted || tries >= wanted + 2) break;
    tries++;
    const cand = await unsafeCand(s.fen, u, base, 13, bar);
    if (!cand) continue;
    if (!unsafe.length) {
      const code = reasonFor(s.fen, u, cand[2]!.split(' ')).code;
      if ((counts[code] ?? 0) >= (CAPS[code] ?? Infinity)) continue;
    }
    unsafe.push(cand);
  }
  if (!unsafe.length) return null;

  const risk = tempting(s.fen, unsafe[0]![0]);
  const options = before.lines.filter((l) => base - l.cp * sign <= 30).map((l) => l.pv[0]!);
  if (s.played && !options.includes(s.played)) options.push(s.played);
  // Prefer a safe move that looks about as daring as the unsafe one.
  const ranked = shuffled(options).sort((a, b) => Math.abs(tempting(s.fen, a) - risk) - Math.abs(tempting(s.fen, b) - risk));
  for (const u of ranked.slice(0, 3)) {
    if (await safeCand(s.fen, u, base, 13, 30)) return [s.fen, [[u], ...unsafe], s.from];
  }
  return null;
}

/** The same question again at a greater depth. Returns the candidates that still stand. */
async function recheck([fen, cands]: SafeRow, depth: number, bar: Bar, safeLoss: number): Promise<{ kept: SafeCand[]; failed: string[] }> {
  const before = await look(fen, depth, 1);
  const base = before.cp * signOf(fen);
  const kept: SafeCand[] = [];
  const failed: string[] = [];
  for (const cand of cands) {
    const [uci, replies] = cand;
    if (before.mate !== null) { failed.push(`${uci}: the position now shows a mate`); continue; }
    if (!replies) {
      if (await safeCand(fen, uci, base, depth, safeLoss)) kept.push(cand);
      else failed.push(`${uci}: called safe, but it is not clearly so`);
      continue;
    }
    const found = await unsafeCand(fen, uci, base, depth, bar);
    const listed = replies.split(' ');
    // Every clear punishment found now must be on the list, and the line shown must still punish.
    if (!found) failed.push(`${uci}: called unsafe, but it is not clearly so`);
    else if (found[1]!.split(' ').some((r) => !listed.includes(r))) failed.push(`${uci}: also punished by ${found[1]} (listed ${replies})`);
    else {
      // And every reply we accept must still punish.
      const { c } = played(fen, uci);
      const still = found[1]!.split(' ');
      const wrong: string[] = [];
      for (const r of listed.filter((x) => !still.includes(x))) {
        const next = played(c.fen(), r).c;
        const worth = next.isCheckmate() ? Infinity : base - (await look(next.fen(), depth - 1)).cp * signOf(fen);
        if (worth < bar.yes) wrong.push(r);
      }
      if (wrong.length === listed.length) failed.push(`${uci}: none of the listed replies punishes`);
      else kept.push(wrong.length ? [uci, listed.filter((r) => !wrong.includes(r)).join(' '), found[2]!] : cand);
      if (wrong.length && wrong.length < listed.length && process.env.STEP === 'check') failed.push(`${uci}: accepts ${wrong.join(' ')}, which no longer punishes`);
    }
  }
  return { kept, failed };
}

const reasonCounts = (rows: SafeRow[]) => {
  const out: Record<string, number> = {};
  for (const [fen, cands] of rows) {
    const c = cands.find((x) => x[1]);
    if (!c) continue;
    const code = reasonFor(fen, c[0], c[2]!.split(' ')).code;
    out[code] = (out[code] ?? 0) + 1;
  }
  return out;
};

async function buildStep(end: number) {
  const state = read(`${DIR}/build.json`, { next: 0, rows: [] as SafeRow[] });
  const all = sources();
  const counts = reasonCounts(state.rows);
  while (state.next < all.length && state.rows.length < ROWS && Date.now() < end) {
    const r = await row(all[state.next]!, counts);
    state.next++;
    if (r) {
      state.rows.push(r);
      const c = r[1].find((x) => x[1])!;
      const code = reasonFor(r[0], c[0], c[2]!.split(' ')).code;
      counts[code] = (counts[code] ?? 0) + 1;
    }
    save('build', state);
  }
  console.log(`safe: ${state.rows.length}/${ROWS} rows, ${state.next}/${all.length} looked at ${JSON.stringify(counts)}${state.rows.length >= ROWS || state.next >= all.length ? ' complete' : ''}`);
}

async function verifyStep(end: number) {
  const built = read(`${DIR}/build.json`, { next: 0, rows: [] as SafeRow[] }).rows;
  const state = read(`${DIR}/verify.json`, { next: 0, rows: [] as SafeRow[], dropped: 0 });
  while (state.next < built.length && Date.now() < end) {
    const r = built[state.next]!;
    const { kept, failed } = await recheck(r, 16, { yes: 180, no: 110 }, 35);
    state.next++;
    state.dropped += failed.length;
    // A row needs its safe move and at least one unsafe one.
    if (kept.some((c) => !c[1]) && kept.some((c) => c[1])) state.rows.push([r[0], kept, r[2]]);
    save('verify', state);
  }
  if (state.next >= built.length) writeFileSync(OUT, JSON.stringify(state.rows));
  console.log(`verify: ${state.next}/${built.length}, ${state.rows.length} rows kept, ${state.dropped} moves dropped ${JSON.stringify(reasonCounts(state.rows))}${state.next >= built.length ? ' complete' : ''}`);
}

/** A last pass over the finished file, one level deeper again: endgames in particular change late. */
async function deepStep(end: number) {
  const state = read(`${DIR}/deep.json`, { next: 0, rows: [] as SafeRow[], dropped: [] as string[], from: read(OUT, [] as SafeRow[]) });
  while (state.next < state.from.length && Date.now() < end) {
    const r = state.from[state.next]!;
    // Few pieces search quickly, and are where a shallow verdict is most often wrong.
    const few = r[0].split(' ')[0]!.replace(/[^a-z]/gi, '').length <= 14;
    const { kept, failed } = await recheck(r, Number(process.env.DEPTH ?? (few ? 20 : 17)), { yes: 170, no: 125 }, 40);
    state.next++;
    state.dropped.push(...failed.map((f) => `${r[0]} | ${f}`));
    if (kept.some((c) => !c[1]) && kept.some((c) => c[1])) state.rows.push([r[0], kept, r[2]]);
    save('deep', state);
  }
  if (state.next >= state.from.length) writeFileSync(OUT, JSON.stringify(state.rows));
  console.log(`deep: ${state.next}/${state.from.length}, ${state.rows.length} rows kept, ${state.dropped.length} moves dropped${state.next >= state.from.length ? ' complete' : ''}`);
}

async function clockDeepStep(end: number) {
  const state = read(`${DIR}/clockdeep.json`, { next: 0, rows: [] as ClockRow[], from: read(CLOCK, [] as ClockRow[]) });
  while (state.next < state.from.length && Date.now() < end) {
    const r = state.from[state.next]!;
    if (r[1] ? await sharp(r[0], r[2], 18, 190) : await calm(r[0], r[2], 18, 60)) state.rows.push(r);
    state.next++;
    save('clockdeep', state);
  }
  if (state.next >= state.from.length) writeFileSync(CLOCK, JSON.stringify(state.rows));
  console.log(`clock deep: ${state.next}/${state.from.length}, ${state.rows.length} kept`);
}

/** Whether no single move stands out, and the engine's choice is one of the accepted ones. */
async function calm(fen: string, moves: string, depth: number, lead: number) {
  const a = await look(fen, depth, 3);
  return (a.lines[0]!.cp - a.lines[1]!.cp) * signOf(fen) < lead && moves.split(' ').includes(a.best);
}

/** The test the app must pass: a random 100 moves, deeper than they were built. */
async function checkStep(end: number) {
  const rows = read(OUT, [] as SafeRow[]);
  const state = read(`${DIR}/check.json`, { done: 0, wrong: [] as string[] });
  const picks = shuffled(rows.flatMap(([fen, cands, from]) => cands.map((c): SafeRow => [fen, [c], from]))).slice(0, 100);
  while (state.done < picks.length && Date.now() < end) {
    const p = picks[state.done]!;
    // The thresholds the question is defined by: keeps the value, or loses a pawn and a half.
    const { failed } = await recheck(p, 20, { yes: 150, no: 150 }, 50);
    state.wrong.push(...failed.map((f) => `${p[0]} | ${f}`));
    state.done++;
    save('check', state);
  }
  console.log(`check at depth 20: ${state.wrong.length} wrong of ${state.done}${state.done >= picks.length ? ' complete' : ''}\n${state.wrong.join('\n')}`);
}

// ---------- Use your clock ----------

/** One clearly best move, or several as good as each other; anything between is left out. */
async function clockRow(s: Source, have: { quiet: number; critical: number }, depth: number): Promise<ClockRow | null> {
  const c = new Chess(s.fen);
  if (s.blunder && rng() < 0.6) tryMove(c, s.blunder); // the position a puzzle asks about
  const fen = c.fen();
  if (c.inCheck() || c.isGameOver() || c.moves().length < 8) return null;
  const sign = signOf(fen);
  const two = await look(fen, depth, 2);
  if (two.lines.length < 2 || two.lines[0]!.mate !== null) return null;
  const [best, second] = two.lines.map((l) => l.cp * sign) as [number, number];
  const move = played(fen, two.best);
  if (!move.m) return null;
  if (best - second >= 220) {
    if (have.critical >= CLOCKS || best < -100 || best > 700) return null;
    // Taking something that is simply loose needs no thought.
    if (move.m.captured && !new Chess(fen).isAttacked(move.m.to, c.turn() === 'w' ? 'b' : 'w')) return null;
    if (move.m.captured && VALUE[move.m.captured] - VALUE[move.m.piece] >= 2) return null;
    return [fen, 1, two.best, s.from];
  }
  if (have.quiet >= CLOCKS || best - second > 25 || Math.abs(best) > 120 || move.m.captured || move.m.san.includes('+')) return null;
  const many = await look(fen, depth - 2, 24);
  const top = many.lines[0]!.cp * sign;
  const accept = many.lines.filter((l) => top - l.cp * sign <= 50).map((l) => l.pv[0]!);
  if (accept.length < 4 || (accept.length === many.lines.length && c.moves().length > 24)) return null;
  return [fen, 0, accept.join(' '), s.from];
}

async function clockStep(end: number) {
  const state = read(`${DIR}/clock.json`, { next: 0, rows: [] as ClockRow[] });
  const all = sources();
  const have = () => ({ quiet: state.rows.filter((r) => !r[1]).length, critical: state.rows.filter((r) => r[1]).length });
  let n = have();
  while (state.next < all.length && (n.quiet < CLOCKS || n.critical < CLOCKS) && Date.now() < end) {
    const found = await clockRow(all[state.next]!, n, 13);
    state.next++;
    // A second, deeper look must agree.
    if (found && (!found[1] || await sharp(found[0], found[2], 17, 180))) state.rows.push(found);
    n = have();
    save('clock', state);
  }
  writeFileSync(CLOCK, JSON.stringify(state.rows));
  console.log(`clock: ${JSON.stringify(n)}, ${state.next}/${all.length}${n.quiet >= CLOCKS && n.critical >= CLOCKS ? ' complete' : ''}`);
}

/** Whether `move` is still the only good one. */
async function sharp(fen: string, move: string, depth: number, gap: number) {
  const a = await look(fen, depth, 2);
  const sign = signOf(fen);
  return a.best === move && (a.lines[0]!.cp - a.lines[1]!.cp) * sign >= gap;
}

async function clockCheckStep(end: number) {
  const picks = shuffled(read(CLOCK, [] as ClockRow[])).slice(0, 40);
  const state = read(`${DIR}/clockcheck.json`, { done: 0, wrong: [] as string[] });
  while (state.done < picks.length && Date.now() < end) {
    const [fen, critical, moves] = picks[state.done]!;
    if (critical) {
      if (!(await sharp(fen, moves, 21, 150))) state.wrong.push(`${fen} | ${moves} is not the only good move`);
    } else if (!(await calm(fen, moves, 20, 100))) state.wrong.push(`${fen} | quiet, but one move now stands out or the best is not listed`);
    state.done++;
    save('clockcheck', state);
  }
  console.log(`clock check: ${state.wrong.length} wrong of ${state.done}${state.done >= picks.length ? ' complete' : ''}\n${state.wrong.join('\n')}`);
}

const STEPS = { safe: buildStep, verify: verifyStep, check: checkStep, deep: deepStep, clock: clockStep, clockdeep: clockDeepStep, clockcheck: clockCheckStep };

test(`build ${process.env.STEP}`, async () => {
  mkdirSync(DIR, { recursive: true });
  const step = STEPS[process.env.STEP as keyof typeof STEPS];
  if (!step) throw new Error(`STEP must be one of ${Object.keys(STEPS).join(', ')}`);
  await step(Date.now() + SECS * 1000);
}, (SECS + 240) * 1000);
