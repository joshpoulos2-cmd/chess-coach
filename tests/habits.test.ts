import { describe, expect, it } from 'vitest';
import openings from '#openings';
import { makeBackup, readBackup } from '../src/core/backup';
import { cardKind, cardView, dayName, dueNow, hardest, upcoming } from '../src/core/cards';
import { addMonths, DAILY_START, dailyBand, monthCells, seedDailies, validDate } from '../src/core/dailyPuzzle';
import { pickReply, replyWeights, weakLines } from '../src/core/openingPractice';
import { START_FEN } from '../src/core/chess';
import { recordDaily, recordPractice } from '../src/core/record';
import { reminderIcs } from '../src/core/reminder';
import { newCard, Rating, review } from '../src/core/srs';
import { dayKey, streak, streakRun } from '../src/core/stats';
import { emptyData, memoryBackend, migrate, Store } from '../src/core/store';
import type { DayStat, LogEntry, Puzzle } from '../src/core/types';

const on: DayStat = { sec: 0, puzzles: 1, reviews: 0, lessons: 0, lines: 0, games: 0 };
const at = (date: string) => new Date(`${date}T15:00:00`).getTime();
/** 1 = trained, anything else = missed, from 1 March. */
const days = (pattern: string) => Object.fromEntries([...pattern].flatMap((c, i) =>
  (c === '1' ? [[dayKey(at('2026-03-01') + i * 86_400_000), on]] : [])));
const run = (pattern: string, today: number) => streak(days(pattern), at('2026-03-01') + today * 86_400_000);

describe('streak with rest days', () => {
  it('counts trained days and forgives one miss in seven', () => {
    expect(run('111', 2)).toBe(3);
    expect(run('1101', 3)).toBe(3);
    expect(run('110', 3)).toBe(2);
    expect(run('1100', 4)).toBe(0);
    expect(run('11011101', 7)).toBe(1);
  });
  it('allows a second rest day seven days later', () => {
    expect(run('10111111011', 10)).toBe(9);
    expect(run('1011110', 7)).toBe(0);
    expect(run('10111101', 7)).toBe(1);
  });
  it('does not count today as missed, and marks the rest days', () => {
    expect(run('11', 2)).toBe(2);
    expect([...streakRun(days('1101'), at('2026-03-04')).rest]).toEqual(['2026-03-03']);
  });
  it('never shows less than the run of days in a row', () => {
    for (let n = 0; n < 1 << 10; n++) {
      const pattern = n.toString(2).padStart(10, '0');
      const today = 9;
      let strict = 0;
      for (let i = pattern[today] === '1' ? today : today - 1; pattern[i] === '1'; i--) strict++;
      expect(run(pattern, today), pattern).toBeGreaterThanOrEqual(strict);
    }
  });
  it('does not fall when the clock moves west and today becomes an earlier date', () => {
    const d = days('11111');
    expect(streak(d, at('2026-03-04'))).toBe(5);
  });
  it('survives a date skipped by flying east', () => {
    expect(run('1110111', 6)).toBe(6);
  });
});

const puzzle: Puzzle = { id: 'x', fen: START_FEN, moves: ['e2e4', 'e7e5'], rating: 900, themes: ['fork'] };

