import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { List } from './common';
import { Icon } from './icons';

export const LEVEL_NAME = ['', 'Foundations', 'Tactics', 'Planning', 'Calculation', 'Mastery'];
export const LEVELS = [1, 2, 3, 4, 5];
export const levelBadge = (level: number) => ['', 'Under 900', '900+', '1200+', '1500+', '1800+'][level]!;

/** Levels the user opened or closed, kept while the app runs. */
const toggled: Record<string, boolean> = {};

interface LevelProps { kind: string; level: number; current: number; summary: string; children: ComponentChildren }
export function Level({ kind, level, current, summary, children }: LevelProps) {
  const key = `${kind}${level}`;
  const [open, setOpen] = useState(() => toggled[key] ?? level === current);
  return (
    <section class="section">
      <button type="button" class="level-head" aria-expanded={open} onClick={() => setOpen((toggled[key] = !open))}>
        <span><b>{level}. {LEVEL_NAME[level]}</b><small>{summary}</small></span>
        <Icon name="next" size={18} />
      </button>
      {open && <List>{children}</List>}
    </section>
  );
}
