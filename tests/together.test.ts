import { describe, expect, it } from 'vitest';
import {
  addScore, answer, ask, checkFlag, loadTable, move, nameOf, newTable, rematch, remainingMs, resign, scoreLine, setPaused,
  tableRecord, tidyName, type Table,
} from '../src/core/local';
import { makeBackup, readBackup } from '../src/core/backup';
import { emptyData } from '../src/core/store';
import { yours } from '../src/core/yours';
import { outcome } from '../src/core/library';
import { unreviewed } from '../src/core/insights';

const game = (white = 'none', black = white) => newTable([{ name: 'Sam', time: white }, { name: 'Alex', time: black }], 0, 'turn', 'local-1');
const play = (t: Table, moves: string[], at = 1000, step = 1000) => moves.reduce((s, m, i) => move(s, m, at + i * step), t);

describe('two on one phone', () => {
  it('ends by mate and names the winner', () => {
    const t = play(game(), ['f2f3', 'e7e5', 'g2g4', 'd8h4']);
    expect(t.end).toEqual({ result: '0-1', reason: 'mate' });
    expect(tableRecord(t)).toMatchObject({ source: 'local', white: 'Sam', black: 'Alex', rated: false });
  });
  it('ignores an illegal move', () => {
    const t = game();
    expect(move(t, 'e2e5')).toBe(t);
  });
  it('gives each side its own time, with the first move free', () => {
    const t = play(game('60+2', '300+0'), ['e2e4', 'e7e5'], 0, 5000);
    expect(t.left).toEqual({ white: 60_000, black: 300_000 });
    // White's clock starts once both have moved.
    const u = move(t, 'g1f3', 15_000);
    expect(u.left.white).toBe(60_000 - 10_000 + 2000);
    expect(remainingMs(u, 'black', 18_000)).toBe(297_000);
  });
  it('lets the flag fall', () => {
    const t = play(game('60+0'), ['e2e4', 'e7e5'], 0);
    expect(checkFlag(t, 60_000).end).toBeNull();
    const f = checkFlag(t, 61_000);
    expect(f.end).toEqual({ result: '0-1', reason: 'flag' });
    expect(move(t, 'g1f3', 90_000).moves).toHaveLength(2);
  });
  it('stops the clock while paused', () => {
    let t = play(game('60+0'), ['e2e4', 'e7e5'], 0);
    t = setPaused(t, true, 11_000);
    expect(remainingMs(t, 'white', 500_000)).toBe(50_000);
    t = setPaused(t, false, 500_000);
    expect(remainingMs(t, 'white', 505_000)).toBe(45_000);
  });
  it('undoes only when the other player allows it', () => {
    const t = ask(play(game(), ['e2e4']), 'undo');
    expect(move(t, 'e7e5').moves).toEqual(['e2e4']);
    expect(answer(t, false).moves).toEqual(['e2e4']);
    expect(answer(t, true).moves).toEqual([]);
  });
  it('takes back the added time with the move', () => {
    let t = play(game('60+5'), ['e2e4', 'e7e5', 'g1f3'], 0, 1000);
    t = answer(ask(t, 'undo', 2000), true, 2000);
    expect(t.left.white).toBe(60_000 - 1000);
  });
  it('draws by agreement and by repetition, and resigns for the side chosen', () => {
    expect(answer(ask(play(game(), ['e2e4']), 'draw'), true).end).toEqual({ result: '1/2-1/2', reason: 'agreed' });
    const knights = ['g1f3', 'g8f6', 'f3g1', 'f6g8'];
    expect(play(game(), [...knights, ...knights]).end?.reason).toBe('repetition');
    expect(resign(game(), 'black').end?.result).toBe('1-0');
  });
  it('swaps colours on a rematch and keeps each player’s time and score', () => {
    const first = resign(game('60+0', '180+0'), 'black');
    let scores = addScore(undefined, first);
    const second = rematch(first, 'local-2');
    expect([nameOf(second, 'white'), second.left.white, second.left.black]).toEqual(['Alex', 180_000, 60_000]);
    scores = addScore(scores, resign(second, 'black'));
    expect(scoreLine(scores, second)).toBe('Sam 1, Alex 1');
    scores = addScore(scores, answer(ask(play(second, ['e2e4']), 'draw'), true));
    expect(scoreLine(scores, second)).toBe('Sam 1½, Alex 1½');
  });
  it('calls unnamed players by their colour', () => {
    const t = newTable([{ name: '', time: 'none' }, { name: '', time: 'none' }], 0, 'still');
    expect([nameOf(t, 'white'), nameOf(t, 'black')]).toEqual(['White', 'Black']);
    expect(tidyName('  Sam\u202e   Smith ')).toBe('Sam Smith');
  });
  it('comes back paused after a reload', () => {
    const t = play(game('60+0'), ['e2e4', 'e7e5'], 0);
    const back = loadTable(JSON.stringify(t))!;
    expect(back.paused).toBe(true);
    expect(back.timer.since).toBeNull();
    expect(loadTable('nonsense')).toBeNull();
  });
  it('is not yours unless you say you played', () => {
    const r = tableRecord(resign(game(), 'black'));
    expect(yours(r)).toBe(false);
    expect(outcome(r)).toBe('open');
    expect(unreviewed({ a: { ...r, moves: Array(30).fill('e2e4') } })).toEqual([]);
    const mine = tableRecord({ ...resign(game(), 'black'), mine: 'black' });
    expect([yours(mine), mine.userColor, outcome(mine)]).toEqual([true, 'black', 'lost']);
  });
  it('is kept in backups, and a damaged one is refused', () => {
    const data = emptyData();
    data.profile.together = { names: ['Sam', ''], times: ['180+2', 'none'], board: 'flat', scores: addScore(undefined, resign(game(), 'black')) };
    const r = tableRecord(resign(game(), 'black'));
    data.games[r.id] = r;
    expect(readBackup(makeBackup(data)).data.profile.together).toEqual(data.profile.together);
    data.profile.together.board = 'sideways' as never;
    expect(() => readBackup(makeBackup(data))).toThrow('one phone');
  });
});
