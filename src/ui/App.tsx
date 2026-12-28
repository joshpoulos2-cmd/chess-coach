import { useEffect, useState } from 'preact/hooks';
import { preloadLook } from './piece';
import { registerSW } from 'virtual:pwa-register';
import { mayUpdate } from '../core/updates';
import { go, store, useStore } from '../app';
import { autoImport } from '../core/autoImport';
import { today } from '../core/record';
import { askToKeep, copier, latestCopy, snapshots, type Copy } from '../core/snapshots';
import { configureFeedback, listenForUnlock } from '../core/sound';
import { About } from '../screens/About';
import { BoardLab } from '../screens/BoardLab';
import { CardDetail, Cards } from '../screens/Cards';
import { DailyCalendar } from '../screens/DailyCalendar';
import { Bots } from '../screens/Bots';
import { Coach } from '../screens/Coach';
import { Analysis } from '../screens/Analysis';
import { Endgame } from '../screens/Endgame';
import { Friend } from '../screens/Friend';
import { FriendGame } from '../screens/FriendGame';
import { Game } from '../screens/Game';
import { GameDefaults } from '../screens/GameDefaults';
import { Import } from '../screens/Import';
import { Insights } from '../screens/Insights';
import { Learn } from '../screens/Learn';
import { libraryScreen } from '../screens/libraryRoutes';
import { Library } from '../screens/Library';
import { Coords, Daily, Streak } from '../screens/Practice';
import { Lesson } from '../screens/Lesson';
import { Model } from '../screens/Model';
import { InstallHint, Onboarding } from '../screens/Onboarding';
import { Opening } from '../screens/Opening';
import { OpeningTrain } from '../screens/OpeningTrain';
import { PathScreen, UnitScreen } from '../screens/Path';
import { Play } from '../screens/Play';
import { PracticeRoute } from '../screens/PracticeHub';
import { PuzzleHistory } from '../screens/PuzzleHistory';
import { PuzzleStats } from '../screens/PuzzleStats';
import { Puzzles } from '../screens/Puzzles';
import { Ratings } from '../screens/Ratings';
import { Review } from '../screens/Review';
import { RoadmapScreen } from '../screens/Roadmap';
import { StepGame } from '../screens/StepGame';
import { StepTest } from '../screens/StepTest';
import { Rush } from '../screens/Rush';
import { Backup, Settings } from '../screens/Settings';
import { Odds } from '../screens/Odds';
import { Milestones } from '../screens/Milestones';
import { Stats } from '../screens/Stats';
import { StudyRoute } from '../screens/StudyRoute';
import { DrillScreen, TrackScreen } from '../screens/Track';
import '../styles/studies.css';
import { Sets } from '../screens/Sets';
import { Theme } from '../screens/Theme';
import { Today } from '../screens/Today';
import { Together } from '../screens/Together';
import { Train } from '../screens/Train';
import { You } from '../screens/You';
import { CoachTip } from './CoachTip';
import { readFriend } from '../core/friendStore';
import { Button, Sheet } from './common';
import { Recover } from './Recover';
import { applyTextSize } from './textSize';
import { Icon, type IconName } from './icons';

const TABS: [string, string, IconName][] = [
  ['home', 'Home', 'home'], ['puzzles', 'Puzzles', 'puzzle'], ['learn', 'Learn', 'learn'], ['play', 'Play', 'play'], ['more', 'More', 'menu'],
];
/** Addresses from before the tabs were renamed. */
const OLD: Record<string, string> = { today: 'home', you: 'more' };

const readRoute = () => location.hash.slice(2).split('/').filter(Boolean).map(decodeURIComponent);

function useRoute() {
  const [route, setRoute] = useState(readRoute);
  useEffect(() => {
    const on = () => setRoute(readRoute());
    addEventListener('hashchange', on);
    // A screen may have redirected while first rendering, before we were listening.
    on();
    return () => removeEventListener('hashchange', on);
  }, []);
  return route;
}

