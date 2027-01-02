import { useEffect, useState } from "react";
import {
  subjectOf,
  turnKeyOf,
  type Action,
  type GameState,
} from "./game/reducer";

const ROOM_KEY = "howwell.room";
const LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const POLL_MS = 2000;

export const questionText = (s: GameState) =>
  s.deck[s.card].text.replaceAll("{name}", () => subjectOf(s).name);

export function randomString(length: number) {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(bytes, (b) => LETTERS[b % LETTERS.length]).join("");
}

function loadRoom(): { code: string; host: string } {
  try {
    const saved = JSON.parse(localStorage.getItem(ROOM_KEY) ?? "null");
    if (saved) return saved;
  } catch {
    // Fall through and make a new room.
  }
  const room = { code: randomString(5), host: randomString(32) };
  try {
    localStorage.setItem(ROOM_KEY, JSON.stringify(room));
  } catch {
    // The code will change on reload.
  }
  return room;
}

/** TV side: shares the current question and picks up the phone's answer. */
export function useHostRoom(state: GameState, dispatch: (a: Action) => void) {
  const [{ code, host }] = useState(loadRoom);
  const [online, setOnline] = useState(false);
  const [lobbyState, setLobbyState] = useState<{
    gameId: string;
    joined: (string | null)[];
  }>({ gameId: "", joined: [] });

  const { usePhones, gameId } = state;
  const lobby = state.phase === "lobby";
  // Joined into a string so the effect only reruns when the names change.
  const players = JSON.stringify(state.players.map((p) => p.name));
  const open = state.phase === "answering";
  const inRound = open || state.phase === "marking";
  const turnKey = turnKeyOf(state);
  const name = inRound ? subjectOf(state).name : "";
  const seat = inRound ? state.turn % state.players.length : -1;
  const question = inRound ? questionText(state) : "";

  useEffect(() => {
    if (!usePhones) return;
    let stopped = false;
    let timer: number | undefined;
    const sync = async () => {
      let ok = false;
      try {
        const res = await fetch("/api/room", {
          method: "PUT",
          body: JSON.stringify({
            code,
            host,
            gameId,
            players: JSON.parse(players),
            lobby,
            seat,
            turnKey,
            name,
            question,
            open,
          }),
        });
        if (res.ok) {
          const { answer, joined } = await res.json();
          ok = true;
          if (!stopped && lobby) {
            setLobbyState({ gameId, joined });
            dispatch({ type: "names", names: joined });
          }
          if (!stopped && answer)
            dispatch({ type: "answer", turnKey, text: answer });
        }
      } catch {
        // Offline: paper still works, and we retry below.
      }
      if (stopped) return;
      setOnline(ok);
      // Keep polling while waiting for an answer, or until the update gets through.
      if (lobby || open || !ok) timer = window.setTimeout(sync, POLL_MS);
    };
    sync();
    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, [
    usePhones,
    code,
    host,
    gameId,
    players,
    lobby,
    seat,
    turnKey,
    name,
    question,
    open,
    dispatch,
  ]);

  const joined = lobbyState.gameId === gameId ? lobbyState.joined : [];
  return { code, online, joined };
}
