import { describe, expect, it } from 'vitest';
import { loadTalk, REACTIONS, UNHINGED } from '../src/content/unhinged';
import { makeBackup, readBackup } from '../src/core/backup';
import {
  CLEAN, codeOf, fill, fixes, gradeReaction, greet, hear, hearPooled, hot, labelOf, linesOf, reasons, remark, remember, situation, validMemory,
  type Context, type Entry, type Memory, type Voice,
} from '../src/core/banter';
import { CHAT, chatLine, SALTY } from '../src/core/botChat';
import { BOTS } from '../src/core/bots';
import { forgetPool, heardIds, loadPool, POOLS, withId, type PoolItem } from '../src/core/pools';
import { replay, START_FEN } from '../src/core/chess';
import { emptyData, migrate, SCHEMA } from '../src/core/store';

const eight = (k: string) => Array.from({ length: 8 }, (_, i) => `${k} ${i}`);
const voice: Voice = {
  id: 'duct-tape-dale', lines: { start: 'start', win: 'win', lose: 'lose' },
  hello: ['hi 1', 'hi 2'],
  react: Object.fromEntries(REACTIONS.map((k) => [k, eight(k)])),
  teach: Array.from({ length: 30 }, (_, i) => ({ when: i < 20 ? 'any' : i < 25 ? 'opening' : 'hanging', say: `lesson ${i}` })),
  rants: Array.from({ length: 24 }, (_, i) => ({ id: `d${i}`, kind: i < 14 ? 'true' as const : 'theory' as const, say: `rant ${i}`, more: 'more' })),
};

/** A long quiet or busy game: every bot move, with what it said logged. */
function run(moment: (ply: number) => { hot: boolean; capture: boolean }, turns = 60, heard: string[] = []) {
  const said: Entry[] = [];
  let seed = 7;
  const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let ply = 2; ply <= turns * 2; ply += 2) {
    const m = moment(ply);
    const e = remark({ voice, said, heard, rng }, {
      ply, hot: m.hot, tags: new Set(['any', 'opening']), reasons: m.capture ? [{ what: 'iTake', vars: {} }] : [],
    });
    if (e) said.push(e);
  }
  return said;
}
const kind = (e: Entry) => (e.key.startsWith('r.') ? 'rant' : /^t\d/.test(e.key) ? 'lesson' : 'reaction');

