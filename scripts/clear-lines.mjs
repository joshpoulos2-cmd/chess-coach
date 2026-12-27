// Which lesson lines start with a move that is clearly the best one. The step tests ask only those.
//   node scripts/clear-lines.mjs <shard> <of> [unit,unit]   prints "unit|step" for every line whose first move is NOT clearly best
// The answers are kept in content/unclear.mjs. Run it again after changing a line's position or first move.
import { spawn } from 'child_process';
import { readdirSync } from 'fs';
const [shard, of] = process.argv.slice(2, 4).map(Number);
const only = process.argv[4]?.split(',');
const p = spawn('node', ['node_modules/stockfish/bin/stockfish-19-lite-single.js']);
let buf = '', top = {}, done;
p.stdout.on('data', (d) => {
  buf += d; const lines = buf.split('\n'); buf = lines.pop();
  for (const l of lines) {
    const m = l.match(/ multipv (\d+) score (cp|mate) (-?\d+).* pv (\S+)/);
    if (m && !/bound/.test(l)) top[m[1]] = { v: m[2] === 'cp' ? +m[3] : Math.sign(+m[3]) * (10000 - Math.abs(+m[3])), u: m[4] };
    if (l.startsWith('bestmove')) done(top);
  }
});
p.stdin.write('uci\nsetoption name MultiPV value 2\n');
const look = (fen) => new Promise((r) => { top = {}; done = r; p.stdin.write(`position fen ${fen}\ngo depth 16 movetime 6000\n`); });
let n = 0;
for (const f of readdirSync('content/tracks').filter((x) => x.endsWith('.mjs')).sort()) {
  const track = (await import(`../content/tracks/${f}`)).default;
  for (const unit of track.sections.flatMap((s) => s.units)) for (const [i, b] of unit.bites.entries()) {
    if (b.k !== 'line' || (only && !only.includes(unit.id)) || n++ % of !== shard) continue;
    const t = await look(b.fen), a = t[1], z = t[2];
    // One legal move is no question either. Two moves that both win easily are both fine to play.
    const clear = z && a.u === b.moves[0].u && a.v - z.v >= 80 && (z.v < 500 || a.v > 9000 && z.v < 9000);
    if (!clear) console.log(`${unit.id}|${i}`);
  }
}
p.kill();
