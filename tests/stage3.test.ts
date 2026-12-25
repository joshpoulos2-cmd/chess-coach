import { describe, expect, it } from 'vitest';
import { makeBackup, readBackup } from '../src/core/backup';
import { stepRoute } from '../src/core/daily';
import { equallyGood, fromEval, scoreMove } from '../src/core/models';
import type { Engine } from '../src/core/engine';
import { buildLine, parseAnnotated } from '../src/core/pgn';
import { recordEndgame, recordModel, recordQuestion, recordReview } from '../src/core/record';
import { memoryBackend, Store } from '../src/core/store';

const open = async () => {
  const s = new Store(memoryBackend());
  await s.init();
  return s;
};

describe('questions in PGN', () => {
  it('attaches a question to the move it asks for, keeping the comment before it', () => {
    const t = parseAnnotated('e4 e5 {Solid.} {?Develop with a threat.} Nf3 {Hits e5.} {? Again } Nc6');
    expect(t.map((x) => x.ask)).toEqual([undefined, undefined, 'Develop with a threat.', 'Again']);
    expect(t.map((x) => x.comment)).toEqual(['', 'Solid.', 'Hits e5.', '']);
    expect(buildLine('{?First} e4')[0]).toMatchObject({ uci: 'e2e4', ask: 'First' });
  });
});

describe('judging a guess', () => {
  it('accepts anything within half a pawn, and any mate for a mating move', () => {
    expect(equallyGood({ cp: 100, mates: false }, { cp: 150, mates: false })).toBe(true);
    expect(equallyGood({ cp: 99, mates: false }, { cp: 150, mates: false })).toBe(false);
    expect(equallyGood({ cp: 9900, mates: true }, { cp: 10_000, mates: true })).toBe(true);
    expect(equallyGood({ cp: 900, mates: false }, { cp: 10_000, mates: true })).toBe(false);
    expect(fromEval({ cp: -9990, mate: -1 }, 'b')).toEqual({ cp: 9990, mates: true });
  });
  it('sees checkmate on the board without asking the engine', async () => {
    const engine = { analyse: () => Promise.reject(new Error('not needed')) } as unknown as Engine;
    expect(await scoreMove(engine, '6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1', 'a1a8')).toEqual({ cp: 10_000, mates: true });
  });
});

describe('endgames and model games', () => {
  it('keeps the best pass and schedules a review once', async () => {
    const s = await open();
    await recordEndgame(s, 'rook', false, 3, true);
    await recordEndgame(s, 'rook', true, 20);
    const due = s.data.cards['e:rook']!.fsrs.due;
    expect(due - Date.now()).toBeGreaterThan(86_400_000);
    await recordEndgame(s, 'rook', true, 14);
    expect(s.data.profile.endgames.rook).toEqual({ passed: true, best: 14, tries: 3 });
    expect(s.data.cards['e:rook']!.fsrs.due).toBe(due);
    await recordReview(s, s.data.cards['e:rook']!, { wrong: true, hint: false, ms: 1 });
    expect(s.data.cards['e:rook']!.fsrs.reps).toBe(2);
  });
  it('round trips the new cards and fields through a backup', async () => {
    const s = await open();
    await recordEndgame(s, 'rook', true, 20);
    const data = { kind: 'mistake' as const, source: 'model' as const, gameId: 'opera', fen: 'f', best: 'a1a8', accept: ['a1a8'], note: 'n' };
    await recordQuestion(s, 'q:opera:4', data);
    await recordQuestion(s, 'q:opera:4', { ...data, accept: ['a1a8', 'a1a7'] });
    await recordModel(s, 'opera', 4, 5);
    const back = readBackup(makeBackup(s.data)).data;
    expect(back).toEqual(s.data);
    expect(back.cards['q:opera:4']!.data).toMatchObject({ accept: ['a1a8', 'a1a7'] });
    expect(back.profile.models.opera).toEqual({ done: true, found: 4, asked: 5 });
  });
  it('rejects damaged new fields', async () => {
    const s = await open();
    const bad = JSON.parse(makeBackup(s.data));
    bad.data.profile.endgames = { x: { passed: 'yes' } };
    expect(() => readBackup(JSON.stringify(bad))).toThrow(/endgames/);
    bad.data.profile.endgames = {};
    bad.data.cards = { x: { id: 'x', fsrs: { due: 1 }, data: { kind: 'endgame' } } };
    expect(() => readBackup(JSON.stringify(bad))).toThrow(/review cards/);
  });
  it('routes the new plan steps', () => {
    const step = { target: 1, done: 0, title: '', reason: '', ref: 'x' };
    expect(stepRoute({ ...step, kind: 'endgame' })).toBe('/endgame/x');
    expect(stepRoute({ ...step, kind: 'model' })).toBe('/model/x');
  });
});
