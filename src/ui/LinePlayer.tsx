/** Playing a line through on the board, forward and back. */
import { useEffect, useRef, useState } from 'preact/hooks';
import { moveNumber, type Line } from '../core/lines';
import { play } from '../core/sound';
import { Button } from './common';
import '../styles/deep.css';

export interface Preview extends Line { title: string; note?: string; cp: number; mate: number | null }

export interface Player {
  line: Preview | null;
  i: number;
  playing: boolean;
  fen: string | null;
  lastMove: [string, string] | null;
  open: (line: Preview, i?: number, playing?: boolean) => void;
  go: (i: number) => void;
  toggle: () => void;
  close: () => void;
}

/** `key` is the position on screen: a preview belongs to it and closes when it changes. */
export function usePlayer(key: string): Player {
  const [s, set] = useState<{ key: string; line: Preview; i: number; playing: boolean } | null>(null);
  const now = s && s.key === key ? s : null;
  const clamp = (i: number) => Math.max(0, Math.min(now?.line.sans.length ?? 0, i));
  const sound = (line: Line, i: number) => { if (i > 0) play(line.sans[i - 1]!.includes('x') ? 'capture' : 'move'); };

  useEffect(() => { if (s && s.key !== key) set(null); }, [key]);
  useEffect(() => {
    if (!now?.playing) return;
    if (now.i >= now.line.sans.length) { set({ ...now, playing: false }); return; }
    const timer = setTimeout(() => { sound(now.line, now.i + 1); set({ ...now, i: now.i + 1 }); }, 900);
    return () => clearTimeout(timer);
  }, [now?.playing, now?.i, now?.line]);

  const u = now && now.i > 0 ? now.line.ucis[now.i - 1]! : null;
  return {
    line: now?.line ?? null,
    i: now?.i ?? 0,
    playing: !!now?.playing,
    fen: now ? now.line.fens[now.i]! : null,
    lastMove: u ? [u.slice(0, 2), u.slice(2, 4)] : null,
    open: (line, i = 0, playing = false) => { sound(line, i); set({ key, line, i, playing }); },
    go: (i) => { if (!now) return; if (clamp(i) !== now.i) sound(now.line, clamp(i)); set({ ...now, i: clamp(i), playing: false }); },
    toggle: () => { if (now) set({ ...now, i: !now.playing && now.i >= now.line.sans.length ? 0 : now.i, playing: !now.playing }); },
    close: () => set(null),
  };
}

export function PlayerBox({ player }: { player: Player }) {
  const box = useRef<HTMLDivElement>(null);
  const line = player.line;
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const on = el.querySelector<HTMLElement>('.on');
    el.scrollLeft = on ? on.offsetLeft - el.clientWidth / 2 : 0;
  }, [player.i, line]);
  return !line ? null : (
    <div class="player">
      <div class="player-head">
        <strong>{line.title}</strong>
        <div class="player-keys">
          <Button icon="back" label="Back one move in this line" disabled={player.i === 0} onClick={() => player.go(player.i - 1)} />
          <Button icon={player.playing ? 'pause' : 'run'} label={player.playing ? 'Pause' : 'Play the line'} onClick={player.toggle} />
          <Button icon="next" label="Forward one move in this line" disabled={player.i >= line.sans.length} onClick={() => player.go(player.i + 1)} />
          <Button icon="close" label="Close the line" onClick={player.close} />
        </div>
      </div>
      <div class="line-moves" ref={box}>
        {line.sans.map((san, k) => (
          <>
            {moveNumber(line.fens[0]!, k) && <span>{moveNumber(line.fens[0]!, k)}</span>}
            <button type="button" class={player.i === k + 1 ? 'on' : ''} onClick={() => player.go(k + 1)}>{san}</button>
          </>
        ))}
      </div>
      {line.note && <p>{line.note}</p>}
    </div>
  );
}
