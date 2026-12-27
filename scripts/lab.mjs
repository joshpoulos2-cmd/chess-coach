// A workbench for writing lessons. Run from the repo root.
//   node scripts/lab.mjs eval "<fen>" [lines=3] [depth=18]        best moves with scores for the side to move
//   node scripts/lab.mjs line "<fen>" e2e4 e7e5 ...               plays moves (uci or san), prints each fen and score
//   node scripts/lab.mjs puz <theme> <min> <max> [n=8] [skip=0]   real positions from the puzzle set: fen, solver's line
//   node scripts/lab.mjs games [word]                             the model games, with their moves
//   node scripts/lab.mjs tb "<fen>"                               exact result with 7 men or fewer (asks tablebase.lichess.ovh)
import { Chess } from 'chess.js';
import { spawn } from 'child_process';
import { readFileSync, readdirSync } from 'fs';
const [cmd, a, ...rest] = process.argv.slice(2);
const mv = (c, m) => c.move(/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(m) ? { from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] } : m);
const show = (c) => c.ascii();
function engine() {
  const p = spawn('node', ['node_modules/stockfish/bin/stockfish-19-lite-single.js']);
  let buf = '', L = {}, done;
  p.stdout.on('data', (d) => { buf += d; const x = buf.split('\n'); buf = x.pop(); for (const l of x) {
    const m = l.match(/depth (\d+) .*multipv (\d+) score (cp|mate) (-?\d+).* pv (.+)/);
    if (m && !/bound/.test(l)) L[m[2]] = { score: m[3] === 'cp' ? (m[4] / 100).toFixed(2) : `#${m[4]}`, pv: m[5].trim().split(' ') };
    if (l.startsWith('bestmove')) done?.(L);
  } });
  return { go: (fen, n, depth) => new Promise((r) => { L = {}; done = r; p.stdin.write(`setoption name MultiPV value ${n}\nposition fen ${fen}\ngo depth ${depth}\n`); }), end: () => p.kill() };
}
const sans = (fen, pv) => { const c = new Chess(fen); return pv.slice(0, 10).map((m) => mv(c, m).san).join(' '); };
if (cmd === 'eval') {
  const e = engine(); const c = new Chess(a); console.log(show(c), c.turn() === 'w' ? 'White to move' : 'Black to move');
  const L = await e.go(a, Number(rest[0] ?? 3), Number(rest[1] ?? 18));
  for (const l of Object.values(L)) console.log(`${l.score.padStart(7)}  ${l.pv[0]}  ${sans(a, l.pv)}`);
  e.end();
} else if (cmd === 'line') {
  const e = engine(); const c = new Chess(a);
  for (const m of ['', ...rest]) {
    let san = 'start'; if (m) try { san = mv(c, m).san; } catch { console.log(`ILLEGAL ${m} in ${c.fen()}`); break; }
    const over = c.isGameOver(); const L = over ? null : await e.go(c.fen(), 2, 16);
    console.log(`${san.padEnd(8)} ${over ? (c.isCheckmate() ? 'mate' : 'draw') : `${c.turn()} to move ${L[1].score} (${sans(c.fen(), L[1].pv.slice(0, 1))}${L[2] ? `; next ${sans(c.fen(), L[2].pv.slice(0, 1))} ${L[2].score}` : ''})`}  ${c.fen()}`);
  }
  console.log(show(c)); e.end();
} else if (cmd === 'puz') {
  const dir = 'public/data/puzzles/'; const themes = JSON.parse(readFileSync(`${dir}index.json`)).themes; const t = themes.indexOf(a);
  if (t < 0) { console.log(themes.join(' ')); process.exit(1); }
  const [min, max, n = 8, skip = 0] = rest.map(Number); const out = [];
  for (const f of readdirSync(dir).filter((x) => /^\d+\.json$/.test(x) && +x.slice(0, -5) >= min - 99 && +x.slice(0, -5) <= max))
    for (const [id, fen, moves, r, th] of JSON.parse(readFileSync(dir + f))) if (r >= min && r <= max && th.includes(t)) out.push({ id, fen, moves, r, th });
  out.sort((x, y) => (x.id < y.id ? -1 : 1));
  console.log(`${out.length} found`);
  for (const p of out.slice(skip, skip + n)) { const c = new Chess(p.fen); const ms = p.moves.split(' '); const first = mv(c, ms[0]).san;
    console.log(`${p.r} ${p.th.map((i) => themes[i]).join(',')}\n  fen ${c.fen()}  (after ${first})\n  uci ${ms.slice(1).join(' ')}\n  san ${sans(c.fen(), ms.slice(1))}`); }
} else if (cmd === 'games') {
  const list = Object.values(await import('../content/all/games.mjs')).find(Array.isArray);
  for (const g of list.filter((g) => !a || JSON.stringify(g).toLowerCase().includes(a.toLowerCase()))) console.log(`${g.id} | ${g.title}\n  ${g.pgn.replace(/\{[^}]*\}/g, '').replace(/\s+/g, ' ')}`);
} else if (cmd === 'tb') {
  const r = await fetch(`https://tablebase.lichess.ovh/standard?fen=${encodeURIComponent(a)}`); const j = r.ok ? await r.json() : null;
  console.log(j ? `${j.category} for the side to move\n${j.moves.slice(0, 6).map((m) => `  ${m.san} leaves them ${m.category}`).join('\n')}` : `no answer (${r.status})`);
} else console.log(readFileSync(new URL(import.meta.url)).toString().split('\n').slice(0, 6).join('\n'));
