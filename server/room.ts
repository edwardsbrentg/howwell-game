// Relays answers from a phone to the TV. The TV (host) stays in charge of the game.
export interface Store {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  /** Sets only if the key is unused, so two phones can't take one seat. */
  add(key: string, value: string): Promise<boolean>;
}

interface Room {
  host: string;
  gameId: string;
  players: string[];
  seat: number;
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

  const seatKey = (gameId: string, seat: number) =>
    `seat:${code}:${gameId}:${seat}`;
  const readSeat = async (
    gameId: string,
    seat: number,
  ): Promise<{ device: string; name: string } | null> =>
    JSON.parse((await store.get(seatKey(gameId, seat))) ?? "null");

  // TV: publish the current question and collect the answer.
  if (request.method === "PUT") {
    const { host, gameId, players, lobby, turnKey, name, question, open } =
      body;
    const seat = Number(body.seat);
    if (
      !Number.isInteger(seat) ||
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
      seat,
      turnKey,
      name,
      question,
      open: open === true,
    };
    const value = JSON.stringify(next);
    if (value !== saved) await store.set(`room:${code}`, value);
    // Only look up who has joined while the TV is showing the lobby.
    const joined: (string | null)[] = [];
    if (lobby === true) {
      for (let i = 0; i < next.players.length; i++) {
        joined.push((await readSeat(gameId, i))?.name ?? null);
      }
    }
    return reply({ answer: await store.get(answerKey(turnKey)), joined });
  }

  if (!room) return reply({ error: "Room not found" }, 404);

  // Phone: send an answer. It can be changed until the TV reveals it.
  if (request.method === "POST") {
    const { turnKey, answer, join } = body;
    // Phone: take a seat, or rename the one it already has.
    if (join !== undefined) {
      const { device } = body;
      if (!isText(join, 16) || !join.trim() || !isText(device, 32) || !device)
        return reply({ error: "Bad request" }, 400);
      const value = JSON.stringify({ device, name: join.trim() });
      for (let i = 0; i < room.players.length; i++) {
        if ((await readSeat(room.gameId, i))?.device === device) {
          await store.set(seatKey(room.gameId, i), value);
          return reply({ seat: i });
        }
      }
      for (let i = 0; i < room.players.length; i++) {
        if (await store.add(seatKey(room.gameId, i), value))
          return reply({ seat: i });
      }
      return reply({ error: "Game is full" }, 409);
    }
    if (!isText(answer, 200) || !answer.trim())
      return reply({ error: "Bad request" }, 400);
    if (!room.open || turnKey !== room.turnKey)
      return reply({ error: "That question has closed" }, 409);
    await store.set(answerKey(room.turnKey), answer.trim());
    return reply({ ok: true });
  }

  // Phone: see the current question. Never includes the answer or host secret.
  const { gameId, players, seat, turnKey, name, question, open } = room;
  return reply({ gameId, players, seat, turnKey, name, question, open });
}
