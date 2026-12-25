// Dev-only helpers for driving the app from the browser console: await import('/tests/ui-driver.js')
const W = (ms) => new Promise((r) => setTimeout(r, ms));
const pt = (s) => { const b = document.querySelector('cg-board').getBoundingClientRect(); const blk = document.querySelector('.cg-wrap').classList.contains('orientation-black'); let f = s.charCodeAt(0) - 97, r = +s[1] - 1; if (blk) f = 7 - f; else r = 7 - r; return [b.x + (f + 0.5) * b.width / 8, b.y + (r + 0.5) * b.height / 8]; };
const ev = (t, type, [x, y]) => t.dispatchEvent(new MouseEvent(type, { clientX: x, clientY: y, button: 0, buttons: 1, bubbles: true, cancelable: true }));
const tap = async (s) => { ev(document.querySelector('cg-board'), 'mousedown', pt(s)); await W(20); ev(document, 'mouseup', pt(s)); await W(30); };
const promo = async (u) => { if (u[4]) { await W(80); document.querySelector(`[aria-label="${{ q: 'Queen', r: 'Rook', b: 'Bishop', n: 'Knight' }[u[4]]}"]`)?.click(); } };
const mv = async (u) => { await tap(u.slice(0, 2)); await tap(u.slice(2, 4)); await promo(u); };
const drag = async (u) => { ev(document.querySelector('cg-board'), 'mousedown', pt(u.slice(0, 2))); await W(40); ev(document, 'mousemove', pt(u.slice(2, 4))); await W(60); ev(document, 'mouseup', pt(u.slice(2, 4))); await W(30); await promo(u); };
const has = (t) => [...document.querySelectorAll('button')].find((b) => (b.innerText.trim() || b.getAttribute('aria-label') || '').startsWith(t) && !b.disabled);
const btn = (t) => { const b = has(t); if (!b) throw new Error(`no button "${t}": ${txt()}`); b.click(); };
const txt = (n = 260) => document.body.innerText.replace(/\s+/g, ' ').replace('1 2 3 4 5 6 7 8 a b c d e f g h', '|').slice(0, n);
const until = async (f, ms = 8000) => { const t = Date.now(); while (Date.now() - t < ms) { const v = f(); if (v) return v; await W(40); } return null; };
Object.assign(window, { W, tap, mv, drag, has, btn, txt, until });
// Solves (or fails) the puzzle on screen with real board input. Returns when the state settles.
window.solve = async (ok = true) => {
  const run = await until(() => window.__run && !__run.solved && !__run.waiting && __run, 9000); if (!run) return 'no puzzle';
  const id = run.puzzle.id; await W(120);
  if (!ok) { const bad = run.chess.moves({ verbose: true }).find((m) => m.from + m.to !== run.expected.slice(0, 4) && !m.san.includes('#') && !m.promotion); await mv(bad.from + bad.to); return `${id} ${run.puzzle.rating} miss`; }
  while (!run.solved) { const i = run.index; await mv(run.expected); if (!(await until(() => run.index > i, 2500))) return `${id} STUCK at ${run.expected} ${txt()}`; if (!run.solved) await until(() => !run.waiting, 4000); await W(150); }
  return `${id} ${run.puzzle.rating} ok`;
};
// Plays the user's side of the current bot game with engine moves until it ends or n moves pass.
window.playOn = async (n = 200, depth = 9) => {
  const { store, engine } = __coach; const { Chess } = await import('/node_modules/.vite/deps/chess__js.js').catch(() => import('/src/core/chess.ts').then((m) => ({ Chess: null, m })));
  let k = 0;
  while (k < n) {
    const g = store.data.current; if (!g) return `over after ${k}`;
    const c = new Chess(g.startFen); for (const u of g.moves) c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
    if (c.isGameOver()) { await W(500); continue; }
    if (has('Keep it')) { btn('Keep it'); await W(100); }
    if (c.turn() !== (g.userColor === 'white' ? 'w' : 'b')) { await W(80); continue; }
    if (!(await until(() => document.body.innerText.match(/Your move|You are in check/), 5000))) return 'STUCK ' + txt();
    const a = await engine().analyse(c.fen(), { depth }); await mv(a.best); k++;
    if (!(await until(() => (store.data.current?.moves.length ?? 1e9) > g.moves.length, 3000))) return `STUCK ${a.best} ${txt()}`;
  }
  return `played ${k}`;
};
