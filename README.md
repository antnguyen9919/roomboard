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

## Pipeline

A pull request is checked; a merge to `main` is also deployed (`.github/workflows/pipeline.yml`).

| Job | What it does | Stops when |
| --- | --- | --- |
| Lint and types | ESLint, TypeScript | any error |
| Tests and coverage | Vitest | a test fails or coverage falls below 80 % |
| Build and scan image | builds one Docker image per commit, starts it, tests it, scans it with Trivy, then pushes it to GitHub's registry | the image doesn't answer correctly or a critical fix is missing |
| Deploy to staging | deploys the image by its digest, then runs a smoke test against the running app | the new version doesn't answer |
| Deploy to production | deploys the same digest after a manual approval | nobody approves, or the new version doesn't answer |

The workflow _Rollback_ puts an earlier image back into production. `scripts/smoke-test.sh` waits for the expected version and checks four requests. `scripts/kpis.sh antnguyen9919/roomboard` calculates the lead time from GitHub's records.

The environments `staging` and `production` each need the secret `DEPLOY_HOOK` and the variable `APP_URL`. The database is inside the container: a deployment resets the bookings.

The code of the app and the pipeline was written with Claude Code.
