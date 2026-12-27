import { store } from '../app';
import { exportJson, shareBackup } from '../core/backup';
import { readExtras } from '../core/extras';

/** Hands the backup file to the phone and notes the day. False if that was called off. */
export async function saveCopy(): Promise<boolean> {
  if (!(await shareBackup(exportJson(store.data, Date.now(), readExtras())))) return false;
  await store.commit((tx) => { tx.profile.lastBackup = Date.now(); });
  return true;
}
