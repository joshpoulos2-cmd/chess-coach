import bots from '#bots';
import endgames from '#endgames';
import games, { themeNames } from '#games';
import glossary from '#glossary';
import lessons, { courses } from '#lessons';
import patterns from '#patterns';
import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
// @ts-ignore plain content module
import oldEndgames from '../content/endgames.mjs';
// @ts-ignore plain content module
import oldGames from '../content/games.mjs';
// @ts-ignore plain content module
import oldLessons from '../content/lessons.mjs';
// @ts-ignore plain content module
import themes from '../content/game-themes.mjs';
import { readBackup, makeBackup } from '../src/core/backup';
import { tryMove } from '../src/core/chess';
import { buildLine } from '../src/core/pgn';
import { nextInCourse } from '../src/core/courses';
import { nextLesson } from '../src/core/daily';
import { linkTerms } from '../src/core/glossary';
import { patternCard, patternQueue, patternState, recordPattern, tryPattern } from '../src/core/patterns';
import { roadmap, STAGES } from '../src/core/roadmap';
import { buildIndex, search } from '../src/core/search';
import { spoken } from '../src/core/speech';
import { emptyData, memoryBackend, Store } from '../src/core/store';

const unique = (ids: string[]) => expect(new Set(ids).size).toBe(ids.length);

describe('merged content', () => {
  it('keeps every id once, old ones included as core', () => {
    for (const [all, old] of [[lessons, oldLessons], [endgames, oldEndgames], [games, oldGames]] as const) {
      unique(all.map((x) => x.id));
      expect(all.filter((x) => !x.extra).map((x) => x.id).sort()).toEqual((old as { id: string }[]).map((x) => x.id).sort());
    }
    expect(bots.length).toBeGreaterThan(0);
  });
  it('gives every lesson a listed course', () => {
    const ids = new Set(courses.map((c) => c.id));
    for (const l of lessons) expect(ids.has(l.course!), l.id).toBe(true);
  });
  it('keeps each stage to its core and still counts finished lessons', () => {
    const d = emptyData();
    d.profile.elo.puzzle = 1000;
    for (const l of oldLessons as { id: string; level: number }[]) if (l.level === 2) d.profile.lessons[l.id] = { step: 0, done: true };
    for (const stage of STAGES) {
      const goal = roadmap(d).stages[stage.n - 1]!.goals.find((g) => g.kind === 'lessons')!;
      const core = lessons.filter((l) => l.level === stage.n && !l.extra);
      expect(goal.detail).toContain(`of ${core.length} done`);
      expect(core.length).toBeLessThanOrEqual(10);
    }
    expect(roadmap(d).stages[1]!.goals.find((g) => g.kind === 'lessons')!.done).toBe(true);
    // With the core done, the plan moves to this level's extras before harder lessons.
    expect(nextLesson(d.profile, 2)).toMatchObject({ level: 2, extra: true });
  });
  it('continues a course where you are', () => {
    const d = emptyData();
    const list = lessons.filter((l) => l.course === lessons[0]!.course);
    expect(nextInCourse(d.profile, list, 1)).toBe(list[0]);
    d.profile.lessons[list.at(-1)!.id] = { step: 1, done: false };
    expect(nextInCourse(d.profile, list, 1)).toBe(list.at(-1));
  });
});

describe('search', () => {
  const index = buildIndex();
  it('puts title matches first and keeps short words whole', () => {
    expect(search(index, 'fork').some((h) => h.kind === 'lesson' && h.id === 'fork')).toBe(true);
    expect(search(index, 'philidor').map((h) => h.kind)).toContain('endgame');
    expect(search(index, 'pin').every((h) => h.title !== 'Italian Game' && !/^opening/i.test(h.title))).toBe(true);
    expect(search(index, '   ')).toEqual([]);
    expect(search(index, 'qqqq')).toEqual([]);
  });
});

