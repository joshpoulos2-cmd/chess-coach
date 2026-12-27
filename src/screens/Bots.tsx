import { useState } from 'preact/hooks';
import { back, store, useStore } from '../app';
import { botAids, takebacksOf } from '../core/aids';
import { isUnhinged } from '../core/banter';
import { BOT_LEVELS } from '../core/bot';
import { PLAIN_BOT, BOTS, eloText, MEASURED_TO, findBot, recommended, STYLES, type Bot, type Style } from '../core/bots';
import { parseControl } from '../core/clock';
import { byLevel, levelOf } from '../core/levels';
import { Avatar } from '../ui/Avatar';
import { Button, Page, Segmented, Sheet } from '../ui/common';
import { Icon } from '../ui/icons';
import {
  coachOn, ColourPick, HelpChips, openingStart, pickColour, pickTime, RepertoirePick, setStrength, TimeButton,
  useStartGame, useStrength,
} from '../ui/setup';
import '../styles/banter.css';
import '../styles/lean.css';

// Kept while the app is open: the style filter and which levels were opened or closed.
let kept: Style | 'all' = 'all';
const toggled: Record<string, boolean> = {};

type Mode = 'rated' | 'help' | 'custom';

/** `pick`: only choose an opponent for another screen, without starting a game. */
export function Bots({ pick = false }: { pick?: boolean }) {
  const p = useStore().data.profile;
  const [style, setStyle] = useState(kept);
  const [, redraw] = useState(0);
  const [coachChoice, setCoach] = useState<boolean | null>(null);
  const [custom, setCustom] = useState(false);
  /** Custom was tapped: show each aid, even before one is on. */
  const [picking, setPicking] = useState(false);
  const [opening, setOpening] = useState('');
  const { start, asking } = useStartGame();
  const { elo: freeElo, matched, rating, ratingName } = useStrength();
  const bot = findBot(p.settings.bot);
  const elo = bot?.elo ?? freeElo;
  const aids = botAids(p.settings);
  const aided = Object.values(aids).some(Boolean);
  // Coach mode stops the game, so it starts off whenever there is a clock.
  const coach = coachChoice ?? (parseControl(p.settings.time) ? false : coachOn());
  const mode: Mode = aided || p.settings.botMode === 'custom' ? 'custom' : coach ? 'help' : 'rated';
  const swear = p.settings.swear !== false;
  // With swearing off the unhinged group is not offered; everything else stays.
  const offered = swear ? BOTS : BOTS.filter((b) => !isUnhinged(b));
  const used = [...new Set(offered.map((b) => b.style))].sort((a, b) => STYLES[a].label.localeCompare(STYLES[b].label));
  const shown = style === 'all' ? offered : offered.filter((b) => b.style === style);
  const ordinary = shown.filter((b) => !isUnhinged(b));
  const unhinged = shown.filter(isUnhinged).sort((a, b) => a.elo - b.elo);
  const mine = levelOf(rating.elo);
  const open = (level: string) => toggled[level] ?? (style !== 'all' || level === mine || (!!bot && level === levelOf(bot.elo)));

  const choose = (id: string) => void store.commit((tx) => { tx.profile.settings.bot = id; });
  const setMode = (m: Mode) => {
    setPicking(m === 'custom');
    if (m !== 'custom') setCoach(m === 'help');
    void store.commit((tx) => {
      const s = tx.profile.settings;
      s.botMode = m;
      // Coach mode is remembered as it is when a game starts: only where there is no clock.
      if (m !== 'custom' && !parseControl(s.time)) s.coach = (m === 'help') === (tx.profile.elo.play < 1200) ? null : m === 'help';
    });
  };
  const play = () => start({
    kind: 'bot', elo, ...(bot ? { bot: bot.id } : {}), colour: p.settings.playColour ?? 'random', coach, coachChoice,
    ...(opening ? { opening: openingStart(opening) } : {}),
  });

  const tile = (b: Bot) => {
    const r = p.botRecord?.[b.id];
    const chosen = p.settings.bot === b.id;
    return (
      <button type="button" key={b.id} class={`bot-tile${chosen ? ' chosen' : ''}`} aria-pressed={chosen} onClick={() => choose(b.id)}>
        <span class="face">
          <Avatar id={b.id} />
          {r && r.w > 0 && <i class="beaten" aria-label="Beaten"><Icon name="check" size={13} /></i>}
        </span>
        <b>{b.name}</b>
        <em>{b.elo}</em>
        {r && <small aria-label={`${r.w} won, ${r.d} drawn, ${r.l} lost`}>{r.w}W {r.d}D {r.l}L</small>}
      </button>
    );
  };

  return (
    <Page title="Bots" class="lobby bots" back={() => back(pick ? '/play/odds' : '/play')}>
      <section class="chosen-bot">
        <Avatar id={bot?.id ?? 'coach'} />
        <div>
          <h2>{bot?.name ?? PLAIN_BOT} <span>{eloText(elo)}</span></h2>
          {bot ? (
            <p class="bot-style"><b>{STYLES[bot.style].label}.</b> {isUnhinged(bot) && !swear ? '' : bot.blurb}</p>
          ) : (
            <input type="range" min={BOT_LEVELS[0]} max={BOT_LEVELS.at(-1)} step={100} value={elo} aria-label="Practice bot strength"
              onInput={(e) => setStrength(Number(e.currentTarget.value), matched)} />
          )}
          {elo > MEASURED_TO && <p class="muted small">Strength is an estimate.</p>}
        </div>
      </section>

      <div class="lobby-scroll">
        {unhinged.length > 0 && (
          <section class="unhinged">
            <h3>Unhinged</h3>
            <p>They swear, rant about the world and teach you chess.</p>
            <div class="bot-grid">{unhinged.map(tile)}</div>
          </section>
        )}
        <section>
          <h3>Near your {ratingName} rating of {rating.elo}</h3>
          <div class="bot-grid">
            <button type="button" class={`bot-tile${bot ? '' : ' chosen'}`} aria-pressed={!bot} onClick={() => choose('')}>
              <span class="face"><Avatar id="coach" /></span><b>Any level</b><em>{freeElo}</em>
            </button>
            {recommended(BOTS.filter((b) => !isUnhinged(b)), rating.elo).map(tile)}
          </div>
        </section>
        {!pick && <RepertoirePick value={opening} onChange={setOpening} />}
        <select class="style-filter" aria-label="Style" value={style} onChange={(e) => setStyle((kept = e.currentTarget.value as Style | 'all'))}>
          <option value="all">All {offered.length} opponents</option>
          {used.map((s) => <option key={s} value={s}>{STYLES[s].label}</option>)}
        </select>
        {byLevel(ordinary).map(([level, bots]) => (
          <section key={level}>
            <button type="button" class="group-head" aria-expanded={open(level)} onClick={() => { toggled[level] = !open(level); redraw((n) => n + 1); }}>
              <b>{level}</b><span>{bots.filter((b) => (p.botRecord?.[b.id]?.w ?? 0) > 0).length} of {bots.length} beaten</span>
              <Icon name="next" size={18} />
            </button>
            {open(level) && <div class="bot-grid">{bots.map(tile)}</div>}
          </section>
        ))}
        <p class="muted small">A style changes which of the good enough moves get played, not how strong the opponent is. Up to {MEASURED_TO} each one goes wrong about as often as real players with that rating. Above that the numbers are estimates.</p>
      </div>

      <div class="lobby-dock">
        {pick ? <Button variant="primary" block onClick={() => back('/play/odds')}>{`Choose ${bot?.name ?? PLAIN_BOT}`}</Button> : (
          <>
            <div class="dock-row">
              <ColourPick value={p.settings.playColour ?? 'random'} onChange={pickColour} />
              <TimeButton value={p.settings.time} onPick={(k) => { pickTime(k); setCoach(null); }} />
            </div>
            <div class="dock-row">
              <button type="button" class="time-button bot-options" aria-haspopup="dialog" onClick={() => setCustom(true)}>
                <Icon name="settings" size={20} /><b>Options</b>
              </button>
              <Button variant="primary" block onClick={play}>{aided || opening ? 'Play, unrated' : 'Play'}</Button>
            </div>
          </>
        )}
      </div>
      {custom && (
        <Sheet title="Options" onClose={() => setCustom(false)}>
          <Segmented label="Mode" value={picking ? 'custom' : mode} onChange={setMode} options={[['rated', 'Rated'], ['help', 'With help'], ['custom', 'Custom']]} />
          <p class="muted small">
            {aided ? 'Aids are on, so your rating stays as it is.'
              : opening ? 'A repertoire start is unrated.'
                : coach ? `Stops you after a big mistake. ${takebacksOf(p.settings).coach ? 'A takeback or hint' : 'A hint'} makes it unrated.` : 'No help. Counts for your rating.'}
          </p>
          {(picking || mode === 'custom') && <>
            <p class="muted small">Any board aid makes the game unrated. Stopping after mistakes does so only if you take a move back.</p>
            <HelpChips coach={coach} onCoach={setCoach} aids={aids} />
          </>}
          <Button variant="primary" onClick={() => setCustom(false)}>Done</Button>
        </Sheet>
      )}
      {asking}
    </Page>
  );
}