/** A new screen starts VoiceOver at its heading, unless something on it has taken focus. */
function useHeadingFocus(route: string) {
  useEffect(() => {
    if (document.activeElement && document.activeElement !== document.body) return;
    const h = document.querySelector<HTMLElement>('main h1');
    if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
  }, [route]);
}

/** Counts time while you are actively training. */
function useTrainingTime(training: boolean) {
  useEffect(() => {
    if (!training) return;
    let touched = Date.now();
    const touch = () => { touched = Date.now(); };
    addEventListener('pointerdown', touch);
    const t = setInterval(() => {
      if (document.visibilityState === 'visible' && Date.now() - touched < 120_000)
        void store.commit((tx) => { today(tx.profile).sec += 15; });
    }, 15_000);
    return () => { removeEventListener('pointerdown', touch); clearInterval(t); };
  }, [training]);
}

function useTheme() {
  const { theme, board, pieces, sound, haptics, textSize } = store.data.profile.settings;
  useEffect(() => {
    const media = matchMedia('(prefers-color-scheme: light)');
    const apply = () => {
      const light = theme === 'light' || (theme === 'system' && media.matches);
      document.documentElement.dataset.theme = light ? 'light' : 'dark';
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', light ? '#f4f4ee' : '#161814');
    };
    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [theme]);
  useEffect(() => { document.documentElement.dataset.board = board; }, [board]);
  useEffect(() => { document.documentElement.dataset.pieces = pieces; preloadLook(pieces); }, [pieces]);
  useEffect(() => configureFeedback(sound, haptics), [sound, haptics]);
  // The phone's text size can be changed while the app is in the background.
  useEffect(() => {
    const apply = () => { if (!document.hidden) applyTextSize(textSize); };
    apply();
    document.addEventListener('visibilitychange', apply);
    return () => document.removeEventListener('visibilitychange', apply);
  }, [textSize]);
}

function needsInstall() {
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const standalone = (navigator as { standalone?: boolean }).standalone || matchMedia('(display-mode: standalone)').matches;
  return ios && !standalone;
}

function screen(route: string[]) {
  const [a, b, c, d] = route;
  switch (a) {
    case 'puzzles':
      if (b === 'train') return <Train key={c ?? 'mixed'} theme={c} />;
      if (b === 'rush') return <Rush />;
      if (b === 'streak') return <Streak />;
      if (b === 'daily') return c === 'calendar' ? <DailyCalendar /> : <Daily key={c ?? 'today'} date={c} />;
      if (b === 'coords') return <Coords />;
      if (b === 'sets') return <Sets />;
      if (b === 'history') return <PuzzleHistory />;
      if (b === 'stats') return <PuzzleStats />;
      if (b === 'theme') return <Theme key={route.join('/')} theme={c ?? ''} how={d} />;
      return <Puzzles />;
    case 'review': return <Review />;
    case 'cards': return b ? <CardDetail key={b} id={b} /> : <Cards />;
    case 'practice': return <PracticeRoute key={b} id={b ?? ''} />;
    case 'learn': return <Learn tab={b ?? ''} />;
    case 'track': return <TrackScreen key={b} id={b ?? ''} show={c} />;
    case 'drill': return <DrillScreen key={route.join('/')} id={b ?? ''} check={c === 'check'} again={c === 'again'} />;
    case 'lesson': return <Lesson id={b ?? ''} />;
    case 'endgame': return <Endgame key={b} id={b ?? ''} />;
    case 'model': return <Model key={b} id={b ?? ''} />;
    case 'opening':
      if (c === 'learn') return <OpeningTrain key="learn" id={b!} line={Number(d ?? 0)} />;
      if (c === 'practise') return <OpeningTrain key="practise" id={b!} line={null} focus={d === undefined ? undefined : Number(d)} />;
      return <Opening id={b ?? ''} />;
    case 'path': return <PathScreen key={b} id={b ?? ''} />;
    case 'unit': return <UnitScreen key={route.join('/')} id={b ?? ''} n={Number(c ?? 0)} check={d === 'check'} again={d === 'again'} />;
    case 'play': return b === 'together' ? <Together key={c} playing={c === 'game'} /> : b === 'bots' ? <Bots pick={c === 'pick'} /> : b === 'coach' ? <Coach /> : b === 'odds' ? <Odds /> : <Play />;
    case 'studies': return <StudyRoute study={b} chapter={c} mode={d} />;
    case 'roadmap': return <RoadmapScreen />;
    case 'step': return c === 'game' ? <StepGame key={`${b}${d ?? ''}`} to={Number(b)} calm={d === 'calm'} /> : <StepTest key={b} to={Number(b)} />;
    case 'game': return <Game />;
    case 'friend': return b === 'play' ? <FriendGame /> : <Friend key={b} code={b} secret={c} />;
    case 'analysis': return <Analysis key={b} id={b ?? ''} />;
    case 'import': return <Import />;
    case 'board': return <BoardLab key={route.join('/')} args={route.slice(1)} />;
    case 'you': return <You />;
    case 'ratings': return <Ratings />;
    case 'more': return b === 'stats' ? <Stats /> : b === 'milestones' ? <Milestones /> : <You />;
    case 'games': return <Library />;
    case 'insights': return <Insights />;
    case 'settings': return b === 'games' ? <GameDefaults /> : <Settings />;
    case 'backup': return <Backup />;
    case 'about': return <About />;
    default: return libraryScreen(route) ?? <Today />;
  }
}

export function App() {
  useStore();
  const route = useRoute();
  const [update, setUpdate] = useState<(() => void) | null>(null);
  const p = store.data.profile;
  useTheme();
  useHeadingFocus(route.join('/'));
  // With the progress gone, or unreadable, the newest copy is offered before anything else. null: there is none.
  const [copy, setCopy] = useState<Copy | null>();
  const gone = store.unread || !p.onboarded;
  useEffect(() => {
    if (gone) latestCopy(snapshots()).then(setCopy, () => setCopy(null));
  }, [gone]);
  useTrainingTime((route[0] === 'cards' && route.length > 1) || ['puzzles', 'review', 'lesson', 'endgame', 'model', 'opening', 'unit', 'drill', 'step', 'game', 'analysis', 'studies', 'pattern', 'patterns', 'practice'].includes(route[0] ?? '') && route.length > (route[0] === 'puzzles' ? 1 : 0));

  // Copies to go back to are made without asking; when online, look for new games.
  useEffect(() => {
    if (!p.onboarded) return;
    void askToKeep();
    const copies = copier(store, snapshots());
    const away = () => {
      if (!store.elsewhere && !store.unread) copies.away().catch(() => {});
    };
    const check = async () => {
      if (document.visibilityState === 'hidden') return away();
      if (store.error) return;
      // Coming back after another copy was in use, what is in memory here is old.
      await store.check();
      if (store.elsewhere) return;
      copies.opened().catch(() => {});
      autoImport(store).catch(() => {});
    };
    check();
    document.addEventListener('visibilitychange', check);
    addEventListener('online', check);
    addEventListener('pagehide', away);
    return () => {
      document.removeEventListener('visibilitychange', check);
      removeEventListener('online', check);
      removeEventListener('pagehide', away);
    };
  }, [p.onboarded]);

  useEffect(() => {
    const stopListening = listenForUnlock();
    // A Home Screen app may stay open for weeks without loading the page again, so ask for a new version on return.
    let registration: ServiceWorkerRegistration | undefined;
    let asked = Date.now();
    const look = () => {
      if (document.hidden || !navigator.onLine || Date.now() - asked < 30 * 60_000) return;
      asked = Date.now();
      registration?.update().catch(() => {});
    };
    document.addEventListener('visibilitychange', look);
    // A new version goes in by itself when the app is opened, or returned to, on one of the main screens.
    // Anywhere else, or once something has been touched, it waits for the button.
    let ready: (() => void) | undefined;
    let touched = false;
    const touch = () => { touched = true; };
    addEventListener('pointerdown', touch, { capture: true });
    const install = () => {
      if (!ready || store.elsewhere || document.hidden || touched || !mayUpdate(location.hash, sessionStorage.getItem('updated'), Date.now())) return;
      sessionStorage.setItem('updated', String(Date.now()));
      ready();
    };
    const back = () => { if (!document.hidden) { touched = false; install(); } };
    document.addEventListener('visibilitychange', back);
    // iOS can leave the whole app pushed up after the keyboard has gone.
    const settle = () => setTimeout(() => { if (!document.activeElement?.matches('input, textarea')) scrollTo(0, 0); }, 100);
    addEventListener('focusout', settle);
    if (import.meta.env.PROD) {
      const apply = registerSW({
        immediate: true,
        // Loading again takes over from the copy in use, so one that has been left behind stays as it is.
        onNeedReload: () => {
          if (store.elsewhere) return;
          // What is still being written lands first, unless the database has stopped answering.
          void Promise.race([store.flush(), new Promise((r) => setTimeout(r, 2000))]).then(() => location.reload());
        },
        onNeedRefresh: () => {
          ready = () => void apply(true);
          setUpdate(() => ready!);
          install();
        },
        // The browser does not always look for a new version by itself, so ask at every start.
        onRegisteredSW: (_, r) => { registration = r; r?.update().catch(() => {}); },
      });
    }
    return () => {
      stopListening();
      document.removeEventListener('visibilitychange', look);
      document.removeEventListener('visibilitychange', back);
      removeEventListener('pointerdown', touch, { capture: true });
      removeEventListener('focusout', settle);
    };
  }, []);

  const first = route[0] ?? 'home';
  const tab = OLD[first] ?? first;
  const isTab = route.length === 0 || TABS.some(([id]) => id === tab && (route.length === 1 || tab === 'learn'));
  const banner = store.error && (
    <div class="banner error" role="alert"><p>{store.error}</p><Button variant="ghost" onClick={() => location.reload()}>Reload</Button></div>
  );
  // Nothing else is shown, so that nothing here can be done and then lost. Loading again reads what is stored.
  if (store.elsewhere) return (
    <Sheet title="Chess Coach is open somewhere else" onClose={() => {}}>
      <p>Your progress is being saved there, so nothing more is saved from here.</p>
      <Button variant="primary" block onClick={() => location.reload()}>Use it here</Button>
    </Sheet>
  );
  // Nothing could be read: do not greet them as someone new.
  if (store.unread) return <>{banner}{copy && <Recover copy={copy} />}</>;

  // A friend who followed an invitation plays first. Setting up can wait until they look around.
  const guest = route[0] === 'friend' || (route[0] === 'analysis' && !!route[1]?.startsWith('friend-'));
  if (!p.onboarded && !guest) {
    if (copy !== null) return <>{banner}{copy && <Recover copy={copy} onFresh={() => setCopy(null)} />}</>;
    if (needsInstall() && !p.installDismissed)
      return <>{banner}<InstallHint onClose={() => void store.commit((tx) => { tx.profile.installDismissed = true; })} /></>;
    // Someone who was invited and wandered off mid-game needs the way back.
    const game = readFriend();
    return <>{banner}{game?.game && !game.game.end && (
      <div class="friend-back" role="status"><Button variant="primary" block onClick={() => go('/friend/play')}>Back to your game with {game.them!.name}</Button></div>
    )}<Onboarding /></>;
  }
  return (
    <>
      {banner}
      {screen(route)}
      {p.onboarded && route.length <= 1 && (tab === 'home' || tab === 'puzzles' || tab === 'play') && <CoachTip tab={tab} />}
      {isTab && (
        <nav class="tabbar">
          {TABS.map(([id, label, icon]) => (
            <button type="button" key={id} class={tab === id ? 'on' : ''} aria-current={tab === id ? 'page' : undefined} onClick={() => go(`/${id}`)}>
              <Icon name={icon} size={24} />{label}
            </button>
          ))}
        </nav>
      )}
      {update && isTab && (
        <div class="toast" role="status">
          <span>New version ready</span>
          <Button variant="ghost" onClick={() => setUpdate(null)}>Later</Button>
          <Button variant="primary" onClick={update}>Update</Button>
        </div>
      )}
    </>
  );
}
