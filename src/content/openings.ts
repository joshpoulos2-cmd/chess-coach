// The openings the app uses: content/openings.mjs, plus content/more. Extra lines go after the
// existing ones, so stored line ids such as italian/0 never change. Missing files are skipped.
import type { Opening, OpeningLine } from '#openings';

const one = <T>(files: Record<string, { default: T }>, empty: T): T => Object.values(files)[0]?.default ?? empty;

const base = one(import.meta.glob<{ default: Opening[] }>('../../content/openings.mjs', { eager: true }), []);
const more = one(import.meta.glob<{ default: Opening[] }>('../../content/more/openings.mjs', { eager: true }), []);
const extra = one(import.meta.glob<{ default: Record<string, OpeningLine[]> }>('../../content/more/lines.mjs', { eager: true }), {});

const openings: Opening[] = [...base, ...more.filter((m) => !base.some((b) => b.id === m.id))]
  .map((o) => (extra[o.id] ? { ...o, lines: [...o.lines, ...extra[o.id]!] } : o));

export default openings;
