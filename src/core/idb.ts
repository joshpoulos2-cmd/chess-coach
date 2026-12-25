/**
 * WebKit can drop an IndexedDB connection while an app is away ("Connection to Indexed Database server
 * lost", bugs.webkit.org/show_bug.cgi?id=197050 and 273827), or leave a request that never answers.
 * So every job has a time limit, and gets one more go on a fresh connection.
 * Jobs must be safe to run twice: plain puts and reads are.
 */
export const DB_TIMEOUT = 8000;

export function reopening<D extends { close(): void }>(open: (lost: () => void) => Promise<D>, ms = DB_TIMEOUT) {
  let db: Promise<D> | null = null;
  const drop = (p: Promise<D>) => {
    if (db === p) db = null;
    void p.then((d) => d.close(), () => {});
  };
  const connect = () => {
    if (db) return db;
    const p: Promise<D> = open(() => drop(p));
    db = p;
    p.catch(() => drop(p));
    return p;
  };
  return async <T>(job: (d: D) => Promise<T>): Promise<T> => {
    for (let again = false; ; again = true) {
      const p = connect();
      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        return await Promise.race([p.then(job), new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new Error('Storage did not answer.')), ms);
        })]);
      } catch (e) {
        drop(p);
        if (again) throw e;
      } finally {
        clearTimeout(timer);
      }
    }
  };
}
