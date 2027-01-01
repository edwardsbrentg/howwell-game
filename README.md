# How Well Do We Know Each Other?

    npm install
    npm run dev      # local play
    npm run build    # production build in dist/

## Deploy on Vercel
Push to GitHub, then import the repository at vercel.com/new. The Vite preset is detected automatically.

## Adding phone answers later
- `src/game/reducer.ts` holds all game rules; state and actions are plain JSON.
- The TV stays the host and owns the state. Phones send messages through a hosted realtime service (e.g. Supabase Realtime or Ably).
- Add a `submitAnswer` action and an `answers` map, plus a join screen for phones with a room code.
