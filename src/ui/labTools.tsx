/** What the analysis board adds: engine lines to play through, and drawing. */
import { useState } from 'preact/hooks';
import type { Analysis } from '../core/engine';
import type { Color } from '../core/types';
import { Button } from './common';
import { DrawBar, DrawButton, DrawLayer, useDraw } from './Draw';
import { EngineLines } from './EngineLines';
import { PlayerBox, usePlayer } from './LinePlayer';

export function useLabTools(fen: string, orientation: Color) {
  const [lines, setLines] = useState(false);
  const player = usePlayer(fen);
  const draw = useDraw(player.fen ?? fen);
  const close = () => { setLines(false); player.close(); };
  return {
    lines,
    player,
    close,
    layer: <DrawLayer draw={draw} orientation={orientation} fen={player.fen ?? fen} />,
    buttons: (onOpen: () => void) => (
      <>
        <Button variant={lines ? 'primary' : 'ghost'} icon="lines" label="Engine lines"
          onClick={() => { if (lines) close(); else { onOpen(); setLines(true); } }} />
        <DrawButton draw={draw} />
      </>
    ),
    /** Takes over the panel while drawing or reading lines. */
    panel: (a: Analysis | null) => (draw.on ? <DrawBar draw={draw} />
      : lines ? <><PlayerBox player={player} /><EngineLines fen={fen} a={a} player={player} /></>
        : null),
  };
}
