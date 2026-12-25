// Sidelines and traps for the ten openings met most at about 1000 Elo: lines by opening id, and their bites.
import italian from './italian.mjs';
import scotch from './scotch.mjs';
import london from './london.mjs';
import qg from './qg.mjs';
import vienna from './vienna.mjs';
import e5 from './e5.mjs';
import caro from './caro.mjs';
import french from './french.mjs';
import sicilian from './sicilian.mjs';
import qgd from './qgd.mjs';

const all = { italian, scotch, london, qg, vienna, e5, caro, french, sicilian, qgd };
export const lines = Object.fromEntries(Object.entries(all).map(([id, d]) => [id, d.lines]));
export const bites = Object.fromEntries(Object.entries(all).map(([id, d]) => [id, d]));
