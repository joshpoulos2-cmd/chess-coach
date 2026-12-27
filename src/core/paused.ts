/**
 * A game or line left part way: an opening line in the trainer, or a position being played out. Kept in the
 * profile, so it is in backups. Forgotten when it ends or is restarted. Lesson units are in core/begun.
 */
import type { Store } from './store';
import type { Paused, Profile } from './types';

export const KEEP_PAUSED = 40;

export const pausedAt = (p: Profile, key: string): Paused | undefined => p.paused?.[key];

export function pause(store: Store, key: string, at: Omit<Paused, 't'>, now = Date.now()) {
  return store.commit((tx) => {
    const all = { ...tx.profile.paused, [key]: { ...structuredClone(at), t: now } };
    tx.profile.paused = Object.fromEntries(Object.entries(all).sort((a, b) => b[1].t - a[1].t).slice(0, KEEP_PAUSED));
  });
}

export function unpause(store: Store, key: string) {
  if (!store.data.profile.paused?.[key]) return Promise.resolve();
  return store.commit((tx) => {
    tx.profile.paused = Object.fromEntries(Object.entries(tx.profile.paused ?? {}).filter(([k]) => k !== key));
  });
}
