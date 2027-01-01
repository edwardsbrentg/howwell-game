import { guessersOf, subjectOf, type Action, type GameState } from './game/reducer'
import { useArrowNavigation, useGame } from './hooks'
import { Setup } from './Setup'

type Props = { state: GameState; dispatch: (a: Action) => void }

function Scores({ state }: { state: GameState }) {
  const ranked = [...state.players].sort((a, b) => b.score - a.score)
  return (
    <ul className="scores">
      {ranked.map((p) => (
        <li key={p.id}>
          {p.name}: <strong>{p.score}</strong>
        </li>
      ))}
    </ul>
  )
}

function Round({ state, dispatch }: Props) {
  const subject = subjectOf(state)
  const guessers = guessersOf(state)
  const answering = state.phase === 'answering'

  return (
    <>
      <p className="muted">
        Question {state.turn + 1} of {state.totalTurns} · All about <strong>{subject.name}</strong>
      </p>
      <h2>{state.deck[state.card].text.replaceAll('{name}', () => subject.name)}</h2>

      {answering ? (
        <>
          <p>{subject.name}, secretly write your answer. Everyone else, get ready to guess!</p>
          <div className="row">
            <button key="reveal" className="primary" autoFocus onClick={() => dispatch({ type: 'reveal' })}>
              Answer is written
            </button>
            <button onClick={() => dispatch({ type: 'skip' })}>Skip question</button>
          </div>
        </>
      ) : (
        <>
          <p>Say your guesses, then {subject.name} reveals the answer. Who got it?</p>
          {guessers.map((p, i) => (
            <div className="row" key={p.id}>
              <span className="name">{p.name}</span>
              <button
                className={state.marks[p.id] === true ? 'correct' : ''}
                aria-pressed={state.marks[p.id] === true}
                autoFocus={i === 0}
                onClick={() => dispatch({ type: 'mark', playerId: p.id, correct: true })}
              >
                ✔ Correct
              </button>
              <button
                className={state.marks[p.id] === false ? 'incorrect' : ''}
                aria-pressed={state.marks[p.id] === false}
                onClick={() => dispatch({ type: 'mark', playerId: p.id, correct: false })}
              >
                ✘ Incorrect
              </button>
            </div>
          ))}
          <button
            className="primary"
            disabled={!guessers.every((p) => p.id in state.marks)}
            onClick={() => dispatch({ type: 'next' })}
          >
            {state.turn + 1 === state.totalTurns ? 'See results' : 'Next question'}
          </button>
        </>
      )}

      <Scores state={state} />
      <button className="quiet" onClick={() => dispatch({ type: 'end' })}>
        End game
      </button>
    </>
  )
}

function Results({ state, dispatch }: Props) {
  const best = Math.max(...state.players.map((p) => p.score))
  const winners = state.players.filter((p) => p.score === best).map((p) => p.name)
  return (
    <>
      <h1>{winners.length > 1 ? `It's a tie: ${winners.join(' & ')}!` : `${winners[0]} wins!`}</h1>
      <Scores state={state} />
      <button className="primary" autoFocus onClick={() => dispatch({ type: 'reset' })}>
        Play again
      </button>
    </>
  )
}

export default function Game() {
  const [state, dispatch] = useGame()
  useArrowNavigation()

  return (
    <main>
      {state.phase === 'setup' && <Setup dispatch={dispatch} />}
      {(state.phase === 'answering' || state.phase === 'marking') && (
        <Round state={state} dispatch={dispatch} />
      )}
      {state.phase === 'finished' && <Results state={state} dispatch={dispatch} />}
    </main>
  )
}
