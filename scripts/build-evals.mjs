// Builds public/data/evals.json: clear positions with engine values for the trainers.
// Run repeatedly from the repo root until it says "complete": node scripts/build-evals.mjs
// A position is kept only if it is quiet (no check, nothing loose to take), a shallow and a
// deeper search put it in the same band, and the best move is not a capture or a check.
import { Chess } from 'chess.js';
import { spawn } from 'child_process';
import { tmpdir } from 'os';
import { existsSync, readFileSync, writeFileSync } from 'fs';
import games from '../content/games.mjs';
import moreGames from '../content/more/games.mjs';
import endgames from '../content/endgames.mjs';
import moreEndgames from '../content/more/endgames.mjs';

const OUT = 'public/data/evals.json';
const STATE = process.env.STATE ?? `${tmpdir()}/chess-coach-evals-state.json`;
const SECS = Number(process.env.SECS ?? 55);
/** How many to keep per band: -3 winning for Black ... 0 equal ... +3 winning for White. */
const QUOTA = { '-3': 52, '-2': 46, '-1': 45, 0: 62, 1: 45, 2: 46, 3: 52 };
const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };

/** Centipawn ranges with gaps between them, so no kept position sits on a boundary. */
const band = (cp) => {
  const a = Math.abs(cp), s = Math.sign(cp);
  if (a <= 45) return 0;
  if (a >= 90 && a <= 170) return s;
  if (a >= 220 && a <= 380) return 2 * s;
  if (a >= 500 && a <= 2000) return 3 * s;
  return null;
};

let seed = Number(process.env.SEED ?? 7);
const rng = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);

function candidates() {
  const out = [];
  for (const g of [...games, ...moreGames]) {
    const c = new Chess();
    const tokens = g.pgn.replace(/\{[^}]*\}/g, ' ').split(/\s+/).filter((t) => t && !/^(\d+\.+|1-0|0-1|1\/2-1\/2|\*)$/.test(t));
    tokens.forEach((t, i) => { try { c.move(t); } catch { return; } if (i >= 7 && i % 2 === Number(process.env.PARITY ?? 1)) out.push(c.fen()); });
  }
  for (const e of [...endgames, ...moreEndgames]) out.push(e.fen);
  for (let band = 800; band <= 2200; band += 100) {
    const rows = JSON.parse(readFileSync(`public/data/puzzles/${band}.json`, 'utf8'));
    for (let i = 0; i < 500; i++) {
      const [, fen, moves] = rows[Math.floor(rng() * rows.length)];
      if (i % 3 === 0) out.push(fen);
      else {
        const c = new Chess(fen);
        for (const u of moves.split(' ')) c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
        out.push(c.fen());
      }
    }
  }
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

/** Best the side to move gets from captures on one square. */
function exchange(c, sq) {
  const caps = c.moves({ verbose: true }).filter((m) => m.to === sq && m.captured).sort((a, b) => VALUE[a.piece] - VALUE[b.piece]);
  if (!caps.length) return 0;
  const m = caps[0];
  return Math.max(0, VALUE[m.captured] - exchange(new Chess(m.after), m.to));
}
function loose(fen) {
  const c = new Chess(fen);
  return c.moves({ verbose: true }).some((m) => m.captured && exchange(c, m.to) > 0);
}
function quiet(fen) {
  const c = new Chess(fen);
  if (c.isGameOver() || c.inCheck() || loose(fen)) return false;
  const f = fen.split(' ');
  f[1] = f[1] === 'w' ? 'b' : 'w';
  f[3] = '-';
  try { return !loose(f.join(' ')); } catch { return false; }
}

const sf = spawn('node', ['node_modules/stockfish/bin/stockfish-19-lite-single.js']);
let done, buf = '', last = null;
sf.stdout.on('data', (d) => {
  buf += d;
  const lines = buf.split('\n');
  buf = lines.pop();
  for (const l of lines) {
    const m = l.match(/score (cp|mate) (-?\d+).* pv (\S+)/);
    if (m && !/bound/.test(l)) last = { mate: m[1] === 'mate', v: Number(m[2]), best: m[3] };
    if (l.startsWith('bestmove')) done();
  }
});
const search = (fen, depth) => new Promise((resolve) => {
  last = null;
  done = () => resolve(last);
  sf.stdin.write(`ucinewgame\nposition fen ${fen}\ngo depth ${depth}\n`);
});

const state = existsSync(STATE) ? JSON.parse(readFileSync(STATE, 'utf8')) : { next: 0, rows: [] };
const all = candidates();
const counts = {};
const seen = new Set(state.rows.map((r) => r[0].split(' ')[0]));
for (const r of state.rows) counts[band(r[1])] = (counts[band(r[1])] ?? 0) + 1;
const full = () => Object.entries(QUOTA).every(([k, n]) => (counts[k] ?? 0) >= n);
const end = Date.now() + SECS * 1000;

while (state.next < all.length && Date.now() < end && !full()) {
  const fen = all[state.next++];
  if (seen.has(fen.split(' ')[0]) || !quiet(fen)) continue;
  const sign = fen.split(' ')[1] === 'w' ? 1 : -1;
  const shallow = await search(fen, 6);
  if (!shallow || shallow.mate) continue;
  const b = band(shallow.v * sign);
  if (b !== null && (counts[b] ?? 0) >= QUOTA[b]) continue;
  const deep = await search(fen, 14);
  if (!deep || deep.mate) continue;
  const cp = deep.v * sign;
  const k = band(cp);
  if (k === null || (counts[k] ?? 0) >= QUOTA[k]) continue;
  // The shallow search must already see it: nothing that hangs on a long combination.
  if (band(shallow.v * sign) !== k) continue;
  const c = new Chess(fen);
  const m = c.move({ from: deep.best.slice(0, 2), to: deep.best.slice(2, 4), promotion: deep.best[4] });
  if (m.captured || c.inCheck()) continue;
  seen.add(fen.split(' ')[0]);
  counts[k] = (counts[k] ?? 0) + 1;
  state.rows.push([fen, cp, deep.best]);
}
writeFileSync(STATE, JSON.stringify(state));
writeFileSync(OUT, JSON.stringify(state.rows));
console.log(`${state.rows.length} kept, ${state.next}/${all.length} looked at, ${JSON.stringify(counts)}${full() || state.next >= all.length ? ' complete' : ''}`);
sf.kill();
process.exit(0);