describe('daily puzzle', () => {
  it('has a fixed rating band by weekday', () => {
    expect(dailyBand('2026-12-28')).toBe(800); // Monday
    expect(dailyBand('2026-12-27')).toBe(1400);
  });
  it('lays out a month and opens only the days that have happened', () => {
    const cells = monthCells('2026-12', '2026-12-26');
    expect(cells[0]).toBeNull(); // 1 December 2026 is a Tuesday
    expect(cells.filter((c) => c?.open).map((c) => c!.day)).toEqual([24, 25, 26]);
    expect(addMonths('2026-12', 1)).toBe('2027-01');
    expect(validDate(DAILY_START, '2026-12-26')).toBe(true);
    expect(validDate('2026-12-27', '2026-12-26')).toBe(false);
  });
  it('keeps the daily puzzles already in the history', () => {
    const entry: LogEntry = { id: 'a', t: at('2026-12-25'), k: 'puzzle', pid: 'x', rating: 900, themes: [], ok: true, ms: 1, mode: 'daily', elo: 800 };
    expect(seedDailies([entry], undefined)).toEqual({ '2026-12-25': { id: 'x', rating: 900, solved: true } });
    const data = emptyData();
    data.log.push(entry);
    expect(migrate(data, 1).profile.dailies?.['2026-12-25']?.solved).toBe(true);
  });
  it('keeps a solved date solved, and survives a backup', async () => {
    const store = new Store(memoryBackend());
    await recordDaily(store, '2026-12-25', puzzle, true);
    await recordDaily(store, '2026-12-25', puzzle, false);
    store.data.profile.openingDrill = { weak: true, timed: false };
    store.data.profile.reminder = '18:00';
    const back = readBackup(makeBackup(store.data)).data.profile;
    expect(back.dailies).toEqual({ '2026-12-25': { id: 'x', rating: 900, solved: true } });
    expect(back.openingDrill?.weak).toBe(true);
    expect(back.reminder).toBe('18:00');
    (store.data.profile.dailies as unknown as Record<string, object>)['2026-12-25'] = { id: 'x' };
    expect(() => readBackup(makeBackup(store.data))).toThrow(/daily puzzles/);
  });
});

describe('reminder file', () => {
  const ics = reminderIcs('07:30', at('2026-12-24'));
  it('repeats daily in local time with an alarm', () => {
    expect(ics).toContain('DTSTART:20261225T073000\r\n');
    expect(ics).toContain('RRULE:FREQ=DAILY\r\n');
    expect(ics).toContain('BEGIN:VALARM\r\nACTION:DISPLAY');
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
    expect(ics.split('\r\n').every((l) => l.length <= 75 && !l.includes('\n'))).toBe(true);
  });
  it('starts today when the time is still to come, and refuses a bad time', () => {
    expect(reminderIcs('18:00', at('2026-12-24'))).toContain('DTSTART:20261224T180000');
    expect(() => reminderIcs('', 0)).toThrow();
  });
});

describe('my cards', () => {
  const now = at('2026-12-24');
  const card = (id: string, due: number, lapses = 0) => {
    const c = newCard(id, { kind: 'puzzle', puzzle }, now - 10 * 86_400_000);
    return { ...c, fsrs: { ...c.fsrs, due, lapses } };
  };
  const list = [card('a', now - 1000), card('b', now + 86_400_000, 2), card('c', now + 3_600_000, 1)];
  it('sorts into due, upcoming days and hardest', () => {
    expect(dueNow(list, now).map((c) => c.id)).toEqual(['a']);
    expect(upcoming(list, now).map(([d, l]) => [dayName(d, now), l.length])).toEqual([['Later today', 1], ['Tomorrow', 1]]);
    expect(hardest(list).map((c) => c.id)).toEqual(['b', 'c', 'a']);
  });
  it('names a card and shows the position it asks about', () => {
    expect(cardKind(list[0]!.data)).toBe('Puzzles');
    expect(cardView(list[0]!.data)).toMatchObject({ title: 'Puzzle: Forks', side: 'black' });
  });
  it('practises early without touching the schedule', async () => {
    const store = new Store(memoryBackend());
    const c = review(card('a', now), Rating.Good);
    await store.commit((tx) => tx.card(c));
    await recordPractice(store);
    expect(store.data.cards.a).toEqual(c);
    expect(store.data.profile.days[dayKey()]?.reviews).toBe(1);
  });
});

describe('opening practice', () => {
  const options = [{ san: 'e5' }, { san: 'c5' }];
  it('uses master figures where bundled, and line order where not', () => {
    const after = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';
    const [e5, c5] = replyWeights(options, after);
    expect(c5!).toBeGreaterThan(e5!);
    expect(replyWeights(options, '8/8/8/8/8/8/8/K6k b - - 0 1')).toEqual([1, 0.5]);
    expect(pickReply(options, after, () => 0).san).toBe('e5');
    expect(pickReply(options, after, () => 0.999).san).toBe('c5');
  });
  it('lists the lines not yet mastered', () => {
    const o = openings[0]!;
    const p = emptyData().profile;
    expect(weakLines(p, o)).toHaveLength(o.lines.length);
    p.lines[`${o.id}/0`] = { learned: true, streak: 3 };
    p.lines[`${o.id}/1`] = { learned: true, streak: 1 };
    expect(weakLines(p, o)).toEqual([1]);
  });
});
