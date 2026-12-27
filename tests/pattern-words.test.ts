import patterns from '#patterns';
import { Chess, type Square } from 'chess.js';
import { expect, it } from 'vitest';

// What `how` says about each mated position. "a>b c": the piece on a covers or guards b and c. "a=": the mated side's own man on a.
const CLAIMS: Record<string, string> = {
  'back-rank': 'd8>g8 f8 h8; f7= g7= h7=', 'queen-and-king': 'f8>h8 g8 g7; g6>h7 g7', 'rook-and-king': 'h8>d8 c8 e8; d6>c7 d7 e7',
  ladder: 'b7>c7 d7 e7; a8>d8 c8 e8', scholars: 'c4>f7; f7>e8 e7; d8= f8= d7=', fools: 'h4>e1 f2; d1= f1= d2= e2=; h4>g3',
  'queen-and-bishop': 'd3>h7; h7>g8 h8; f8= f7= g7=', 'queen-and-knight': 'g5>h7; h7>g8 h8; f8= f7= g7=',
  smothered: 'f7>h8; g8= g7= h7=', arabian: 'h7>h8 g7; f6>h7 g8', opera: 'd8>e8 d7; g5>d8 e7; f7= f8=',
  epaulette: 'e6>e8 d7 e7 f7; d8= f8=', dovetail: 'c4>d5; d5>e6 d6 d7 e5 f5 f7; e7= f6=', swallowtail: 'd4>e5; e5>e6 d5 d6 e7 f5 f6; d7= f7=',
  lolli: 'f6>g7; g7>g8 f8 h8', greco: 'c4>g8; h5>h8 h7; g7=', corner: 'g1>g7 g8; f7>h8; h7=', anderssen: 'g7>h8; h8>g8; f6>g7 f7',
  anastasia: 'e7>g6 g8; h3>h7 h6 h8; g7=', boden: 'a6>c8 b7; f4>b8 c7; d8= d7=', hook: 'd6>e8; c5>d6; e8>f8 e7 g8; f7= g7=',
  damiano: 'g6>h7; h7>g8 h8; f8= f7= g7=', legal: 'f7>e6 e8; d5>e7 f6; e5>f7 d7; d6= d8= f8=', pillsbury: 'g3>g8 g7; b2>g7 h8; f8= f7= h7=',
  morphy: 'g1>g7 g8; f6>h8; h7=', blackburne: 'g5>h7; h7>g8; b2>g7 h8; f8= f7=', mayet: 'b2>h8 g7; h8>g8 f8 h7',
  suffocation: 'e7>g8; b2>g7 h8; f8= f7= h7=', vukovic: 'd6>e7; e7>e8 d7 f7; e6>d8 f8', reti: 'd8>c7; d1>d8',
  'kill-box': 'd8>e8 d7; f6>d8 e7 f7 f8', 'blind-swine': 'g7>g8 h7; h7>g7',
};
const words = (s: string) => s.trim().split(/\s+/).length;

it('lets only the rook take the smothering queen', () => {
  const c = new Chess(patterns.find((p) => p.id === 'smothered')!.fen);
  c.move('Qg8+');
  expect(c.moves()).toEqual(['Rxg8']);
});

it('explains every pattern, and says nothing untrue about its squares', () => {
  for (const p of patterns) {
    expect(words(p.how!), p.id).toBeGreaterThanOrEqual(20);
    expect(words(p.how!), p.id).toBeLessThanOrEqual(45);
    expect([2, 3], p.id).toContain(p.spot!.length);
    const c = new Chess(p.fen);
    for (const m of p.line) c.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] });
    expect(c.isCheckmate(), p.id).toBe(true);
    const loser = c.turn();
    const open = new Chess(c.fen()); // Without the king, so lines run through its square.
    open.remove(c.board().flat().find((x) => x?.type === 'k' && x.color === loser)!.square);
    const named = new Set(p.line.flatMap((m) => [m.slice(0, 2), m.slice(2, 4)]));
    for (const claim of CLAIMS[p.id]!.split(/;\s*|\s+(?=[a-h][1-8]=)/)) {
      if (claim.endsWith('=')) {
        const q = claim.slice(0, 2) as Square;
        expect(c.get(q)?.color, `${p.id} ${claim}`).toBe(loser);
        named.add(q);
        continue;
      }
      const [from, to] = claim.split('>') as [Square, string];
      named.add(from);
      for (const q of to.split(' ') as Square[]) {
        expect(open.attackers(q, loser === 'w' ? 'b' : 'w'), `${p.id} ${claim} ${q}`).toContain(from);
        named.add(q);
      }
    }
    for (const q of [p.how!, ...p.spot!].join(' ').match(/\b[a-h][1-8]\b/g) ?? []) expect([...named], `${p.id} names ${q}`).toContain(q);
  }
});
