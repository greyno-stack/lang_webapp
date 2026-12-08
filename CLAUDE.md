# CLAUDE.md

Context for AI coding sessions on this repo. Read this first, then `SPEC.md`.

## Project

A Tagalog learning web app: users answer typed questions (Vocabulary and Translation),
earn XP, and level up through 6 CEFR levels (A1–C2), unlocking content as they go.
It's a resume project, and the main goal is **learning TypeScript across the full stack**
and **how to build software well with AI**.

**`SPEC.md` is the living plan.** It holds the product decisions, the numbered build
checklist (e.g. step 2.9) and what's done. Find the first unchecked step to see where we
are. When a decision is made, record it under that phase's "Decisions made" and tick off
finished steps. The "Next step" section at the bottom says what's next.

## How we work (hybrid workflow)

Each SPEC step goes through this loop, in small slices:

1. **Spec** (me, with AI help): the AI asks me the deciding questions (product choices
   with options and a recommendation), I decide, the AI drafts acceptance criteria from my
   answers, and I review and approve them.
2. **Plan** (AI proposes, I approve): files touched, approach, trade-offs, before any code.
3. **Tests** (AI drafts, I review): each test must fail if the behavior breaks.
4. **Implement** (AI): small, focused changes that follow the conventions below.
5. **Review** (me): I read the whole diff and ask about anything I can't explain.
6. **Ship** (me): checks pass, I write the commit message and commit.

### Writing acceptance criteria (step 1)

How the AI helps: first rewrite the step as an outcome in `SPEC.md` if it only names tools.
Then use the lenses below to find the open product decisions and ask me about them (a few
at a time, each with options, trade-offs and a recommendation). Don't decide them for me.
Draft the criteria from my answers, with "Out of scope" and any "Open questions", and
record the decisions under the phase's "Decisions made" once I approve.

