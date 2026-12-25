// The unhinged opponents in content/unhinged. The build strips the sources and `known` notes and
// splits each file (see vite.config.ts): the card details are loaded at once, the talk when a game needs it.
import type { Bot } from '#bots';

export const REACTIONS = ['youBlunder', 'youMistake', 'youGood', 'youBrilliant', 'iTake', 'youTake', 'iCheck', 'youCheck', 'iAmWinning',
  'iAmLosing', 'youCastle', 'youAreSlow', 'early', 'endgame', 'youWin', 'youLose', 'draw', 'youResign', 'undo'] as const;
export type Reaction = (typeof REACTIONS)[number];

export type When = 'opening' | 'development' | 'castle' | 'centre' | 'tactics' | 'hanging' | 'check' | 'trade' | 'attack' | 'defence'
  | 'pawns' | 'rook' | 'knight' | 'bishop' | 'queen' | 'king' | 'endgame' | 'winning' | 'losing' | 'time' | 'any';

/** true is labelled Fact on screen, theory Conspiracy theory. */
export interface Rant { id: string; kind: 'true' | 'theory'; say: string; more: string }

export interface Talk {
  hello: string[];
  react: Partial<Record<Reaction, string[]>>;
  teach: { when: When; say: string }[];
  rants: Rant[];
  /** Their own words to put round a fact from the pool, and the subjects they like. */
  openers?: string[];
  closers?: string[];
  topics?: string[];
}

const metas = import.meta.glob<Bot>('../../content/unhinged/*.mjs', { eager: true, query: '?meta', import: 'default' });
const bodies = import.meta.glob<Talk>('../../content/unhinged/*.mjs', { query: '?body', import: 'default' });

export const UNHINGED: Bot[] = Object.values(metas);

/** Extra batches of rants, content/unhinged/more/<id>-<n>.mjs. */
// Left out until every fact in them has been checked.
const batches = import.meta.glob<Rant[]>(['../../content/unhinged/more/*.mjs', '!**/duct-tape-dale-1.mjs', '!**/the-librarian-1.mjs'], { query: '?body', import: 'default' });
const batchesOf = (id: string) => Object.entries(batches).filter(([path]) => path.split('/').pop()!.replace(/-\d+\.mjs$/, '') === id);

const pathOf = new Map(Object.entries(metas).map(([path, bot]) => [bot.id, path]));
/** Everything a bot can say: its own file and every batch of extra rants. */
export function loadTalk(id: string): Promise<Talk> | null {
  const body = bodies[pathOf.get(id) ?? ''];
  return body ? Promise.all([body(), ...batchesOf(id).map(([, load]) => load())])
    .then(([talk, ...more]) => ({ ...(talk as Talk), rants: [...(talk as Talk).rants, ...(more as Rant[][]).flat()] })) : null;
}
