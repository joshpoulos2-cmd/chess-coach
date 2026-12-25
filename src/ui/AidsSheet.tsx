import { useState } from 'preact/hooks';
import type { Aids } from '../core/types';
import { Button, Segmented, Sheet } from './common';

export const AID_NAMES: [keyof Aids, string][] = [
  ['bar', 'Evaluation bar'], ['suggest', 'Suggested moves'], ['threats', 'Threats'], ['feedback', 'Move feedback'],
];
export const anyAid = (a: Aids) => Object.values(a).some(Boolean);

export function AidSwitches({ aids, onChange }: { aids: Aids; onChange: (key: keyof Aids, on: boolean) => void }) {
  return (
    <>
      {AID_NAMES.map(([key, label]) => (
        <div class="aid" key={key}>
          <span>{label}</span>
          <Segmented label={label} value={aids[key] ? 'on' : 'off'} options={[['on', 'On'], ['off', 'Off']]} onChange={(v) => onChange(key, v === 'on')} />
        </div>
      ))}
    </>
  );
}

/** `rated`: turning anything on asks first, because it makes this game unrated. */
export function AidsSheet({ aids, onChange, onClose, rated, onUnrate }: {
  aids: Aids; onChange: (next: Aids) => void; onClose: () => void; rated?: boolean; onUnrate?: () => void;
}) {
  const [asking, setAsking] = useState<keyof Aids | null>(null);
  if (asking) return (
    <Sheet title="Make this game unrated?" onClose={() => setAsking(null)}>
      <p class="muted">With any aid on, this game will not change your rating.</p>
      <Button variant="primary" onClick={() => { onUnrate?.(); onChange({ ...aids, [asking]: true }); setAsking(null); }}>Turn on, keep my Elo as it is</Button>
      <Button onClick={() => setAsking(null)}>Stay rated</Button>
    </Sheet>
  );
  return (
    <Sheet title="Aids" onClose={onClose}>
      {rated !== undefined && <p class="muted">{rated ? 'This game is rated while all four are off.' : 'This game does not change your Elo.'}</p>}
      <AidSwitches aids={aids} onChange={(key, on) => (on && rated ? setAsking(key) : onChange({ ...aids, [key]: on }))} />
      <Button onClick={onClose}>Done</Button>
    </Sheet>
  );
}
