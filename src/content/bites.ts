// Hand written bites for the opening paths. Without the file, or an entry, units come from the lines.
import type { OpeningBites } from '#bites';

const files = import.meta.glob<{ default: Record<string, OpeningBites> }>('../../content/bites.mjs', { eager: true });
const base: Record<string, OpeningBites> = Object.values(files)[0]?.default ?? {};

// Bites for the lines in content/depth, after the older ones.
const depth = Object.values(import.meta.glob<{ bites: Record<string, OpeningBites> }>('../../content/depth/index.mjs', { eager: true }))[0]?.bites ?? {};
const bites: Record<string, OpeningBites> = { ...base };
for (const [id, more] of Object.entries(depth)) {
  const old = base[id];
  bites[id] = old ? {
    ...old,
    units: [...(old.units ?? []), ...(more.units ?? [])],
    quizzes: [...(old.quizzes ?? []), ...(more.quizzes ?? [])],
    punish: [...(old.punish ?? []), ...(more.punish ?? [])],
    targets: [...(old.targets ?? []), ...(more.targets ?? [])],
  } : more;
}

export default bites;
