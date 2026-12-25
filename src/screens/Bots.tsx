import { useState } from 'preact/hooks';
import { back, store, useStore } from '../app';
import { isUnhinged, linesOf } from '../core/banter';
import { BOT_LEVELS } from '../core/bot';
import { PLAIN_BOT, BOTS, eloText, findBot, recommended, STYLES, type Bot, type Style } from '../core/bots';
import { parseControl } from '../core/clock';
import { byLevel, levelOf } from '../core/levels';
import { describeRating } from '../core/rating';
import { Avatar } from '../ui/Avatar';
import { Button, Page, Segmented, Sheet } from '../ui/common';
import { Icon } from '../ui/icons';
import {
  coachOn, ColourPick, HelpChips, matchText, openingStart, pickColour, pickTime, RepertoirePick, setStrength, TimeButton,
  useStartGame, useStrength,
} from '../ui/setup';
import '../styles/banter.css';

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
  const [opening, setOpening] = useState('');
  const { start, asking } = useStartGame();
  const { elo: freeElo, matched, rating, ratingName } = useStrength();
  const bot = findBot(p.settings.bot);
  const elo = bot?.elo ?? freeElo;
  const aids = p.settings.aids;
  const aided = Object.values(aids).some(Boolean);
  // Coach mode stops the game, so it starts off whenever there is a clock.
  const coach = coachChoice ?? (parseControl(p.settings.time) ? false : coachOn());
  const mode: Mode = aided ? 'custom' : coach ? 'help' : 'rated';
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
    if (m === 'custom') return setCustom(true);
    setCoach(m === 'help');
    void store.commit((tx) => { tx.profile.settings.aids = { bar: false, suggest: false, threats: false, feedback: false }; });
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
  const record = bot && p.botRecord?.[bot.id];

  return (
    <Page title="Bots" class="lobby bots" back={() => back(pick ? '/play/odds' : '/play')}>
      <section class="chosen-bot">
        <Avatar id={bot?.id ?? 'coach'} />
        <div>
          <h2>{bot?.name ?? PLAIN_BOT} <span>{eloText(elo)}</span></h2>
          {bot ? (
            <>
              <p class="bot-style"><b>{STYLES[bot.style].label}.</b> {isUnhinged(bot) && !swear ? '' : bot.blurb}</p>
              <p class="bubble">{linesOf(bot, swear)!.start}</p>
              {record && <p class="bot-record">You: {record.w} won, {record.d} drawn, {record.l} lost</p>}
            </>
          ) : (
            <>
              <p class="bot-style">Any strength, with no particular habits. {matchText(elo, matched)}.</p>
              <input type="range" min={BOT_LEVELS[0]} max={BOT_LEVELS.at(-1)} step={100} value={elo} aria-label="Opponent Elo"
                onInput={(e) => setStrength(Number(e.currentTarget.value), matched)} />
            </>
          )}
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
          <h3>Near your {ratingName} rating of {describeRating(rating)}</h3>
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
        <p class="muted small">A style changes which of the good enough moves get played, not how strong the opponent is. Above 2400 opponents are near full strength here, so their numbers are rough.</p>
      </div>

      <div class="lobby-dock">
        {pick ? <Button variant="primary" block onClick={() => back('/play/odds')}>{`Choose ${bot?.name ?? PLAIN_BOT}`}</Button> : (
          <>
            <div class="dock-row">
              <ColourPick value={p.settings.playColour ?? 'random'} onChange={pickColour} />
              <TimeButton value={p.settings.time} onPick={(k) => { pickTime(k); setCoach(null); }} />
            </div>
            <Segmented label="Mode" value={mode} onChange={setMode} options={[['rated', 'Rated'], ['help', 'With help'], ['custom', 'Custom']]} />
            <Button variant="primary" block onClick={play}>{aided || opening ? 'Play, unrated' : 'Play'}</Button>
            <p class="dock-note">
              {aided ? 'Aids are on, so your rating stays as it is.'
                : opening ? 'A repertoire start is unrated.'
                  : coach ? 'Stops you after a big mistake. A takeback or hint makes it unrated.' : 'No help. Counts for your rating.'}
            </p>
          </>
        )}
      </div>
      {custom && (
        <Sheet title="Custom help" onClose={() => setCustom(false)}>
          <p class="muted">Any board aid makes the game unrated. Stopping after mistakes does so only if you take a move back.</p>
          <HelpChips coach={coach} onCoach={setCoach} aids={aids} />
          <Button variant="primary" onClick={() => setCustom(false)}>Done</Button>
        </Sheet>
      )}
      {asking}
    </Page>
  );
}
