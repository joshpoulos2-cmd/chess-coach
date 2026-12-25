// Every endgame in one list. The first file is the roadmap's core set; the second adds extras.
import base from '../endgames.mjs';
import more from '../more/endgames.mjs';

const GROUPS = {
  mates: ['ladder', 'queen', 'rook', 'bishops'],
  pawns: ['run', 'catch', 'kpwin', 'kpdraw', 'rookpawn', 'connected', 'outside', 'breakthrough', 'reti'],
  rooks: ['lucena', 'philidor', 'backrank', 'vancura'],
  minor: ['wrongbishop', 'opposite'],
  queens: ['qp', 'qrookpawn', 'qr'],
};
const groupOf = (id) => Object.keys(GROUPS).find((g) => GROUPS[g].includes(id)) ?? 'practical';
const have = new Set(base.map((e) => e.id));

export default [
  ...base.map((e) => ({ ...e, group: e.group ?? groupOf(e.id) })),
  ...more.filter((e) => !have.has(e.id)).map((e) => ({ ...e, extra: true })),
].sort((a, b) => a.level - b.level || Number(!!a.extra) - Number(!!b.extra));
