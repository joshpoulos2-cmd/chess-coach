import { BarButton } from './GameFrame';

/** Takes the place of the game buttons while a move waits for a yes. */
export function ConfirmBar({ onConfirm, onUndo }: { onConfirm: () => void; onUndo: () => void }) {
  return (
    <>
      <BarButton icon="undo" label="Undo" name="Take back this move" onClick={onUndo} />
      <BarButton icon="check" label="Confirm" name="Confirm move" accent onClick={onConfirm} />
    </>
  );
}
