import { useEffect, useRef, useState } from 'preact/hooks';
import { store } from '../app';
import { cheering } from '../core/cheer';
import { still } from './Celebrate';

/** A number that counts to where it is going. Screen readers get only where it ends. */
export function Count({ to, from = to, wait = 0 }: { to: number; from?: number; wait?: number }) {
  const plain = still() || !cheering(store.data.profile.settings);
  const [n, set] = useState(plain ? to : from);
  const at = useRef(n);
  useEffect(() => {
    const begin = at.current;
    const put = (v: number) => { at.current = v; set(v); };
    if (begin === to || plain) return put(to);
    const start = performance.now() + wait;
    let frame = 0;
    const step = (t: number) => {
      const p = Math.min(1, Math.max(0, (t - start) / 600));
      put(Math.round(begin + (to - begin) * p));
      if (p < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [to]);
  if (plain || n === to) return <>{to}</>;
  return <><span aria-hidden="true">{n}</span><span class="sr-only">{to}</span></>;
}
