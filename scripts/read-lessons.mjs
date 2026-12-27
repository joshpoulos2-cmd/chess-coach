// Prints every lesson step beside what is really on the board, for a person to read.
// node scripts/read-lessons.mjs [from] [to]   Lesson numbers in the app's order.
import { Chess } from 'chess.js';
import all from '../content/all/lessons.mjs';
const [from = '0', to = String(all.length)] = process.argv.slice(2);
const tag = (c, q) => { const x = c.get(q); return x.type === 'p' ? q : x.type.toUpperCase() + q; };
const men = (c) => ['w', 'b'].map((s) => (s === 'w' ? 'White ' : 'Black ') + c.board().flat().filter((x) => x?.color === s)
  .sort((a, b) => 'kqrbnp'.indexOf(a.type) - 'kqrbnp'.indexOf(b.type)).map((x) => tag(c, x.square)).join(' ')).join(' | ');
const about = (c, q) => { const o = c.get(q); const by = (s) => c.attackers(q, s).map((a) => tag(c, a)).join(','); return `${q}=${o ? (o.color === 'w' ? 'w' : 'b') + o.type.toUpperCase() : '-'} w[${by('w')}] b[${by('b')}]`; };
const san = (fen, m) => { try { const c = new Chess(fen); return [c.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] }).san, c]; } catch { return [`ILLEGAL ${m}`, null]; } };
all.slice(+from, +to).forEach((l, i) => {
  console.log(`\n## ${+from + i} ${l.id} | L${l.level} ${l.course} | ${l.title}${l.extra ? '' : ' (core)'}`);
  l.steps.forEach((s, n) => {
    if (s.k === 'drill') return console.log(` ${n} drill ${s.themes} x${s.n}`);
    const c = new Chess(s.fen);
    console.log(` ${n} ${s.k} (${c.turn()}) ${s.fen.split(' ')[0] === 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR' ? 'START' : men(c)}${s.goal ? ` goal ${s.goal}` : ''}${c.isCheck() ? ' CHECK' : ''}`);
    const after = [];
    if (s.arrows) console.log(`   arrows ${s.arrows.map((a) => { const [x, d] = san(s.fen, a); if (d) after.push(d); return `${a}:${x}`; }).join(' ')}`);
    if (s.best) console.log(`   best ${s.best.map((a) => { const [x, d] = san(s.fen, a); if (d) after.push(d); return x; }).join(' ')}`);
    for (const k of ['text', 'hint', 'why']) if (s[k]) {
      const squares = [...new Set(s[k].match(/\b[a-h][1-8]\b/g) ?? [])];
      const b = k === 'why' && after[0] ? after[0] : c;
      console.log(`   ${k}: ${s[k]}${squares.length ? `\n      ${squares.map((q) => about(b, q)).join('; ')}` : ''}`);
    }
  });
});
console.log(`\n${all.length} lessons`);
