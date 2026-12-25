import { useEffect } from 'preact/hooks';
import { store, useStore } from '../app';
import { canSpeak, hush, speak } from '../core/speech';
import { Button } from './common';

/** Says `text` whenever it changes, if read aloud is on. Draws nothing. */
export function Spoken({ text }: { text: string }) {
  const on = !!useStore().data.profile.settings.readAloud;
  useEffect(() => {
    if (!on) return;
    speak(text);
    return hush;
  }, [text, on]);
  return null;
}

export const setReadAloud = (on: boolean) => {
  // Speaking from the tap itself unlocks the voice on iPhone.
  if (on) speak('Read aloud is on.');
  else hush();
  void store.commit((tx) => { tx.profile.settings.readAloud = on; });
};

export function SpeakButton() {
  const on = !!useStore().data.profile.settings.readAloud;
  if (!canSpeak()) return null;
  return <Button variant="ghost" icon={on ? 'speaker' : 'mute'} label={on ? 'Turn read aloud off' : 'Read aloud'} onClick={() => setReadAloud(!on)} />;
}