describe('choosing what to say', () => {
  it('never repeats a line within a game, even when everything runs out', () => {
    const said = run((ply) => ({ hot: ply % 6 === 0, capture: ply % 6 === 0 }), 200);
    expect(new Set(said.map((e) => e.key)).size).toBe(said.length);
    expect(new Set(said.map((e) => e.say)).size).toBe(said.length);
  });

  it('speaks about every second move when nothing happens', () => {
    const said = run(() => ({ hot: false, capture: false }), 20);
    expect(said.map((e) => e.ply)).toEqual([2, 6, 10, 14, 18, 22, 26, 30, 34, 38]);
  });

  it('follows hello with a fact or a theory one move later, unless you just blundered', () => {
    const said = [greet({ voice, said: [], heard: [] }, 0)!];
    const early = { ply: 2, hot: false, tags: new Set(['any'] as const) };
    expect(kind(remark({ voice, said, heard: [] }, { ...early, reasons: [{ what: 'early', vars: {} }] })!)).toBe('rant');
    expect(remark({ voice, said, heard: [] }, { ...early, reasons: [{ what: 'youBlunder', vars: {} }] })!.key).toMatch(/^youBlunder/);
  });

  it('gives rants the larger share when quiet, and never goes long without one when tactics fly', () => {
    const quiet = run(() => ({ hot: false, capture: false }), 40).map(kind);
    expect(quiet.filter((k) => k === 'rant').length).toBeGreaterThan(quiet.filter((k) => k === 'lesson').length * 1.5);
    // A blunder every single move is the worst case for them.
    const said: Entry[] = [];
    let n = 0;
    for (let ply = 2; ply <= 80; ply += 2) {
      const e = remark({ voice: { ...voice, react: { youBlunder: Array.from({ length: 60 }, (_, i) => `oh no ${i}`) } }, said, heard: [], rng: () => (n = (n + 0.37) % 1) },
        { ply, hot: true, tags: new Set(['any']), reasons: [{ what: 'youBlunder', vars: {} }] });
      if (e) said.push(e);
    }
    const at = said.filter((e) => kind(e) === 'rant').map((e) => e.ply);
    expect(at.length).toBeGreaterThan(4);
    at.slice(1).forEach((ply, i) => expect(ply - at[i]!).toBeLessThanOrEqual(12));
    expect(said.map(kind)).toContain('reaction');
  });

  it('prefers a lesson that fits, and brings back the least recently heard', () => {
    const c: Context = { voice, said: [], heard: [], rng: () => 0 };
    const first = remark(c, { ply: 2, hot: true, tags: new Set(['any', 'opening']), reasons: [] })!;
    expect(first.key).toBe('t20');
    const ids = voice.rants.map((r) => r.id);
    const told = [...ids.slice(3), ...ids.slice(0, 3)].map(codeOf).join('');
    expect(remark({ ...c, told, rng: () => 0 }, { ply: 2, hot: false, tags: new Set(['any']), reasons: [] })!.say).toBe('rant 3');
    expect(greet(c, 0)!.say).toBe('start');
    expect(greet({ ...c, heard: ['h0'] }, 0)!.say).toBe('hi 1');
  });

  it('mocks a blunder only once their answer is on the board', () => {
    const moves = ['e2e4', 'e7e5', 'd1h5', 'b8c6', 'h5h7'];
    expect(reasons(START_FEN, moves, 'w', [], false)).toEqual([]);
    const after = reasons(START_FEN, [...moves, 'h8h7'], 'w', [], false);
    expect(after[0]).toMatchObject({ what: 'youBlunder', vars: { piece: 'queen', square: 'h7' } });
    // With move feedback the grade does the judging, so it is not said twice.
    expect(reasons(START_FEN, [...moves, 'h8h7'], 'w', [], true).map((r) => r.what)).not.toContain('youBlunder');
    const graded = gradeReaction({ voice, said: [], heard: [] }, 'blunder', START_FEN, moves, 4)!;
    expect(graded).toMatchObject({ ply: 5, move: 'h5h7' });
    expect(graded.key).toMatch(/^youBlunder\./);
  });

  it('gives no hint about the position in a rated game', () => {
    const fen = replay(START_FEN, ['e2e4', 'd7d5']).fens.at(-1)!;
    expect(situation(fen, 'w')).toContain('hanging');
    for (const tag of ['hanging', 'tactics', 'attack', 'defence'] as const) expect(situation(fen, 'w', { rated: true })).not.toContain(tag);
    expect(hot(START_FEN, ['e2e4', 'd7d5', 'e4d5'])).toBe(true);
    expect(hot(START_FEN, ['e2e4', 'e7e5'])).toBe(false);
  });

  it('fills the blanks, or drops the line', () => {
    expect(fill('{piece} gone, {you}. {square}', { piece: 'rook', square: 'a1' }, 'aunt-brenda')).toBe('Rook gone, sweetheart. a1');
    expect(fill('{san}? Really.', { san: 'e4' }, 'moon-gary')).toBe('e4? Really.');
    expect(fill('that {piece}', {}, 'moon-gary')).toBeNull();
  });

  it('picks up to three of your mistakes from a review for the result card', () => {
    const uci = ['e2e4', 'e7e5', 'd1h5', 'b8c6', 'h5h7', 'h8h7'];
    const move = (cls: string, drop: number) => ({ san: '', uci: '', best: '', bestSan: '', cls, drop, accuracy: 0, note: `note ${drop}` });
    const review = {
      evals: [], accuracy: { white: 0, black: 0 },
      moves: uci.map((u, i) => ({ ...move(i === 4 ? 'blunder' : i === 0 ? 'mistake' : i === 1 ? 'blunder' : 'good', i + 1), uci: u })),
    };
    const list = fixes({ voice, said: [], heard: [] }, review as never, START_FEN, 'w');
    expect(list.map((f) => f.move)).toEqual(['Move 1, e4', 'Move 3, Qxh7']);
    expect(list[1]!.text).toBe('note 5');
    expect(list[1]!.opener).toMatch(/^YouBlunder/);
  });

  it('labels rants with exactly the two words', () => {
    expect([labelOf('true'), labelOf('theory')]).toEqual(['Fact', 'Conspiracy theory']);
  });
});

const SWEAR = /\b(damn|hell|bloody|crap|arse|ass|shit|fuck\w*|piss\w*|bastard|sods?)\b/i;

