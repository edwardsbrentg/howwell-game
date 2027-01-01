import { useEffect, useState, type FormEvent } from "react";
import { POLL_MS } from "./room";

interface View {
  gameId: string;
  players: string[];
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
  const [me, setMe] = useState(
    () => sessionStorage.getItem(`howwell.me.${code}`) ?? "",
  );
  const gameId = view?.gameId;
  const known = view?.players?.includes(me) ?? false;

  const choose = (player: string) => {
    sessionStorage.setItem(`howwell.me.${code}`, player);
    setMe(player);
  };

  // Tell the TV who this phone is, and again whenever a new game starts.
  useEffect(() => {
    if (!known) return;
    fetch("/api/room", {
      method: "POST",
      body: JSON.stringify({ code, join: me }),
    }).catch(() => {});
  }, [code, me, gameId, known]);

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

  if (view?.players?.length && !known) {
    return (
      <main>
        <h1>Who are you?</h1>
        {view.players.map((p) => (
          <button key={p} onClick={() => choose(p)}>
            {p}
          </button>
        ))}
      </main>
    );
  }

  if (!view?.open || view.name !== me) {
    return (
      <main>
        <h1>{known ? `Hi ${me}!` : `Room ${code}`}</h1>
        <p>
          {problem ||
            (view?.open
              ? `${view.name} is answering. Get your guess ready!`
              : "Watch the TV. Your question will appear here on your turn.")}
        </p>
        {known && (
          <button className="quiet" onClick={() => choose("")}>
            Not {me}?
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
