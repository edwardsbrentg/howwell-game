// Vercel function, backed by Upstash Redis through its REST API.
import { handle, type Store } from "../server/room.js";

const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
const token =
  process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
const TTL_SECONDS = 6 * 60 * 60;

async function redis(command: (string | number)[]): Promise<string | null> {
  const res = await fetch(url!, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(command),
  });
  if (!res.ok) throw new Error(`Redis error ${res.status}`);
  return ((await res.json()) as { result: string | null }).result;
}

const store: Store = {
  get: (key) => redis(["GET", key]),
  set: async (key, value) => {
    await redis(["SET", key, value, "EX", TTL_SECONDS]);
  },
  add: async (key, value) =>
    (await redis(["SET", key, value, "EX", TTL_SECONDS, "NX"])) === "OK",
};

const route = async (request: Request) =>
  url && token
    ? handle(request, store)
    : Response.json({ error: "Redis is not configured" }, { status: 503 });

export { route as GET, route as POST, route as PUT };
