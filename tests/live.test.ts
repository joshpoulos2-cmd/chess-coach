import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { botMove } from '../src/core/bot';
import { START_FEN } from '../src/core/chess';
import { Engine, type Analysis, type WorkerLike } from '../src/core/engine';
import { nullMove, suggestions, threatFrom, watch } from '../src/core/live';

/** Answers like Stockfish, but only finishes a search when told to or stopped. */
function fake() {
  const log: string[] = [];
  let searching = false;
  const w: WorkerLike = {
    onmessage: null, onerror: null, terminate: () => {},
    postMessage(msg) {
      log.push(msg);
      const say = (l: string) => queueMicrotask(() => w.onmessage?.({ data: l }));
      if (msg === 'uci') say('uciok');
      if (msg === 'isready') say('readyok');
      if (msg.startsWith('go')) { searching = true; if (msg.includes('nodes')) finish(); }
      if (msg === 'stop' && searching) finish();
    },
  };
  const finish = () => {
    searching = false;
    queueMicrotask(() => { log.push('< bestmove'); w.onmessage?.({ data: 'info depth 1 multipv 1 score cp 20 pv e2e4\nbestmove e2e4' }); });
  };
  return { engine: new Engine(() => w), log, searching: () => searching };
}

const botCommands = async (withAids: boolean) => {
  const f = fake();
  await f.engine.analyse(START_FEN, { nodes: 1 });
  let stop = () => {};
  if (withAids) {
    stop = watch(f.engine, START_FEN, { lines: true, threats: true });
    await vi.advanceTimersByTimeAsync(50);
    expect(f.searching()).toBe(true);
  }
  const from = f.log.length;
  stop();
  const move = botMove(f.engine, START_FEN, 1800, undefined, 0);
  await vi.advanceTimersByTimeAsync(10);
  return { move: await move, log: f.log.slice(from) };
};

describe('aids and the bot share one engine', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('stops the aids first, then searches alone with the same commands as without them', async () => {
    const plain = await botCommands(false);
    const aided = await botCommands(true);
    expect(aided.move).toBe(plain.move);
    // Only the stop and the old search's last word come before the bot's own commands.
    expect(aided.log.slice(0, 2)).toEqual(['stop', '< bestmove']);
    expect(aided.log.slice(2)).toEqual(plain.log);
    expect(plain.log).toContain('ucinewgame');
    expect(plain.log).toContain('setoption name MultiPV value 1');
  });
  it('drops queued aid work so nothing runs ahead of the bot', async () => {
    const f = fake();
    const stop = watch(f.engine, START_FEN.replace('0 1', '0 2'), { lines: true });
    stop();
    await vi.advanceTimersByTimeAsync(100);
    expect(f.log).toEqual([]);
  });
});

describe('threats and suggestions', () => {
  const a = (cp: number, ...pvs: [number, string][]): Analysis =>
    ({ cp, mate: null, best: pvs[0]![1].split(' ')[0]!, lines: pvs.map(([c, pv]) => ({ cp: c, mate: null, pv: pv.split(' ') })) });
  // White to move; if it were Black's turn the d8 rook would take the loose knight on d4.
  const fen = '3r2k1/5ppp/8/8/3N4/8/5PPP/6K1 w - - 0 1';

  it('asks what the opponent would do with a free move, but not in check', () => {
    expect(nullMove(fen)).toBe('3r2k1/5ppp/8/8/3N4/8/5PPP/6K1 b - - 0 1');
    expect(nullMove('4k3/8/8/8/8/8/4r3/4K3 w - - 0 1')).toBeNull();
  });
  it('shows a threat only when it wins something', () => {
    const flipped = nullMove(fen)!;
    expect(threatFrom(flipped, a(0, [0, 'd4f3']), a(-300, [-300, 'd8d4']))).toEqual({ from: 'd8', to: 'd4', mate: false });
    // A whole piece is shown even when the score already counts it as lost.
    expect(threatFrom(flipped, a(-300, [-300, 'g1f1']), a(-300, [-300, 'd8d4']))).not.toBeNull();
    // A pawn that does not change the score is not.
    const pawn = '3r2k1/5ppp/8/8/3P4/8/5PPP/6K1 b - - 0 1';
    expect(threatFrom(pawn, a(-40, [-40, 'g1f1']), a(-60, [-60, 'd8d4']))).toBeNull();
    expect(threatFrom(flipped, a(0, [0, 'd4f3']), a(-200, [-200, 'g7g6']))).toBeNull();
    // White mates first anyway.
    expect(threatFrom(flipped, { ...a(9990, [9990, 'd4f3']), mate: 1 }, a(-300, [-300, 'd8d4']))).toBeNull();
  });
  it('hides lines far worse than the best', () => {
    const s = suggestions(a(50, [50, 'e2e4'], [20, 'd2d4'], [-300, 'g2g4']), 'w');
    expect(s.map((x) => x.to)).toEqual(['e4', 'd4']);
  });
});
