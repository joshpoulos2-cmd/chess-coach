import { winPercent } from '../core/classify';
import type { Color, Evaluation } from '../core/types';

export const evalText = (e: Evaluation) =>
  e.mate !== null ? (e.mate === 0 ? 'Mate' : `M${Math.abs(e.mate)}`) : `${e.cp > 0 ? '+' : e.cp < 0 ? '-' : ''}${(Math.abs(e.cp) / 100).toFixed(1)}`;

/** A slim strip above the board. Its space is kept when the bar is off, so nothing moves. */
export function EvalBar({ value, orientation, on }: { value: Evaluation | null; orientation: Color; on: boolean }) {
  const white = value ? winPercent(value.cp) : 50;
  const share = orientation === 'white' ? white : 100 - white;
  const leftLeads = share >= 50;
  return (
    <div class="evalbar-slot">
      {on && (
        <div class={`evalbar ${orientation}`} role="img" aria-label={value ? `Evaluation ${evalText(value)}` : 'Evaluation loading'}>
          <i style={{ width: `${share}%` }} />
          {value && <b class={leftLeads ? 'left' : 'right'}>{evalText(value)}</b>}
        </div>
      )}
    </div>
  );
}
