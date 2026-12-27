declare module '#openings' {
  export interface OpeningLine { name: string; pgn: string }
  export interface Opening {
    id: string; name: string; side: 'white' | 'black'; level: number; tag: string;
    /** Black openings: the first move they answer. */
    vs?: 'e4' | 'd4' | 'other';
    blurb: string; plans: string[]; lines: OpeningLine[];
  }
  const openings: Opening[];
  export default openings;
}
declare module '#lessons' {
  export type Step =
    | { k: 'say'; text: string; fen: string; arrows?: string[] }
    | { k: 'move'; text: string; fen: string; best: string[]; hint: string; why: string }
    | { k: 'drill'; themes: string[]; n: number }
    | { k: 'play'; text: string; fen: string; goal: 'win' | 'draw' };
  export interface Lesson {
    level: number; id: string; title: string; mins: number; steps: Step[];
    course?: string;
    /** Extra practice: not needed to finish a roadmap stage. */
    extra?: boolean;
  }
  export interface Course { id: string; name: string; blurb: string }
  export const courses: Course[];
  const lessons: Lesson[];
  export default lessons;
}
declare module '#endgames' {
  export interface Endgame {
    id: string; level: number; title: string; idea: string; tip: string; fen: string;
    goal: 'win' | 'draw'; maxMoves: number;
    group?: string; extra?: boolean;
    /** The method: what a won or held position looks like, the steps in order and the usual slip. */
    aim?: string; steps?: string[]; slip?: string;
  }
  const endgames: Endgame[];
  export default endgames;
}
declare module '#games' {
  export interface ModelGame {
    id: string; level: number; title: string; white: string; black: string; year: number; result: string;
    side: 'white' | 'black'; idea: string; lessons: string[]; pgn: string;
    extra?: boolean;
    /** Where it was played, the closing sentence and the list heading it sits under. */
    place?: string; remember?: string; theme?: string;
  }
  export const themeNames: string[];
  const games: ModelGame[];
  export default games;
}

declare module '#bots' {
  export type Style = 'attacker' | 'trader' | 'solid' | 'gambit' | 'endgame' | 'positional' | 'trapper' | 'wild' | 'counter'
    | 'defender' | 'pawnstorm' | 'knights' | 'bishops' | 'queen' | 'rush' | 'balanced';
  export interface Bot {
    id: string; name: string; elo: number; style: Style;
    /** Section heading in the picker. */
    group: string;
    blurb: string;
    /** Ids in content/openings. */
    openings: { white: string[]; black: string[] };
    /** Said once: at the start, after the bot wins and after it loses. */
    lines: { start: string; win: string; lose: string };
  }
  const bots: Bot[];
  export default bots;
}
declare module '#bites' {
  export interface OpeningBites {
    units?: { title: string; goal: string; line: number | string; plies: [number, number] }[];
    quizzes?: { fen: string; ask: string; options: string[]; answer: number; why: string }[];
    punish?: { fen: string; ask: string; best: string[]; before?: string; hint?: string; why: string }[];
    targets?: { fen: string; ask: string; squares: string[]; why: string }[];
    setup?: { fen: string; pieces: { piece: string; to: string }[]; why: string };
  }
  const bites: Record<string, OpeningBites>;
  export default bites;
}
declare module '#patterns' {
  export interface Pattern {
    id: string; name: string; level: number; idea: string; fen: string;
    /** First moves that solve it. */
    best: string[];
    /** The whole forced line, replies included. */
    line: string[];
    why: string; themes?: string[];
    /** Which pieces do what and how it arises, then what to look for a move or two earlier. */
    how?: string; spot?: string[];
  }
  const patterns: Pattern[];
  export default patterns;
}
declare module '#glossary' {
  export interface Term { term: string; meaning: string; see?: string[]; link?: string }
  const terms: Term[];
  export default terms;
}
