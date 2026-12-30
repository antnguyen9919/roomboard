# RoomBoard

Books meeting rooms by the hour. A room can't be booked twice at the same time.

A small prototype for the case study in _DevOps and Continuous Delivery_ (IU). The company in the case study is fictional.

## Run it

You need [Node.js](https://nodejs.org) 24 and [pnpm](https://pnpm.io) 12.

```bash
pnpm install
pnpm build
pnpm start    # http://localhost:3000
```

`pnpm test`, `pnpm lint` and `pnpm typecheck` check the code. Stack: React, Hono, SQLite, TypeScript, Vitest.

The code was written with Claude Code.
