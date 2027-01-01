// Relays answers from a phone to the TV. The TV (host) stays in charge of the game.
export interface Store {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
}

interface Room {
  host: string;
  gameId: string;
  players: string[];
  turnKey: string;
  name: string;
  question: string;
  open: boolean;
}

const reply = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });

const isText = (v: unknown, max: number): v is string =>
  typeof v === "string" && v.length <= max;

export async function handle(
  request: Request,
  store: Store,
): Promise<Response> {
  const body = (
    request.method === "GET"
      ? Object.fromEntries(new URL(request.url).searchParams)
      : ((await request.json().catch(() => null)) ?? {})
  ) as Record<string, unknown>;

  const { code } = body;
  if (!isText(code, 5) || !/^[A-Z2-9]{5}$/.test(code))
    return reply({ error: "Bad room code" }, 400);

  const saved = await store.get(`room:${code}`);
  const room: Room | null = saved ? JSON.parse(saved) : null;
  const answerKey = (turnKey: string) => `answer:${code}:${turnKey}`;

  const joinKey = (gameId: string, player: string) =>
    `joined:${code}:${gameId}:${player}`;

  // TV: publish the current question and collect the answer.
  if (request.method === "PUT") {
    const { host, gameId, players, lobby, turnKey, name, question, open } =
      body;
    if (
      !isText(gameId, 32) ||
      !Array.isArray(players) ||
      players.length > 8 ||
      !players.every((p) => isText(p, 32)) ||
      !isText(host, 64) ||
      !host ||
      !isText(turnKey, 64) ||
      !isText(name, 32) ||
      !isText(question, 300)
    ) {
      return reply({ error: "Bad request" }, 400);
    }
    if (room && room.host !== host) return reply({ error: "Room in use" }, 403);
    const next: Room = {
      host,
      gameId,
      players,
      turnKey,
      name,
      question,
      open: open === true,
    };
    const value = JSON.stringify(next);
    if (value !== saved) await store.set(`room:${code}`, value);
    // Only look up who has joined while the TV is showing the lobby.
    const joined: string[] = [];
    if (lobby === true) {
      for (const p of next.players) {
        if (await store.get(joinKey(gameId, p))) joined.push(p);
      }
    }
    return reply({ answer: await store.get(answerKey(turnKey)), joined });
  }

  if (!room) return reply({ error: "Room not found" }, 404);

  // Phone: send an answer. It can be changed until the TV reveals it.
  if (request.method === "POST") {
    const { turnKey, answer, join } = body;
    // Phone: claim a player name.
    if (join !== undefined) {
      if (!isText(join, 32) || !room.players.includes(join))
        return reply({ error: "Unknown player" }, 400);
      await store.set(joinKey(room.gameId, join), "1");
      return reply({ ok: true });
    }
    if (!isText(answer, 200) || !answer.trim())
      return reply({ error: "Bad request" }, 400);
    if (!room.open || turnKey !== room.turnKey)
      return reply({ error: "That question has closed" }, 409);
    await store.set(answerKey(room.turnKey), answer.trim());
    return reply({ ok: true });
  }

  // Phone: see the current question. Never includes the answer or host secret.
  const { gameId, players, turnKey, name, question, open } = room;
  return reply({ gameId, players, turnKey, name, question, open });
}
