# How Well Do We Know Each Other?

    npm install
    npm run dev      # local play
    npm run build    # production build in dist/

## Deploy on Vercel
Push to GitHub, then import the repository at vercel.com/new. The Vite preset is detected automatically.

## Phone answers
The TV shows a QR code; the person being asked answers on their phone. `api/room.ts` relays it using Redis.

On Vercel: add an Upstash Redis database from the Storage tab, connect it to this project, then redeploy.

Locally: `npm run dev -- --host`, and open the Network address on the TV so the QR code works on phones.
