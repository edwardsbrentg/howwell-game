// Pure, serializable game logic with no React or browser APIs, so that it can
// later be driven by messages from players' phones.
import type { Question } from "./questions";

export interface Player {
  id: string;
  name: string;
  score: number;
}

export interface GameState {
  phase: "setup" | "lobby" | "answering" | "marking" | "finished";
  usePhones: boolean;
  players: Player[];
  deck: Question[];
  card: number;
  turn: number;
  totalTurns: number;
  /** playerId -> was their guess correct? */
  marks: Record<string, boolean>;
  gameId: string;
  /** Sent from the subject's phone; empty when using paper. */
  answer: string;
}

export type Action =
  | {
      type: "start";
      gameId: string;
      names: string[];
      deck: Question[];
      rounds: number;
      usePhones: boolean;
    }
  | { type: "begin" }
  | { type: "names"; names: (string | null)[] }
  | { type: "answer"; turnKey: string; text: string }
  | { type: "reveal" }
  | { type: "skip" }
  | { type: "mark"; playerId: string; correct: boolean }
  | { type: "next" }
  | { type: "end" }
  | { type: "reset" };

export const initialState: GameState = {
  phase: "setup",
  usePhones: false,
  players: [],
  deck: [],
  card: 0,
  turn: 0,
  totalTurns: 0,
  marks: {},
  gameId: "",
  answer: "",
};

/** Identifies the question on screen, so late answers can't land on another one. */
export const turnKeyOf = (s: GameState) => `${s.gameId}-${s.turn}-${s.card}`;
export const subjectOf = (s: GameState) => s.players[s.turn % s.players.length];
export const guessersOf = (s: GameState) =>
  s.players.filter((p) => p.id !== subjectOf(s).id);

export function reducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case "start":
      return {
        ...initialState,
        phase: action.usePhones ? "lobby" : "answering",
        usePhones: action.usePhones,
        players: action.names.map((name, i) => ({
          id: `p${i}`,
          name,
          score: 0,
        })),
        deck: action.deck,
        totalTurns: action.names.length * action.rounds,
        gameId: action.gameId,
      };
    case "begin":
      return state.phase === "lobby"
        ? { ...state, phase: "answering" }
        : state;
    case "names": {
      if (state.phase !== "lobby") return state;
      // Number duplicates so the scoreboard stays readable.
      const used: string[] = [];
      const players = state.players.map((p, i) => {
        const base = action.names[i] ?? `Player ${i + 1}`;
        let name = base;
        for (let k = 2; used.includes(name); k++) name = `${base} ${k}`;
        used.push(name);
        return { ...p, name };
      });
      return players.every((p, i) => p.name === state.players[i].name)
        ? state
        : { ...state, players };
    }
    case "answer":
      return state.phase === "answering" &&
        action.turnKey === turnKeyOf(state) &&
        action.text !== state.answer
        ? { ...state, answer: action.text }
        : state;
    case "reveal":
      return state.phase === "answering"
        ? { ...state, phase: "marking" }
        : state;
    case "skip":
      return state.phase === "answering"
        ? { ...state, card: (state.card + 1) % state.deck.length, answer: "" }
        : state;
    case "mark":
      return state.phase === "marking"
        ? {
            ...state,
            marks: { ...state.marks, [action.playerId]: action.correct },
          }
        : state;
    case "next": {
      if (state.phase !== "marking") return state;
      if (!guessersOf(state).every((p) => p.id in state.marks)) return state;
      const turn = state.turn + 1;
      return {
        ...state,
        phase: turn >= state.totalTurns ? "finished" : "answering",
        players: state.players.map((p) =>
          state.marks[p.id] ? { ...p, score: p.score + 1 } : p,
        ),
        card: (state.card + 1) % state.deck.length,
        turn,
        marks: {},
        answer: "",
      };
    }
    case "end":
      return { ...state, phase: "finished", marks: {} };
    case "reset":
      return initialState;
  }
}
