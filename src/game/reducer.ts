// Pure, serializable game logic with no React or browser APIs, so that it can
// later be driven by messages from players' phones.
import type { Question } from './questions'

export interface Player {
  id: string
  name: string
  score: number
}

export interface GameState {
  phase: 'setup' | 'answering' | 'marking' | 'finished'
  players: Player[]
  deck: Question[]
  card: number
  turn: number
  totalTurns: number
  /** playerId -> was their guess correct? */
  marks: Record<string, boolean>
}

export type Action =
  | { type: 'start'; names: string[]; deck: Question[]; rounds: number }
  | { type: 'reveal' }
  | { type: 'skip' }
  | { type: 'mark'; playerId: string; correct: boolean }
  | { type: 'next' }
  | { type: 'end' }
  | { type: 'reset' }

export const initialState: GameState = {
  phase: 'setup',
  players: [],
  deck: [],
  card: 0,
  turn: 0,
  totalTurns: 0,
  marks: {},
}

export const subjectOf = (s: GameState) => s.players[s.turn % s.players.length]
export const guessersOf = (s: GameState) => s.players.filter((p) => p.id !== subjectOf(s).id)

export function reducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case 'start':
      return {
        ...initialState,
        phase: 'answering',
        players: action.names.map((name, i) => ({ id: `p${i}`, name, score: 0 })),
        deck: action.deck,
        totalTurns: action.names.length * action.rounds,
      }
    case 'reveal':
      return state.phase === 'answering' ? { ...state, phase: 'marking' } : state
    case 'skip':
      return state.phase === 'answering'
        ? { ...state, card: (state.card + 1) % state.deck.length }
        : state
    case 'mark':
      return state.phase === 'marking'
        ? { ...state, marks: { ...state.marks, [action.playerId]: action.correct } }
        : state
    case 'next': {
      if (state.phase !== 'marking') return state
      if (!guessersOf(state).every((p) => p.id in state.marks)) return state
      const turn = state.turn + 1
      return {
        ...state,
        phase: turn >= state.totalTurns ? 'finished' : 'answering',
        players: state.players.map((p) => (state.marks[p.id] ? { ...p, score: p.score + 1 } : p)),
        card: (state.card + 1) % state.deck.length,
        turn,
        marks: {},
      }
    }
    case 'end':
      return { ...state, phase: 'finished', marks: {} }
    case 'reset':
      return initialState
  }
}
