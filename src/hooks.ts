import { useEffect, useReducer } from 'react'
import { initialState, reducer, type GameState } from './game/reducer'

const GAME_KEY = 'howwell.game'
const SEEN_KEY = 'howwell.seen'

// Storage can be unavailable or corrupt on some TV browsers, so never throw.
function load<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null') ?? fallback
  } catch {
    return fallback
  }
}

function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // The game still works, it just won't survive a reload.
  }
}

export const loadSeen = () => load<string[]>(SEEN_KEY, [])

/** Game state that survives a page reload and remembers asked questions. */
export function useGame() {
  const [state, dispatch] = useReducer(reducer, initialState, (init) =>
    load<GameState>(GAME_KEY, init),
  )

  useEffect(() => {
    save(GAME_KEY, state)
    if (state.phase === 'answering') {
      const id = state.deck[state.card].id
      const seen = loadSeen().filter((s) => s !== id)
      // Keep only recent history so old questions eventually come back.
      save(SEEN_KEY, [...seen, id].slice(-80))
    }
  }, [state])

  return [state, dispatch] as const
}

/** Lets a TV remote's D-pad (arrow keys) move focus between controls. */
export function useArrowNavigation() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const step = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[e.key]
      if (!step) return
      const active = document.activeElement as HTMLElement
      const typing = active instanceof HTMLInputElement && active.type === 'text'
      if (typing && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) return

      const items = Array.from(document.querySelectorAll<HTMLElement>('button:not(:disabled), input'))
      const index = items.indexOf(active)
      const next = index < 0 ? 0 : (index + step + items.length) % items.length
      items[next]?.focus()
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}
