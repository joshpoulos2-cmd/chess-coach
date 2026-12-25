import { useState } from 'preact/hooks';
import { back, store, useStore } from '../app';
import { BOTS, eloText, groupAt, grouped, recommended, STYLES, type Bot, type Style } from '../core/bots';
import { category, parseControl } from '../core/clock';
import { describeRating, ratingOf } from '../core/rating';
import { Avatar } from '../ui/Avatar';
import { List, Page, Row } from '../ui/common';
import { Icon } from '../ui/icons';

// Kept while the app is open: the style filter and which sections were opened or closed.
let kept: Style | 'all' = 'all';
const toggled: Record<string, boolean> = {};

export function Bots() {
  const p = useStore().data.profile;
  const [style, setStyle] = useState(kept);
  const rating = ratingOf(p, category(parseControl(p.settings.time)));
  const used = [...new Set(BOTS.map((b) => b.style))].sort((a, b) => STYLES[a].label.localeCompare(STYLES[b].label));
  const shown = style === 'all' ? BOTS : BOTS.filter((b) => b.style === style);
  // Opens on the section holding your rating.
  const home = groupAt(BOTS, rating.elo);
  const [, redraw] = useState(0);
  const open = (group: string) => toggled[group] ?? (style !== 'all' || group === home);

  const choose = (id: string) => {
    void store.commit((tx) => { tx.profile.settings.bot = id; });
    back('/play');
  };

  const row = (b: Bot) => {
    const r = p.botRecord?.[b.id];
    return (
      <button type="button" key={b.id} class={`bot-row${p.settings.bot === b.id ? ' chosen' : ''}`} onClick={() => choose(b.id)}>
        <Avatar id={b.id} />
        <span>
          <span class="who"><b>{b.name}{r && r.w > 0 && <Icon name="check" size={16} />}</b><em>{eloText(b.elo)}</em></span>
          <span class="chip-style">{STYLES[b.style].label}</span>
          <small>{b.blurb}</small>
          {r && <small>You: {r.w} won, {r.d} drawn, {r.l} lost</small>}
        </span>
      </button>
    );
  };

  return (
    <Page title="Opponents" back={() => back('/play')}>
      <List>
        <Row title="Any strength" sub="The plain Coach, set with the slider" trail={p.settings.bot ? '' : 'Chosen'} onClick={() => choose('')} />
      </List>
      <section class="section">
        <h3>Recommended for you</h3>
        <p class="muted small">Near your rating of {describeRating(rating)}.</p>
        <List>{recommended(BOTS, rating.elo).map(row)}</List>
      </section>
      <select class="style-filter" aria-label="Style" value={style} onChange={(e) => setStyle((kept = e.currentTarget.value as Style | 'all'))}>
        <option value="all">All {BOTS.length} opponents</option>
        {used.map((s) => <option key={s} value={s}>{STYLES[s].label}</option>)}
      </select>
      {grouped(shown).map(([group, bots]) => (
        <section class="section" key={group}>
          <button type="button" class="group-head" aria-expanded={open(group)} onClick={() => { toggled[group] = !open(group); redraw((n) => n + 1); }}>
            <b>{group}</b><span>{bots.filter((b) => (p.botRecord?.[b.id]?.w ?? 0) > 0).length} of {bots.length} beaten</span>
            <Icon name="next" size={18} />
          </button>
          {open(group) && <List>{bots.map(row)}</List>}
        </section>
      ))}
      <p class="muted small">A style changes which of the good enough moves get played, not how strong the opponent is. From 1400 a style shows in the openings only.</p>
    </Page>
  );
}
