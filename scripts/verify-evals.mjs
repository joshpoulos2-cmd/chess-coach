// Searches every kept position more deeply and drops any that changes band.
// Run repeatedly from the repo root until it says "complete": node scripts/verify-evals.mjs
import { spawn } from 'child_process';
import { tmpdir } from 'os';
import { readFileSync, writeFileSync } from 'fs';
const FILE = 'public/data/evals.json';
const STATE = process.env.STATE ?? `${tmpdir()}/chess-coach-evals-verified.json`;
const rows = JSON.parse(readFileSync(FILE, 'utf8'));
let checked;
try { checked = JSON.parse(readFileSync(STATE, 'utf8')); } catch { checked = {}; }
const sf = spawn('node', ['node_modules/stockfish/bin/stockfish-19-lite-single.js']);
let done, buf = '', v;
sf.stdout.on('data', (d) => {
  buf += d;
  const lines = buf.split('\n');
  buf = lines.pop();
  for (const l of lines) {
    const m = l.match(/score (cp|mate) (-?\d+)/);
    if (m && !/bound/.test(l)) v = m[1] === 'mate' ? Math.sign(m[2]) * 9999 : +m[2];
    if (l.startsWith('bestmove')) done();
  }
});
const band = (cp) => Math.sign(cp) * (Math.abs(cp) <= 60 ? 0 : Math.abs(cp) <= 195 ? 1 : Math.abs(cp) <= 440 ? 2 : 3) || 0;
const end = Date.now() + 1000 * Number(process.env.SECS ?? 55);
for (const [fen, cp] of rows) {
  if (Date.now() > end) break;
  if (fen in checked) continue;
  await new Promise((r) => { done = r; sf.stdin.write(`ucinewgame\nposition fen ${fen}\ngo depth 18\n`); });
  checked[fen] = band(v * (fen.split(' ')[1] === 'w' ? 1 : -1)) === band(cp);
}
writeFileSync(STATE, JSON.stringify(checked));
const left = rows.filter((r) => !(r[0] in checked)).length;
const kept = left ? rows : rows.filter((r) => checked[r[0]]);
if (!left) writeFileSync(FILE, JSON.stringify(kept));
console.log(`${rows.length - left}/${rows.length} checked, ${Object.values(checked).filter((x) => !x).length} changed band${left ? '' : `, ${kept.length} kept, complete`}`);
sf.kill();
process.exit(0);
