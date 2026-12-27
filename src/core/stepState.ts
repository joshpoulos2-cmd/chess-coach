/** What is kept about each step of the ladder, keyed by its rating, and how a damaged copy of it is cleaned. */
export interface StepState {
  /** The last test taken. `tries` counts the finished ones, so that the next asks other positions. */
  test?: { t: number; ok: number; of: number; tries?: number };
  best?: number;
  /** When the test was first passed. Never taken away. */
  passed?: number;
  /** The game that beat or drew a bot of the step's rating. */
  game?: { t: number; id: string };
  /** When the test or game was put off: the course then goes on past both. */
  later?: number;
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const num = (v: unknown) => typeof v === 'number' && Number.isFinite(v);
const maybe = (v: unknown) => v === undefined || num(v);

const sound = (x: unknown) => isObj(x) && maybe(x.best) && maybe(x.passed) && maybe(x.later)
  && (x.test === undefined || (isObj(x.test) && num(x.test.t) && num(x.test.ok) && num(x.test.of) && maybe(x.test.tries)))
  && (x.game === undefined || (isObj(x.game) && num(x.game.t) && typeof x.game.id === 'string'));

/** Bad entries are dropped and the rest kept. */
export function cleanSteps(v: unknown): Record<string, StepState> | undefined {
  if (!isObj(v)) return undefined;
  return Object.fromEntries(Object.entries(v).filter(([, x]) => sound(x))) as Record<string, StepState>;
}