The lenses (skip the ones that don't apply):

1. **Who and what**: who uses it (visitor, learner, admin, other code) and what they do
2. **Happy path**: when everything goes right, what exactly happens or appears
3. **Inputs**: what comes in (form fields, URL, body) and what's valid
4. **Failures**: bad input, not logged in, not found, already exists, server down
5. **States**: loading, empty and error, for anything that fetches data
6. **Boundaries**: zero, maximum, duplicates, casing, whitespace, refresh, back button
7. **Always-true rules**: security (no answers or hashes sent), conventions, limits
8. **Must keep working**: existing pages, tests and CI that this could break
9. **Connections**: what earlier steps provide and what later steps need from this one
10. **Out of scope**: what's tempting but belongs to a later step

Habits: walk through it as the user (1–3), then try to break it (4–6), then read the
neighboring steps and the phase's "Done when" (9–10). For every line, ask "how would I
check this?"; if no test, click-through or command could prove it, rewrite it.

Rules for the AI:

- **Genuinely new concepts** (a new library or pattern I haven't used yet): I write the
  first instance myself. Explain it, give hints, and label it **"Challenge: <task>"** with
  a goal and a way to check, not the answer. Give the answer only if I ask or I'm stuck.
- **Routine code** (patterns I've already written, boilerplate, config, more tests of a
  known kind): write it, then explain anything non-obvious.
- When I ask you to check my work, read the actual files and run the checks; explain
  problems rather than silently fixing them.
- Ask me review questions ("what breaks if…?") now and then.
- **I make my own git commits.** Don't commit or push unless I ask.
- Editing `SPEC.md`, `README.md` and this file is fine.
- My background: React Native and plain-JS Node/Express (with Prisma). Explain new
  concepts in plain language.

## I work on two machines

A Windows PC (`C:\dev\lang_app`) and a Mac. **GitHub is the only sync between them.**
Uncommitted work and gitignored files (`.env`, generated code, the database) stay on one
machine. At the start of a session, check `git status` and whether we're behind
`origin/main`, and remind me to pull or push. If a pull is blocked by local changes:
`git stash` / `git pull` / `git stash pop` to keep them, or `git restore <file>` when
they're confirmed redundant.

## Stack and layout

pnpm monorepo, ESM and strict TypeScript everywhere:

- `apps/api`: Express 5 (`node --watch --import tsx` in dev, tsup for build), Prisma 7 +
  PostgreSQL (driver adapter `@prisma/adapter-pg`, one shared client in `src/db.ts`)
- `apps/web`: React 19 + Vite (proxies `/api` to the API on port 3000)
- `packages/shared`: Zod schemas and inferred types used by both apps (raw `.ts`, no build)
- Auth: `bcryptjs` (cost 12), `jsonwebtoken` (HS256, 7 days) in an httpOnly `token` cookie,
  `cookie-parser`; code in `apps/api/src/auth/` (routes, password, token, middleware)
- Tests: Vitest (unit + route tests), Supertest against `createApp()`

Planned (not added yet): React Router, React Query, Tailwind, Playwright.

## Commands

From the repo root:

- `pnpm dev`: API (localhost:3000) and web (localhost:5173). Restart after editing `.env`
- `pnpm db:up` / `pnpm db:down`: start/stop Postgres in Docker (data is kept)
- `pnpm db:generate`, `pnpm db:migrate` (deploy), `pnpm db:seed`, `pnpm db:validate`
- `pnpm test`: all tests. **Needs Docker running** (route tests use the `lang_test` db)
- `pnpm check`: format check, lint, typecheck, build. **Before committing:**
  `pnpm check && pnpm test` (the same as CI)
- `pnpm format`: fix formatting

From `apps/api`: `pnpm exec prisma migrate dev` to create a migration after a schema change.

## Code conventions

- Relative imports end in `.js` (`'./token.js'`), including in TypeScript files.
- Request input: `schema.safeParse(req.body)` with a schema from `@app/shared`; 400 with
  `{ error, issues }` on failure. After parsing, use only `.data`, never `req.body` again.
- Response bodies are typed with the shared response type (`const response: LoginResponse`).
- Status codes: 400 bad input, 401 not logged in, 403 wrong role, 409 conflict (Prisma
  `P2002`, caught rather than checked first), 503 database down.
- Error responses send and then `return;` on a separate line.
- Protected routes: `requireAuth` (sets `req.user = { id, role }`), then
  `requireRole('ADMIN')` where needed. Guard `if (!req.user)` inside handlers.
- Only `catch` errors you have something specific to do with.
- Strict equality (`===` / `!==`); unused parameters are prefixed `_`.
- Tests: Vitest's `describe`/`it`/`expect`; check a test fails when the code is broken.

## Security rules

- **Never send question answers to the browser**; answers are checked on the server only.
- **Never return `passwordHash`.** Select `publicUserSelect`; when the hash is needed for a
  check, strip it with `const { passwordHash, ...publicUser } = user`. TypeScript does not
  catch extra fields on a variable, so route tests assert the hash is absent.
- Failed logins always return 401 `Invalid email or password` (no account enumeration).
- Secrets live only in `apps/api/.env` (gitignored); `.env.example` has placeholders.

## Gotchas

- **Prisma is pinned to `^7.10.1`.** Always install with an explicit version.
- **Don't run `prisma init`.** It adds AI-assistant folders we don't want.
- The Prisma client is generated into `apps/api/src/generated/prisma` (gitignored): run
  `pnpm db:generate` after cloning or changing the schema.
- `import 'dotenv/config'` must be the first import in `apps/api/src/index.ts`.
- `tsx watch` hangs on Windows under `pnpm --parallel`; the API uses `node --watch`.
- Emails: `z.string().trim().toLowerCase().pipe(z.email())`. `z.email().trim()` rejects
  padded input because the format check runs first.
- `z.object` strips unknown keys, so check raw response bodies in tests, not parsed ones.
- `noUncheckedIndexedAccess` is on: `arr[0]` is `T | undefined`.
- Route tests delete data: `src/test/database.ts` refuses any URL without "test" in it.
  Vitest sets its own `JWT_SECRET` and `DATABASE_URL`, so tests never read `.env`.
- On Windows, don't create files with PowerShell's `echo ... >` (UTF-16 breaks Prettier).
- Git's "LF will be replaced by CRLF" warnings on Windows are harmless.
