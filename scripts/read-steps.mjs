// Prints every explanation in a track beside what is really on the board, for a person to read.
// node scripts/read-steps.mjs <track file> [shard/of] [flags]   With "flags": only sentences naming a piece that is not there.
import { Chess } from 'chess.js';
const [track, sh = '0/1', only] = process.argv.slice(2);
const [shard, of] = sh.split('/').map(Number);
const t = (await import(`../content/tracks/${track}.mjs`)).default;
const units = t.sections.flatMap((s) => s.units);
const NAME = { king: 'k', queen: 'q', rook: 'r', bishop: 'b', knight: 'n', pawn: 'p' };
const mv = (c, m) => { try { return /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(m) ? c.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] }) : c.move(m); } catch { return null; } };
const men = (c) => ['w', 'b'].map((s) => (s === 'w' ? 'White ' : 'Black ') + c.board().flat().filter((x) => x?.color === s)
  .sort((a, b) => 'kqrbnp'.indexOf(a.type) - 'kqrbnp'.indexOf(b.type)).map((x) => (x.type === 'p' ? '' : x.type.toUpperCase()) + x.square).join(' ')).join(' | ');
const tag = (c, q) => { const x = c.get(q); return x.type === 'p' ? q : x.type.toUpperCase() + q; };
const about = (c, q) => { const o = c.get(q); const by = (s) => c.attackers(q, s).map((a) => tag(c, a)).join(','); return `${q}=${o ? (o.color === 'w' ? 'white ' : 'black ') + o.type.toUpperCase() : 'empty'} w[${by('w')}] b[${by('b')}]`; };
/** Pieces the words put on a square where none of these positions has one. */
const wrong = (s, cs) => {
  const out = [];
  const see = (kind, q, colour) => { if (!cs.some((c) => { const o = c.get(q); return o?.type === kind && (!colour || o.color === colour); })) out.push(`${colour ?? ''}${kind}@${q}?`); };
  for (const m of s.matchAll(/(?:\b(white|black)(?:'s)? )?\b(king|queen|rook|bishop|knight|pawn)s? (?:is |stands |sits |waits )?on ([a-h][1-8])\b/gi)) see(NAME[m[2].toLowerCase()], m[3], m[1]?.[0].toLowerCase());
  for (const m of s.matchAll(/\b([a-h][1-8]) (king|queen|rook|bishop|knight|pawn)\b/gi)) see(NAME[m[2].toLowerCase()], m[1]);
  return out;
};
let steps = 0, flags = 0;
const say = (label, s, now, all = [now]) => {
  if (!s) return;
  const w = wrong(s, all); flags += w.length;
  if (only && !w.length) return;
  const squares = [...new Set(s.match(/\b[a-h][1-8]\b/g) ?? [])];
  console.log(`   ${label}: ${s}${w.length ? `   <<< ${w.join(' ')}` : ''}${squares.length ? `\n      ${squares.map((q) => about(now, q)).join('; ')}` : ''}`);
};
units.forEach((u, i) => {
  if (i % of !== shard) return;
  console.log(`\n## ${u.id} | ${u.title} | You will learn to ${u.can}`);
  u.bites.forEach((b, n) => {
    steps++;
    const c = new Chess(b.fen); const start = new Chess(b.fen);
    if (!only) console.log(` ${n + 1} ${b.k} (${c.turn() === 'w' ? 'White' : 'Black'} to move) ${men(c)}${b.arrows ? ` arrows ${b.arrows}` : ''}${b.squares ? ` ANSWER ${b.squares}` : ''}${b.goal ? ` goal ${b.goal}` : ''}`);
    say('ask', b.ask, start); say('text', b.text, start);
    if (b.k === 'line') {
      const all = [new Chess(b.fen)];
      for (const m of b.moves) {
        const r = mv(c, m.u ?? m.r); all.push(new Chess(c.fen()));
        if (!r) console.log(`   ILLEGAL ${m.u ?? m.r}`);
        if (!only) console.log(`   ${m.u ? 'YOU' : 'reply'} ${r?.san}`);
        say('why', m.why, new Chess(c.fen()), all.slice(-2));
      }
      if (!only) console.log(`   ends ${men(c)}`);
    } else {
      const picks = b.k === 'choice' ? [b.options[b.answer]] : b.best ?? [];
      if (b.k === 'choice' && !only) console.log(`   options ${b.options.map((o, k) => (k === b.answer ? `*${o}*` : o)).join(' / ')}`);
      const after = picks.map((p) => { const d = new Chess(b.fen); return mv(d, p) ? d : null; }).filter(Boolean);
      if (b.best && !only) console.log(`   best ${b.best.join(' ')}`);
      say('hint', b.hint, start); say('why', b.why, after[0] ?? start, [start, ...after]);
    }
  });
});
console.log(`\n${track}: ${steps} steps read, ${flags} pieces named where there are none`);
