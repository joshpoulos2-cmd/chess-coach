import { useEffect } from 'preact/hooks';

/**
 * Keeps the screen on, where the phone allows it (Home Screen apps from iOS 18.4).
 * The lock is lost whenever the app is hidden, so it is asked for again on the way back.
 */
export function useAwake(on: boolean) {
  useEffect(() => {
    if (!on) return;
    let lock: WakeLockSentinel | null = null;
    let done = false;
    const ask = () => {
      if (document.visibilityState !== 'visible' || (lock && !lock.released)) return;
      navigator.wakeLock?.request('screen').then((l) => { if (done) void l.release(); else lock = l; }, () => {});
    };
    ask();
    document.addEventListener('visibilitychange', ask);
    return () => { done = true; document.removeEventListener('visibilitychange', ask); void lock?.release(); };
  }, [on]);
}