describe('glossary links', () => {
  const terms = [{ term: 'Fork', meaning: '' }, { term: 'File', meaning: '' }, { term: 'Discovered check', meaning: '' },
    { term: 'Check', meaning: '' }, { term: 'GM', meaning: '' }, { term: 'e4', meaning: '' }];
  const marked = (text: string, seen?: Set<string>) => linkTerms(text, terms, seen).flatMap((p) => (typeof p === 'string' ? [] : [p.text]));
  it('matches whole words, longest first, once', () => {
    expect(marked('Forks and a fork on the b-file. A discovered check is check.')).toEqual(['Forks', 'discovered check']);
    expect(marked('The pitchfork and the profile.')).toEqual([]);
    expect(marked('A fork', new Set(['Fork']))).toEqual([]);
    expect(marked('gm Gm GM')).toEqual(['GM']);
  });
  it('never splits a move or square name', () => {
    for (const l of lessons) {
      for (const s of l.steps) {
        if (s.k === 'drill') continue;
        const parts = linkTerms(s.text, glossary);
        expect(parts.map((p) => (typeof p === 'string' ? p : p.text)).join('')).toBe(s.text);
        for (const p of parts) if (typeof p !== 'string') expect(p.text).not.toMatch(/^[KQRBN]?x?[a-h][1-8]/);
      }
    }
    expect(marked('Ne4 Bxe4 be4')).toEqual([]);
  });
});

describe('checkmate patterns', () => {
  it('has lines that are legal and end in mate', () => {
    unique(patterns.map((p) => p.id));
    for (const p of patterns) {
      const c = new Chess(p.fen);
      for (const u of p.line) expect(tryMove(c, u), `${p.id} ${u}`).toBeTruthy();
      expect(c.isCheckmate(), p.id).toBe(true);
      expect(p.best, p.id).toContain(p.line[0]);
    }
  });
  it('accepts the line and rejects other moves', () => {
    const p = patterns.find((x) => x.line.length === 3)!;
    const first = tryPattern(p, p.fen, 0, p.line[0]!)!;
    expect(first.solved).toBe(false);
    const c = new Chess(first.fen);
    tryMove(c, p.line[1]!);
    expect(tryPattern(p, c.fen(), 2, p.line[2]!)!.solved).toBe(true);
    const bad = new Chess(p.fen).moves({ verbose: true }).find((m) => !p.best.includes(m.from + m.to) && !m.san.endsWith('#'))!;
    expect(tryPattern(p, p.fen, 0, bad.from + bad.to)).toBeNull();
  });
  it('schedules review, keeps it in backups and queues due ones first', async () => {
    const store = new Store(memoryBackend());
    await store.init();
    const last = patterns.at(-1)!;
    await recordPattern(store, last.id, { wrong: true, hint: false, ms: 9000 });
    expect(patternState(store.data, last.id)).toBe('learning');
    expect(patternQueue(store.data, 1, 3, patterns, Date.now() + 86_400_000)[0]).toBe(last);
    expect(patternQueue(store.data, 1, 3)).not.toContain(last);
    expect(readBackup(makeBackup(store.data)).data.cards[patternCard(last.id)]!.data).toEqual({ kind: 'pattern', patternId: last.id });
  });
});

describe('read aloud', () => {
  it('says notation in words', () => {
    expect(spoken('Nf3 then Bxf7+ and O-O.')).toBe('knight f 3 then bishop takes f 7 check and castles short.');
    expect(spoken('O-O takes your king out of the centre.')).toBe('castles short, takes your king out of the centre.');
    expect(spoken('Bxe6 puts your bishop where dxe6 takes it.')).toBe('bishop takes e 6, puts your bishop where d takes e 6 takes it.');
    expect(spoken('exd5, e8=Q, 3...Bc5')).toBe('e takes d 5, e 8 makes a queen, 3, bishop c 5');
    expect(emptyData().profile.settings.readAloud).toBe(false);
  });
});

describe('model games list', () => {
  it('replays every game, asks at least three questions and puts each under one theme', () => {
    for (const g of games) {
      const line = buildLine(g.pgn);
      expect(line.filter((m) => m.ask).length, g.id).toBeGreaterThanOrEqual(3);
      expect(g.theme, g.id).toBeTruthy();
    }
    const listed = (themes as { ids: string[] }[]).flatMap((t) => t.ids);
    expect(themeNames).toHaveLength(themes.length);
    expect([...listed].sort()).toEqual(games.map((g) => g.id).sort());
  });
});
