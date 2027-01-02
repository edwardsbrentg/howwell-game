import { useState } from "react";
import { buildDeck } from "./game/deck";
import type { Action } from "./game/reducer";
import { loadSeen } from "./hooks";

const MAX_PLAYERS = 8;

export function Setup({ dispatch }: { dispatch: (a: Action) => void }) {
  const [names, setNames] = useState(["", ""]);
  const [rounds, setRounds] = useState(5);
  const [usePhones, setUsePhones] = useState(true);

  const start = () => {
    // Phones identify players by name, so names must be unique.
    const unique: string[] = [];
    names.forEach((n, i) => {
      // With phones, these are placeholders until players join.
      const base = (!usePhones && n.trim()) || `Player ${i + 1}`;
      let name = base;
      for (let k = 2; unique.includes(name); k++) name = `${base} ${k}`;
      unique.push(name);
    });
    dispatch({
      type: "start",
      gameId: String(Date.now()),
      names: unique,
      deck: buildDeck(loadSeen()),
      rounds,
      usePhones,
    });
  };

  const choice = (selected: boolean, label: string, onClick: () => void) => (
    <button
      key={label}
      className={selected ? "selected" : ""}
      aria-pressed={selected}
      onClick={onClick}
    >
      {label}
    </button>
  );

  return (
    <>
      <h1>How Well Do We Know Each Other?</h1>
      {usePhones ? (
        <p>Players: {names.length} (enter names on your phones)</p>
      ) : (
        <div className="row">
          {names.map((name, i) => (
            <input
              key={i}
              type="text"
              maxLength={16}
              placeholder={`Player ${i + 1}`}
              aria-label={`Player ${i + 1} name`}
              value={name}
              onChange={(e) =>
                setNames(names.map((n, j) => (j === i ? e.target.value : n)))
              }
            />
          ))}
        </div>
      )}
      <div className="row">
        {names.length < MAX_PLAYERS && (
          <button onClick={() => setNames([...names, ""])}>+ Player</button>
        )}
        {names.length > 2 && (
          <button onClick={() => setNames(names.slice(0, -1))}>− Player</button>
        )}
      </div>
      <div className="row">
        <span>Answer on:</span>
        {choice(usePhones, "Phones", () => setUsePhones(true))}
        {choice(!usePhones, "Paper", () => setUsePhones(false))}
      </div>
      <div className="row">
        <span>Questions per player:</span>
        {[3, 5, 7].map((n) =>
          choice(rounds === n, String(n), () => setRounds(n)),
        )}
      </div>
      <div className="row">
        <span>Custom:</span>
        <button
          aria-label="Fewer questions"
          onClick={() => setRounds(Math.max(1, rounds - 1))}
        >
          −
        </button>
        <strong aria-live="polite">{rounds}</strong>
        <button
          aria-label="More questions"
          onClick={() => setRounds(Math.min(20, rounds + 1))}
        >
          +
        </button>
      </div>
      <button className="primary" autoFocus onClick={start}>
        Start game
      </button>
    </>
  );
}
