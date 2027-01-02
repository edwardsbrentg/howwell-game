import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { handle, type Store } from "./server/room.js";

// Runs /api/room during `npm run dev`, keeping rooms in memory instead of Redis.
function devRoomApi(): Plugin {
  const data = new Map<string, string>();
  const store: Store = {
    get: async (key) => data.get(key) ?? null,
    set: async (key, value) => void data.set(key, value),
    add: async (key, value) => !data.has(key) && !!data.set(key, value),
  };
  return {
    name: "dev-room-api",
    configureServer(server) {
      server.middlewares.use("/api/room", async (req, res) => {
        const chunks: Buffer[] = [];
        for await (const chunk of req) chunks.push(chunk);
        const request = new Request(
          new URL(req.url ?? "/", "http://localhost"),
          {
            method: req.method,
            body: chunks.length ? Buffer.concat(chunks).toString() : undefined,
          },
        );
        const response = await handle(request, store);
        res.writeHead(response.status, { "Content-Type": "application/json" });
        res.end(await response.text());
      });
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), devRoomApi()],
});
