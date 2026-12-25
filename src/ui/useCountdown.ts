import { useEffect, useRef, useState } from 'preact/hooks';

/** Whole seconds left while `running`; calls `onEnd` once when they are gone. */
export function useCountdown(seconds: number, running: boolean, onEnd: () => void) {
  const [left, setLeft] = useState(seconds);
  const end = useRef(onEnd);
  end.current = onEnd;
  useEffect(() => {
    if (!running || !seconds) return;
    const until = Date.now() + seconds * 1000;
    setLeft(seconds);
    const t = setInterval(() => {
      const s = Math.max(0, Math.ceil((until - Date.now()) / 1000));
      setLeft(s);
      if (!s) { clearInterval(t); end.current(); }
    }, 100);
    return () => clearInterval(t);
  }, [running, seconds]);
  return left;
}
