import { QRCodeSVG } from "qrcode.react";
import {
  guessersOf,
  subjectOf,
  type Action,
  type GameState,
} from "./game/reducer";
import { useArrowNavigation, useGame } from "./hooks";
import { questionText, useHostRoom } from "./room";
import { Setup } from "./Setup";

function Join({ code }: { code: string }) {
  const url = `${location.origin}/?room=${code}`;
  return (
    <div className="row">
      <QRCodeSVG value={url} size={220} marginSize={2} />
      <p>
        Scan once to join, then enter your name
        <br />
        <small>{url}</small>
      </p>
    </div>
  );
}

function Lobby({
  state,
  dispatch,
  room,
}: Props & { room: ReturnType<typeof useHostRoom> }) {
  return (
    <>
      <h1>Join on your phones</h1>
      {room.online ? (
        <Join code={room.code} />
      ) : (
        <p>Connecting… you can also start now and use paper.</p>
      )}
      <ul className="scores">
        {state.players.map((p, i) => (
          <li key={p.id}>
            {p.name} {room.joined[i] ? "✔" : "…"}
          </li>
        ))}
      </ul>
      <button
        className="primary"
        autoFocus
        onClick={() => dispatch({ type: "begin" })}
      >
        {state.players.every((_, i) => room.joined[i])
          ? "Start questions"
          : "Start without everyone"}
      </button>
    </>
  );
}

type Props = { state: GameState; dispatch: (a: Action) => void };

function Scores({ state }: { state: GameState }) {
  const ranked = [...state.players].sort((a, b) => b.score - a.score);
  return (
    <ul className="scores">
      {ranked.map((p) => (
        <li key={p.id}>
          {p.name}: <strong>{p.score}</strong>
        </li>
      ))}
    </ul>
  );
}

function Round({
  state,
  dispatch,
  room,
}: Props & { room: ReturnType<typeof useHostRoom> }) {
  const subject = subjectOf(state);
  const guessers = guessersOf(state);
  const answering = state.phase === "answering";

  return (
    <>
      <p className="muted">
        Question {state.turn + 1} of {state.totalTurns} · All about{" "}
        <strong>{subject.name}</strong>
      </p>
      <h2>{questionText(state)}</h2>

      {answering ? (
        <>
          <p role="status">
            {state.answer
              ? `${subject.name}'s answer is in! Everyone else, say your guesses.`
              : state.usePhones
                ? `${subject.name}, check your phone!`
                : `${subject.name}, secretly write your answer.`}
          </p>
          {state.usePhones && (
            <small className="muted">
              Need to rejoin? {location.origin}/?room={room.code}
            </small>
          )}
          <div className="row">
            <button
              key="reveal"
              className="primary"
              autoFocus
              onClick={() => dispatch({ type: "reveal" })}
            >
              {state.answer ? "Reveal answer" : "Answered on paper"}
            </button>
            <button onClick={() => dispatch({ type: "skip" })}>
              Skip question
            </button>
          </div>
        </>
      ) : (
        <>
          {state.answer ? (
            <>
              <p className="answer">{state.answer}</p>
              <p>Who got it?</p>
            </>
          ) : (
            <p>
              Say your guesses, then {subject.name} reveals the answer. Who got
              it?
            </p>
          )}
          {guessers.map((p, i) => (
            <div className="row" key={p.id}>
              <span className="name">{p.name}</span>
              <button
                className={state.marks[p.id] === true ? "correct" : ""}
                aria-pressed={state.marks[p.id] === true}
                autoFocus={i === 0}
                onClick={() =>
                  dispatch({ type: "mark", playerId: p.id, correct: true })
                }
              >
                ✔ Correct
              </button>
              <button
                className={state.marks[p.id] === false ? "incorrect" : ""}
                aria-pressed={state.marks[p.id] === false}
                onClick={() =>
                  dispatch({ type: "mark", playerId: p.id, correct: false })
                }
              >
                ✘ Incorrect
              </button>
            </div>
          ))}
          <button
            className="primary"
            disabled={!guessers.every((p) => p.id in state.marks)}
            onClick={() => dispatch({ type: "next" })}
          >
            {state.turn + 1 === state.totalTurns
              ? "See results"
              : "Next question"}
          </button>
        </>
      )}

      <Scores state={state} />
      <button className="quiet" onClick={() => dispatch({ type: "end" })}>
        End game
      </button>
    </>
  );
}

function Results({ state, dispatch }: Props) {
  const best = Math.max(...state.players.map((p) => p.score));
  const winners = state.players
    .filter((p) => p.score === best)
    .map((p) => p.name);
  return (
    <>
      <h1>
        {winners.length > 1
          ? `It's a tie: ${winners.join(" & ")}!`
          : `${winners[0]} wins!`}
      </h1>
      <Scores state={state} />
      <button
        className="primary"
        autoFocus
        onClick={() => dispatch({ type: "reset" })}
      >
        Play again
      </button>
    </>
  );
}

export default function Game() {
  const [state, dispatch] = useGame();
  useArrowNavigation();
  const room = useHostRoom(state, dispatch);

  return (
    <main>
      {state.phase === "setup" && <Setup dispatch={dispatch} />}
      {state.phase === "lobby" && (
        <Lobby state={state} dispatch={dispatch} room={room} />
      )}
      {(state.phase === "answering" || state.phase === "marking") && (
        <Round state={state} dispatch={dispatch} room={room} />
      )}
      {state.phase === "finished" && (
        <Results state={state} dispatch={dispatch} />
      )}
    </main>
  );
}
