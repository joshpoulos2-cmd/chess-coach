import { describe, expect, it, vi } from 'vitest';
import { posKey, replay } from '../src/core/chess';
import type { Outcome } from '../src/core/tablebase';
import { findSlip } from '../src/core/throwaway';

// King and pawn: Kd6 and Ke6 are used as stand-ins; the results below are scripted, not real.
const START = '4k3/8/8/4K3/4P3/8/8/8 w - - 0 1';
const MOVES = ['e5d5', 'e8d7', 'd5c4', 'd7e6', 'c4b4', 'e6e5'];
const fens = replay(START, MOVES).fens;

/** A tablebase in which your win lasts for your first `kept` moves only. */
const scripted = (kept: number) => vi.fn(async (fen: string) => {
  const i = fens.findIndex((f) => posKey(f) === posKey(fen));
  const holds = i <= kept * 2 - (kept ? 0 : 1);
  const myTurn = i % 2 === 0;
  const outcome: Outcome = holds ? (myTurn ? 'win' : 'loss') : 'draw';
  return { ok: true as const, data: { outcome, moves: [{ uci: 'e4e5', san: 'e5', outcome: 'win' as const, mate: null }] } };
});
const noEngine = async () => { throw new Error('no engine expected'); };

describe('the move that threw it away', () => {
  it('finds it with few lookups', async () => {
    const tablebase = scripted(1);
    const found = await findSlip(START, MOVES, 'win', { tablebase, engine: noEngine });
    expect(found).toMatchObject({ kind: 'slip', slip: { n: 2, uci: 'd5c4', estimate: false, better: { uci: 'e4e5' } } });
    expect(tablebase.mock.calls.length).toBeLessThanOrEqual(4);
  });

  it('says so when the result was never lost', async () => {
    expect(await findSlip(START, MOVES, 'win', { tablebase: scripted(99), engine: noEngine })).toEqual({ kind: 'kept', estimate: false });
  });

  it('falls back to an engine estimate without the network, asking the tablebase once', async () => {
    const tablebase = vi.fn(async () => ({ ok: false as const, why: 'offline' as const }));
    const engine = async (fen: string) => ({
      cp: fens.findIndex((f) => posKey(f) === posKey(fen)) <= 4 ? 600 : 0, mate: null, best: 'e4e5',
    });
    const found = await findSlip(START, MOVES, 'win', { tablebase, engine });
    expect(found).toMatchObject({ kind: 'slip', slip: { n: 3, uci: 'c4b4', estimate: true } });
    expect(tablebase).toHaveBeenCalledTimes(1);
  });

  it('claims nothing when the start never read as holding', async () => {
    const tablebase = vi.fn(async () => ({ ok: false as const, why: 'offline' as const }));
    const engine = async () => ({ cp: 0, mate: null, best: 'e4e5' });
    expect(await findSlip(START, MOVES, 'win', { tablebase, engine })).toEqual({ kind: 'unknown' });
  });
});
