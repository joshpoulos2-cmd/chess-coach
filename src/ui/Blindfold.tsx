import { useState } from 'preact/hooks';
import { Button } from './common';

/** Hides the pieces on the board; the button shows them for as long as it is held. */
export function Blindfold() {
  const [peek, setPeek] = useState(false);
  const up = () => setPeek(false);
  return (
    <>
      {!peek && <span class="blindfold" />}
      <button type="button" class="btn btn-secondary peek" onPointerUp={up} onPointerLeave={up} onPointerCancel={up}
        onPointerDown={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId); setPeek(true); }}
        onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') setPeek(true); }} onKeyUp={up}
        onContextMenu={(e) => e.preventDefault()}>
        Hold to peek
      </button>
    </>
  );
}

export const BlindfoldSwitch = ({ on, onChange }: { on: boolean; onChange: () => void }) => (
  <Button onClick={onChange}>{on ? 'Show the pieces' : 'Blindfold (game becomes unrated)'}</Button>
);
