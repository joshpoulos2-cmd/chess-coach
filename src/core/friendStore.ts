/** The game with a friend that is under way. Kept apart from a bot game, so neither overwrites the other. */
import { loadSession, type SessionData } from './friend';
import { forget, keep } from './owner';

const KEY = 'friend-session';

export const readFriend = () => loadSession(localStorage.getItem(KEY));
export const writeFriend = (d: SessionData) => keep(KEY, JSON.stringify(d));
export const clearFriend = () => forget(KEY);
