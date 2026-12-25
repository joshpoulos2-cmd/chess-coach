// data-src/*.tsv (eco, name, pgn) -> public/data/eco.json keyed by position.
import { Chess } from 'chess.js';
import fs from 'node:fs';

const root = new URL('..', import.meta.url);
const map = {};
for (const f of ['a', 'b', 'c', 'd', 'e']) {
  const rows = fs.readFileSync(new URL(`data-src/${f}.tsv`, root), 'utf8').trim().split('\n').slice(1);
  for (const row of rows) {
    const [eco, name, pgn] = row.split('\t');
    const chess = new Chess();
    for (const san of pgn.split(/\s+/)) if (!/^\d+\.$/.test(san)) chess.move(san);
    map[chess.fen().split(' ').slice(0, 4).join(' ')] = [eco, name];
  }
}
fs.mkdirSync(new URL('public/data/', root), { recursive: true });
fs.writeFileSync(new URL('public/data/eco.json', root), JSON.stringify(map));
console.log(`eco.json: ${Object.keys(map).length} positions`);
