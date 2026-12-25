// Hand written bites for the opening paths. Without the file, or an entry, units come from the lines.
import type { OpeningBites } from '#bites';

const files = import.meta.glob<{ default: Record<string, OpeningBites> }>('../../content/bites.mjs', { eager: true });
const bites: Record<string, OpeningBites> = Object.values(files)[0]?.default ?? {};

export default bites;
