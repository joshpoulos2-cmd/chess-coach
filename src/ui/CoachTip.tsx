// The coach's speech bubble, and the one sentence said on the first visit to each tab.
import type { ComponentChildren } from 'preact';
import { store, useStore } from '../app';
import { Icon } from './icons';
import '../styles/simple.css';

export const TIPS = {
  home: 'This is today’s plan. The green button starts whatever comes next.',
  puzzles: 'Press the green button for a puzzle. Solving takes you up the trail.',
  learn: 'One course in 13 steps, up to 2100. Press Start and I will always take you to the next lesson.',
  play: 'Choose who to play, then press the green button.',
  more: 'Your games, your progress and the settings are all here.',
};
export type TipTab = keyof typeof TIPS;

export const Badge = () => <img class="coach-badge" src={`${import.meta.env.BASE_URL}icons/icon-192.png`} alt="Coach" />;

export function Bubble({ children, onClose }: { children: ComponentChildren; onClose?: () => void }) {
  return (
    <div class="coach">
      <Badge />
      {onClose
        ? <button type="button" class="coach-say" onClick={onClose}><span>{children}</span><i><Icon name="close" size={16} /></i><span class="sr">Close</span></button>
        : <p class="coach-say"><span>{children}</span></p>}
    </div>
  );
}

/** Whether the first-visit sentence for a tab is still to be said, and how to put it away. */
export function useTip(tab: TipTab): [boolean, () => void] {
  const seen = useStore().data.profile.tips;
  return [!seen?.includes(tab), () => void store.commit((tx) => { tx.profile.tips = [...new Set([...(tx.profile.tips ?? []), tab])]; })];
}

export function CoachTip({ tab }: { tab: TipTab }) {
  const [show, close] = useTip(tab);
  return show ? <div class="coach-strip"><Bubble onClose={close}>{TIPS[tab]}</Bubble></div> : null;
}