describe('bots that swear switched off', () => {
  it('leaves nothing with swearing in it', () => {
    const today = Object.values(CHAT).flatMap((l) => Object.values(l).flat());
    for (const line of [...today, ...Object.values(CLEAN)]) expect(line).not.toMatch(SWEAR);
    for (const b of BOTS.filter((x) => x.group === 'Unhinged')) expect(linesOf(b, false)).toBe(CLEAN);
    for (let ply = 0; ply < 8; ply++) expect(chatLine('wild', 'takes', ply, false)).toBe(CHAT.wild.takes[ply % 2]);
  });

  it('when on, gives ordinary bots twice the lines, each with its own', () => {
    const all = Object.values(SALTY).flatMap((l) => Object.values(l).flat());
    expect(all).toHaveLength(Object.values(CHAT).flatMap((l) => Object.values(l).flat()).length * 2);
    expect(new Set(all).size).toBe(all.length);
    expect(new Set([1, 3, 5, 7].map((ply) => chatLine('wild', 'takes', ply, true))).size).toBe(4);
  });
});

describe('what is kept', () => {
  it('loads profiles and backups from before, and keeps the new fields', () => {
    const old = emptyData();
    delete old.profile.settings.swear;
    expect(migrate(structuredClone(old), SCHEMA).profile.banter).toBeUndefined();
    expect(readBackup(makeBackup(old)).data.profile.settings.swear).toBeUndefined();
    const now = emptyData();
    now.profile.settings.swear = false;
    const memory: Memory = { heard: {} };
    remember(memory, 'duct-tape-dale', 'g1', { ply: 2, key: 't1', say: 'x' });
    now.profile.banter = memory;
    expect(readBackup(makeBackup(now)).data.profile).toMatchObject({ banter: memory, settings: { swear: false } });
    now.profile.banter = { heard: { x: [3] } } as never;
    expect(() => readBackup(makeBackup(now))).toThrow(/bot chatter/);
  });

  it('keeps what has been heard small', () => {
    const memory: Memory = { heard: {} };
    for (let i = 0; i < 500; i++) remember(memory, 'b', 'g', { ply: i, key: `k${i % 450}`, say: 'x' });
    expect(memory.heard.b!.length).toBeLessThanOrEqual(400);
    expect(validMemory(memory)).toBe(true);
  });
});

describe('rants that never come round twice', () => {
  const many: Voice = { ...voice, rants: Array.from({ length: 100 }, (_, i) => ({ id: `duct-tape-dale-${i}`, kind: i % 2 ? 'theory' as const : 'true' as const, say: `tale ${i}`, more: 'more' })) };

  /** One game of sixty moves each, storing what is heard the way the app does. */
  function play(memory: Memory, game: string, kinds: ('true' | 'theory')[], rng: () => number) {
    const rants = many.rants.filter((r) => kinds.includes(r.kind));
    const said: Entry[] = [];
    const heard: string[] = [];
    for (let ply = 2; ply <= 60; ply += 2) {
      const c = { voice: { ...many, rants }, said, heard: memory.heard[many.id] ?? [], told: memory.rants?.[many.id], rng };
      const e = remark(c, { ply, hot: false, tags: new Set(['any']), reasons: [] });
      if (!e) continue;
      said.push(e);
      remember(memory, many.id, game, e);
      if (e.key.startsWith('r.')) { hear(memory, many.id, e.key.slice(2)); heard.push(e.key.slice(2)); }
    }
    return heard;
  }

  it('over 200 games repeats none until all that are switched on have been heard, then the oldest', () => {
    let memory: Memory = { heard: {} };
    let seed = 3;
    const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const last = new Map<string, number>();
    let count = 0;
    for (let g = 0; g < 200; g++) {
      // Theories alone for a while, then facts alone, then both.
      const kinds: ('true' | 'theory')[] = g < 3 ? ['theory'] : g < 5 ? ['true'] : ['true', 'theory'];
      const pool = many.rants.filter((r) => kinds.includes(r.kind)).map((r) => r.id);
      for (const id of play(memory, `g${g}`, kinds, rng)) {
        expect(pool).toContain(id);
        const unheard = pool.filter((x) => !last.has(x));
        if (unheard.length) expect(unheard).toContain(id);
        else expect(last.get(id)).toBe(Math.min(...pool.map((x) => last.get(x)!)));
        last.set(id, count++);
      }
      // A restart, an update or a restored backup in between changes nothing.
      const data = emptyData();
      data.profile.banter = memory;
      memory = readBackup(makeBackup(data)).data.profile.banter!;
    }
    expect(last.size).toBe(100);
    expect(count).toBeGreaterThan(1000);
    expect(memory.rants![many.id]).toHaveLength(100 * 6);
    expect(memory.heard[many.id]!.length).toBeLessThanOrEqual(400);
  });

  it('keeps a thousand of them in a few kilobytes, one code each', () => {
    const ids = Array.from({ length: 1200 }, (_, i) => `grandmaster-paranoia-a-fairly-long-slug-${i}`);
    expect(new Set(ids.map(codeOf)).size).toBe(ids.length);
    const memory: Memory = { heard: {} };
    for (const id of ids) hear(memory, 'x', id);
    hear(memory, 'x', ids[0]!);
    expect(memory.rants!.x).toHaveLength(1200 * 6);
    expect(memory.rants!.x!.endsWith(codeOf(ids[0]!))).toBe(true);
    expect(validMemory(memory)).toBe(true);
    expect(validMemory({ heard: {}, rants: { x: 'abc' } })).toBe(false);
  });

  it('still talks chess with both kinds switched off', () => {
    const c = { voice: { ...voice, rants: [] }, said: [], heard: [], rng: () => 0 };
    expect(remark(c, { ply: 2, hot: false, tags: new Set(['any']), reasons: [] })!.key).toMatch(/^t\d/);
  });
});

