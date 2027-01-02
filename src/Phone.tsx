import { useEffect, useEffectEvent, useState, type FormEvent } from "react";
import { POLL_MS, randomString } from "./room";

interface View {
  gameId: string;
  players: string[];
  seat: number;
  turnKey: string;
  name: string;
  question: string;
  open: boolean;
}

export function Phone({ code }: { code: string }) {
  const [view, setView] = useState<View | null>(null);
  const [problem, setProblem] = useState("Connecting…");
  const [draft, setDraft] = useState({ turnKey: "", text: "" });
  const [sent, setSent] = useState({ turnKey: "", text: "" });
  const [error, setError] = useState("");
  const [device] = useState(() => {
    const id = localStorage.getItem("howwell.device") ?? randomString(16);
    localStorage.setItem("howwell.device", id);
    return id;
  });
  const [name, setName] = useState(
    () => localStorage.getItem("howwell.name") ?? "",
  );
  // Which player this phone is, for one particular game.
  const [mine, setMine] = useState<{ gameId: string; seat: number }>(() =>
    JSON.parse(localStorage.getItem(`howwell.seat.${code}`) ?? "null") ?? {
      gameId: "",
      seat: -1,
    },
  );
  const [editing, setEditing] = useState(false);
  const [full, setFull] = useState("");
  const gameId = view?.gameId;
  const seated = mine.gameId === gameId && mine.seat >= 0;

  const takeSeat = (game: string, seat: number) => {
    const next = { gameId: game, seat };
    localStorage.setItem(`howwell.seat.${code}`, JSON.stringify(next));
    setMine(next);
  };

  const join = async (game: string, playerName: string) => {
    try {
      const res = await fetch("/api/room", {
        method: "POST",
        body: JSON.stringify({ code, device, join: playerName }),
      });
      const data = await res.json();
      if (res.ok) {
        localStorage.setItem("howwell.name", playerName);
        takeSeat(game, data.seat);
        setEditing(false);
      } else if (res.status === 409) setFull(game);
      else setError(data.error);
    } catch {
      setError("Could not join. Try again.");
    }
  };

  // Rejoin automatically when the TV starts a new game.
  const rejoin = useEffectEvent((game: string) => {
    const saved = localStorage.getItem("howwell.name");
    if (saved && mine.gameId !== game) join(game, saved);
  });
  useEffect(() => {
    if (gameId) rejoin(gameId);
  }, [gameId]);

  useEffect(() => {
    let stopped = false;
    let timer: number | undefined;
    const poll = async () => {
      // Don't use up requests while the phone is locked or in the background.
      if (!document.hidden) {
        try {
          const res = await fetch(`/api/room?code=${encodeURIComponent(code)}`);
          const data = await res.json();
          if (stopped) return;
          setView(res.ok ? data : null);
          setProblem(res.ok ? "" : data.error);
        } catch {
          if (!stopped) setProblem("Connection lost. Retrying…");
        }
      }
      if (!stopped) timer = window.setTimeout(poll, POLL_MS);
    };
    poll();
    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, [code]);

  // All seats are taken: let a returning player pick themselves.
  if (view && !seated && full === view.gameId) {
    return (
      <main>
        <h1>Who are you?</h1>
        <p>Everyone has joined. Tap your name to reconnect.</p>
        {view.players.map((p, i) => (
          <button key={p} onClick={() => takeSeat(view.gameId, i)}>
            {p}
          </button>
        ))}
      </main>
    );
  }

  if (view?.players?.length && (!seated || editing)) {
    return (
      <main>
        <h1>What's your name?</h1>
        <form
          className="row"
          onSubmit={(e) => {
            e.preventDefault();
            setError("");
            join(view.gameId, name.trim());
          }}
        >
          <input
            type="text"
            maxLength={16}
            aria-label="Your name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <button className="primary" disabled={!name.trim()}>
            Join
          </button>
        </form>
        <p role="status">{error || problem}</p>
      </main>
    );
  }

  const me = seated ? view?.players[mine.seat] : undefined;

  if (!view?.open || view.seat !== mine.seat) {
    return (
      <main>
        <h1>{me ? `Hi ${me}!` : `Room ${code}`}</h1>
        <p>
          {problem ||
            (view?.open
              ? `${view.name} is answering. Get your guess ready!`
              : "Watch the TV. Your question will appear here on your turn.")}
        </p>
        {me && (
          <button className="quiet" onClick={() => setEditing(true)}>
            Change name
          </button>
        )}
      </main>
    );
  }

  const { turnKey } = view;
  const text = draft.turnKey === turnKey ? draft.text : "";

  const send = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      const res = await fetch("/api/room", {
        method: "POST",
        body: JSON.stringify({ code, turnKey, answer: text }),
      });
      if (res.ok) setSent({ turnKey, text });
      else setError((await res.json()).error);
    } catch {
      setError("Could not send. Try again.");
    }
  };

  return (
    <main>
      <p className="muted">Your turn, {me}. No peeking!</p>
      <h2>{view.question}</h2>
      <form className="row" onSubmit={send}>
        <input
          type="text"
          maxLength={200}
          aria-label="Your answer"
          placeholder="Your answer"
          autoComplete="off"
          value={text}
          onChange={(e) => setDraft({ turnKey, text: e.target.value })}
        />
        <button className="primary" disabled={!text.trim()}>
          Send to TV
        </button>
      </form>
      <p role="status">
        {error ||
          problem ||
          (sent.turnKey === turnKey &&
            `Sent: “${sent.text}”. You can change it until it's revealed.`)}
      </p>
    </main>
  );
}
