/**
 * One copy of the app writes at a time: the one opened last. The database says which, and it is asked inside
 * every write (core/store). localStorage is written at once and without a transaction, so the same name is
 * kept there too and looked at before each write.
 */
export const OWNER = 'chess-coach-owner';
/** This page. */
export const ME = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

let lost = false;
export const loseOwnership = () => { lost = true; };

export function claimLocal(id: string) {
  try { if (localStorage.getItem(OWNER) !== id) localStorage.setItem(OWNER, id); } catch {
    // Full: an earlier copy's name left here would lock this one out. No name at all locks out nobody.
    try { localStorage.removeItem(OWNER); } catch { /* blocked */ }
  }
}

export function mine(): boolean {
  if (lost) return false;
  const owner = localStorage.getItem(OWNER);
  return owner === null || owner === ME;
}

/** Every write to localStorage goes through these, so a copy that has been left behind changes nothing. */
export function keep(key: string, value: string) {
  if (mine()) localStorage.setItem(key, value);
}
export function forget(key: string) {
  if (mine()) localStorage.removeItem(key);
}