describe('the big pools', () => {
  const SIZE = { facts: 97_000, theories: 6_000 };
  const TOPICS = ['space', 'war', 'sea', 'food', 'odd'];
  const read: string[] = [];
  const get = async (path: string) => {
    read.push(path);
    const [dir, file] = path.split('/') as [keyof typeof SIZE, string];
    const files = SIZE[dir] / 500;
    if (file === 'index.json') return { version: 1, count: SIZE[dir], files };
    const n = Number(file.replace('.json', ''));
    if (n >= files) throw new Error('no such file');
    return Array.from({ length: 500 }, (_, i) => ({ id: n * 500 + i, text: `${dir} ${n * 500 + i}`, topic: TOPICS[i % 5]!, page: 'x' }));
  };
  const talker: Voice = { ...voice, openers: ['Listen, {you}.'], closers: ['Damn.'], topics: ['sea'], rants: [voice.rants[0]!, voice.rants[1]!, voice.rants[14]!, voice.rants[15]!] };
  /** Every bit set: all of the facts heard. */
  const all = btoa('\xff'.repeat(Math.ceil(SIZE.facts / 8)));

  /** 200 games the way the screen plays them. `have` is which pools exist. */
  async function games(have: ('f' | 't')[], on: ('true' | 'theory')[] = ['true', 'theory']) {
    forgetPool();
    const memory: Memory = { heard: {} };
    const items: Partial<Record<'f' | 't', PoolItem[]>> = {};
    const told: string[] = [];
    let seed = 11;
    const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let g = 0; g < 200; g++) {
      const said: Entry[] = [];
      for (let ply = 2; ply <= 60; ply += 2) {
        const pools = [];
        for (const p of POOLS.filter((x) => have.includes(x.key) && on.includes(x.kind))) {
          const kept = (memory.pools ??= {})[p.key];
          const heard = heardIds(kept?.bits);
          if (!items[p.key]?.some((f) => !heard(f.id))) {
            const found = await loadPool(p.dir, kept?.bits, kept?.at, get);
            items[p.key] = found.items;
            memory.pools[p.key] = { ...kept, at: found.at };
          }
          pools.push({ key: p.key, items: items[p.key]!, bits: memory.pools[p.key]?.bits });
        }
        const rants = talker.rants.filter((r) => on.includes(r.kind));
        const e = remark({ voice: { ...talker, rants }, said, heard: [], told: memory.rants?.[talker.id], pools, rng },
          { ply, hot: false, tags: new Set(['any']), reasons: [] });
        if (!e) continue;
        said.push(e);
        if (e.key.startsWith('r.')) { hear(memory, talker.id, e.key.slice(2)); told.push(e.key); }
        const pool = POOLS.find((p) => e.key.startsWith(`${p.key}.`));
        if (pool) {
          expect(e.say).toBe(`Listen, buddy. ${pool.dir} ${e.key.slice(2)} Damn.`);
          hearPooled(memory, pool.key, Number(e.key.slice(2)));
          told.push(e.key);
        }
      }
    }
    const kindOf = (key: string) => (key.startsWith('r.') ? talker.rants.find((r) => `r.${r.id}` === key)!.kind : POOLS.find((p) => key.startsWith(`${p.key}.`))!.kind);
    return { told, memory, theories: told.filter((k) => kindOf(k) === 'theory').length, kindOf };
  }

  it('gives facts and theories half each whatever their sizes, in serving order, never twice', async () => {
    read.length = 0;
    const { told, theories } = await games(['f', 't']);
    expect(told.length).toBeGreaterThan(1900);
    expect(new Set(told).size).toBe(told.length);
    expect(theories / told.length).toBeGreaterThan(0.48);
    expect(theories / told.length).toBeLessThan(0.52);
    const facts = told.filter((k) => k.startsWith('f.')).map((k) => Number(k.slice(2)));
    // A file is finished before the next begins, and within it the favourite subject leads.
    const files = facts.map((id) => Math.floor(id / 500));
    expect(files).toEqual([...files].sort((a, b) => a - b));
    expect(facts.slice(0, 100).every((id) => TOPICS[(id % 500) % 5] === 'sea')).toBe(true);
    // Only the files in use and the one ahead are ever fetched.
    expect(read.filter((p) => p.startsWith('facts/') && !p.endsWith('index.json')).length).toBeLessThanOrEqual(files.at(-1)! + 3);
  }, 60_000);

  it('lets one kind fill in when the other is switched off or missing', async () => {
    const off = await games(['f', 't'], ['theory']);
    expect(off.theories).toBe(off.told.length);
    expect(off.told.some((k) => k.startsWith('t.'))).toBe(true);
    // No theory pool: its two written rants are told once each, then facts fill in rather than repeat them.
    const missing = await games(['f']);
    expect(missing.told.length).toBeGreaterThan(1900);
    expect(new Set(missing.told).size).toBe(missing.told.length);
    expect(missing.theories).toBe(2);
  }, 60_000);

  it('finds the last unheard one, then starts the round again', async () => {
    forgetPool();
    const bytes = [...atob(all)];
    bytes[96_999 >> 3] = String.fromCharCode(255 & ~(1 << (96_999 & 7)));
    expect(await loadPool('facts', btoa(bytes.join('')), '1:193', get)).toMatchObject({ at: '1:193', exhausted: false });
    forgetPool();
    const again = await loadPool('facts', all, '1:40', get);
    expect(again).toMatchObject({ exhausted: true, at: '1:0' });
    expect(again.items[0]!.id).toBe(0);
    forgetPool();
    expect(await loadPool('theories', undefined, undefined, async () => { throw new Error('offline'); })).toMatchObject({ items: [], exhausted: false });
  }, 60_000);

  it('keeps each bitmap small, quick to write and safe in a backup', () => {
    expect(all.length).toBeLessThan(16_500);
    let bits = all;
    // The quickest of a hundred: what the code costs, not how busy the computer is.
    let best = Infinity;
    for (let i = 0; i < 100; i++) {
      const t = performance.now();
      bits = withId(bits, i);
      best = Math.min(best, performance.now() - t);
    }
    expect(best).toBeLessThan(5);
    const data = emptyData();
    data.profile.banter = { heard: {}, pools: { f: { bits, at: '1:3' }, t: { bits: withId('', 5999) } } };
    expect(readBackup(makeBackup(data)).data.profile.banter).toEqual(data.profile.banter);
    expect(heardIds(bits)(96_999)).toBe(true);
    expect(heardIds(data.profile.banter.pools!.t!.bits)(5999)).toBe(true);
    expect(heardIds(data.profile.banter.pools!.t!.bits)(96_999)).toBe(false);
    expect(validMemory({ heard: {}, pools: { f: { bits: 'not base64!' } } })).toBe(false);
    expect(migrate(emptyData(), SCHEMA).profile.banter).toBeUndefined();
  });
});

describe('unhinged content', () => {
  it('loads without sources or what is known', async () => {
    for (const bot of UNHINGED) {
      const talk = (await loadTalk(bot.id))!;
      expect(talk.rants.length).toBeGreaterThan(0);
      expect(new Set(talk.rants.map((r) => r.id)).size).toBe(talk.rants.length);
      for (const r of talk.rants) expect(Object.keys(r).sort()).toEqual(['id', 'kind', 'more', 'say']);
      expect(bot).not.toHaveProperty('rants');
    }
  });
});
