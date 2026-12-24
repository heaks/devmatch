# DevMatch — SPEC

A learning project: a dating app for developers.
The NestJS backend runs **raw SQL queries** against PostgreSQL. A Next.js frontend talks to that API.

**Goals:** practice SQL (schema design, constraints, JOINs, aggregates, transactions, indexes, migrations)
and connect Nest and Next in a monorepo.

Legend: ✅ done · ⬜ to do · ❓ needs a decision (see "Open questions")

---

## 1. Target architecture

```
devmatch/
├── api/                    NestJS (port 3001)
│   ├── .env.example        PORT, DATABASE_URL, DATABASE_URL_TEST
│   ├── db/
│   │   ├── migrations/     *.sql: up/down migrations (dbmate)
│   │   └── seed.sql        sample data
│   └── src/
│       ├── database/       DatabaseModule: pg Pool as a provider
│       ├── profiles/
│       └── matches/
├── web/                    Next.js App Router + Tailwind (port 3000)
├── docker-compose.yml      postgres:18 on host port 5433 (+ devmatch_test)
├── docker/postgres/init/   first-start SQL (creates the test database)
├── package.json            npm workspaces, top-level dev/test scripts
└── SPEC.md
```

```
Browser ──► Next.js (3000) ──server-side fetch / Server Actions──► NestJS (3001) ──SQL (pg)──► PostgreSQL (5432)
                └── rewrites /api/* ─────────────────────────────────┘ (only for browser-side fetch)
```

Key decisions:
- **Database access:** `pg` (node-postgres), no ORM. Every query is written by hand. Parameters are always passed as `$1, $2…` placeholders to prevent SQL injection. ✅ decided
- **Migrations:** `dbmate` with plain `.sql` files (`-- migrate:up` / `-- migrate:down`). ✅ decided
- **The database enforces invariants:** UNIQUE, CHECK and FK constraints do the checking. Services don't run a "does it already exist?" SELECT first. Instead they catch the Postgres error and map it to an HTTP status: `23505` → 409, `23503` → 404.
- **Next calls Nest from the server** (Server Components and Server Actions), so CORS isn't needed.
- **Frontend types are generated from OpenAPI** (`@nestjs/swagger` → `openapi-typescript`).

---

## 2. Phases

### Phase 0. Current state ✅

- ✅ NestJS 12 (ESM, `"type": "module"`), vitest, oxlint, prettier
- ✅ `ProfilesModule`: CRUD via `GET/POST/PUT/DELETE /profiles`, `ParseUUIDPipe`, DTOs with `class-validator`
- ✅ `MatchesModule`: `GET /matches?profileId=`, `GET /matches/:id`, `POST /matches`, `DELETE /matches/:id`. Errors: matching a profile with itself (400), unknown profile (404), already matched (409)
- ✅ Global `ValidationPipe`. `routeConflictPolicy` demo with an intentional shadow on `/profiles/random`
- ✅ Placeholder `ProfilesGuard`, curl scripts in `scripts/`
- ✅ Git repository initialized
- ⚠️ Data is stored in memory and lost on restart
- ⚠️ Tests are the generated defaults and partly outdated

### Phase 1. Restructure into a monorepo ✅

1. ✅ Move the Nest files into `api/` (src, test, scripts, configs, package.json); the package is renamed `@devmatch/api`
2. ✅ Root `package.json` with `"workspaces": ["api"]` and `dev`, `build`, `test`, `test:e2e`, `lint`, `format` scripts that delegate to `api`. One `package-lock.json` at the root, with dependency versions unchanged
   - `"web"` joins `workspaces` in Phase 7, and `dev` then runs both through `concurrently`
   - `db:*` scripts come in Phases 2–3
3. ✅ Nest listens on `PORT=3001` (curl scripts updated)
4. ✅ Verified after the move: `build`, `lint` (only pre-existing unused-import warnings), `test`, `test:e2e`, and `npm run dev` → `GET /profiles` on 3001 returns 200

### Phase 2. PostgreSQL and the connection ✅

1. ✅ `docker-compose.yml`: `postgres:18` image, a data volume and a healthcheck. Host port **5433**, because 5432 is often taken by other projects. `docker/postgres/init/01-create-test-db.sql` creates `devmatch_test` on first start; `devmatch` comes from `POSTGRES_DB`
2. ✅ `api/.env.example` (tracked) → `api/.env` (gitignored): `PORT`, `DATABASE_URL`, `DATABASE_URL_TEST`
3. ✅ `@nestjs/config` + `src/config/env.validation.ts` (class-validator): a bad or missing env stops startup and lists every problem. `main.ts` reads `PORT` through `ConfigService` and calls `enableShutdownHooks()`
4. ✅ `DatabaseModule` (`@Global`):
   - `PG_POOL` provider (Symbol token) → `new Pool({ connectionString, max: 10, connectionTimeoutMillis: 5000 })`
   - `DatabaseService.query<T>(sql, params)` and `transaction(fn)`: BEGIN / COMMIT / ROLLBACK on one client; if ROLLBACK itself fails, the client is destroyed instead of being returned to the pool
   - `pool.on('error')` listener, so an idle connection dropped by a Postgres restart doesn't crash the process
   - `onModuleDestroy` → `pool.end()`
   - unit tests for commit / rollback / failed rollback (`database.service.spec.ts`)
5. ✅ `GET /health` runs `SELECT 1`: 200 `{ status: 'ok', database: 'up' }`, or 503 when Postgres is down. Verified live: up → stop container → 503 → start → 200
6. ✅ Root scripts: `db:up` (waits for healthy), `db:down`, `db:psql`, `db:psql:test`. psql runs inside the container, so no local install is needed

### Phase 3. Schema, migrations, seed ⬜

1. ⬜ Install `dbmate` as an api devDependency and point it at `api/db/migrations`
2. ⬜ Migration `profiles`:
   ```sql
   CREATE TABLE profiles (
     id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
     name        varchar(100) NOT NULL CHECK (char_length(name) >= 3),
     description text NOT NULL DEFAULT '',
     created_at  timestamptz NOT NULL DEFAULT now(),
     updated_at  timestamptz NOT NULL DEFAULT now()
   );
   ```
3. ⬜ Migration `matches`. Each pair is stored in sorted order, so the database itself catches duplicates:
   ```sql
   CREATE TABLE matches (
     id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
     profile_a_id  uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
     profile_b_id  uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
     created_at    timestamptz NOT NULL DEFAULT now(),
     CHECK (profile_a_id < profile_b_id),          -- also forbids matching with yourself
     UNIQUE (profile_a_id, profile_b_id)
   );
   CREATE INDEX matches_profile_b_idx ON matches (profile_b_id);
   ```
   Self-check: why does `profile_b_id` need its own index while `profile_a_id` doesn't?
4. ⬜ Keep `updated_at` current, either with a trigger or with an explicit `SET updated_at = now()` in each UPDATE. Decide when we get there; both are worth trying
5. ⬜ `seed.sql`: the current 3 profiles plus about 20 more, and a few matches (`INSERT … SELECT`, `generate_series`)
6. ⬜ `db:reset` script: drop → migrate → seed

### Phase 4. Rewrite the services with SQL ⬜

The external API contract stays the same for now.

1. ⬜ `ProfilesService`:
   - `findAll` → `SELECT … ORDER BY created_at`
   - `findOne` → `SELECT … WHERE id = $1` (0 rows → 404)
   - `create` → `INSERT … RETURNING *`
   - `update` → `UPDATE … SET … WHERE id = $1 RETURNING *` (0 rows → 404)
   - `remove` → `DELETE … WHERE id = $1` (`rowCount = 0` → 404); the profile's matches are deleted by the cascade
2. ⬜ Row mapping from `snake_case` to `camelCase`, either in SQL (`AS "createdAt"`) or with a mapper function
3. ⬜ `MatchesService`:
   - `create`: sort the pair, then `INSERT`. Map errors: `23505` → 409, `23503` → 404, `23514` (CHECK) → 400
   - `findAll(profileId)` → `WHERE profile_a_id = $1 OR profile_b_id = $1`
   - the response keeps its current shape: `{ id, profileIds: [a, b], createdAt }`
4. ⬜ A global exception filter for `pg` errors, so each service doesn't need its own try/catch
5. ⬜ `UpdateProfileDto` → `PartialType(CreateProfileDto)`, plus `PATCH /profiles/:id` that builds its `SET` clause dynamically while keeping every value parameterized
6. ⬜ Remove the in-memory arrays and update the curl scripts

### Phase 5. Tests ⬜

1. ⬜ e2e tests against the real `devmatch_test` database: run migrations once before the suite, and `TRUNCATE … RESTART IDENTITY CASCADE` before each test
2. ⬜ Scenarios: profile CRUD, 404 / 400 / 409 for matches, cascade delete
3. ⬜ Remove the outdated default tests (`AppController` / "Hello World")

### Phase 6. OpenAPI ⬜

1. ⬜ `@nestjs/swagger`: Swagger UI at `/docs`, JSON spec at `/docs-json`
2. ⬜ Response classes (`ProfileResponse`, `MatchResponse`) so the spec also describes response types, not only requests
3. ⬜ In `web`, a `gen:api` script → `openapi-typescript http://localhost:3001/docs-json -o lib/api/schema.d.ts`

### Phase 7. Next.js frontend (MVP) ⬜

1. ⬜ `create-next-app` in `web/` (TypeScript, App Router, ESLint, Tailwind CSS, no component library)
2. ⬜ `web/.env.local`: `API_URL=http://localhost:3001`; `rewrites` for `/api/*` in `next.config.ts`
3. ⬜ `lib/api/client.ts`: `openapi-fetch` with the types from Phase 6; `cache: 'no-store'` for data that changes
4. ⬜ Pages:
   - `/`: profile list (cards)
   - `/profiles/[id]`: the profile, its matches, and a "Match" button that lets you pick another profile
   - `/profiles/new`, `/profiles/[id]/edit`: forms (Server Actions + `useActionState`, showing Nest's validation errors)
   - profile deletion with a confirmation step
5. ⬜ `revalidatePath` after mutations; `loading.tsx` / `error.tsx` / `not-found.tsx`

### Phase 8. More SQL: growing the domain ⬜ ❓Q1

This phase is where most of the SQL practice happens. Each feature goes all the way through: migration → SQL → endpoint → UI.

| # | Feature | SQL practiced |
|---|---------|---------------|
| 8.1 | Pagination and sorting: `GET /profiles?limit=&offset=`, then cursor-based | `LIMIT/OFFSET` vs keyset pagination, `count(*) OVER ()` |
| 8.2 | Search on name/description: `?q=` | `ILIKE`, then `pg_trgm` + a GIN index, `EXPLAIN ANALYZE` before and after |
| 8.3 | Skills: `skills` and `profile_skills` tables (M:N), filter with `?skill=typescript` | junction table, `JOIN`, `array_agg` / `json_agg`, `EXISTS` |
| 8.4 | Likes: a `likes(from_id, to_id)` table. A mutual like automatically creates a match. The direct `POST /matches` stays as well | self-join, transactions, `INSERT … ON CONFLICT DO NOTHING`, conditional INSERT |
| 8.5 | Recommendations ("who to like"): profiles with the most shared skills, excluding ones already liked | `GROUP BY` + `HAVING`, `NOT EXISTS`, CTEs (`WITH`), `ORDER BY count DESC` |
| 8.6 | A profile's matches with the other person's details: `GET /profiles/:id/matches` | `CASE` to pick the other side of the pair, `JOIN` |
| 8.7 | Stats: `GET /stats` with top skills, most popular profiles, matches per day | aggregates, `date_trunc`, window functions (`rank()`) |
| 8.8 | (optional) Messages within a match | FK to match, time-based pagination, `LATERAL` for "latest message" |

### Phase 9. Polish ⬜

1. ⬜ README with run instructions (`npm i` → `npm run db:up` → `npm run db:reset` → `npm run dev`)
2. ⬜ (optional) Auth: `users` / `sessions` tables, password hashing (argon2/bcrypt), an httpOnly cookie via Next rewrites, and a real `ProfilesGuard` (you can only delete your own profile) ❓Q2
3. ⬜ (optional) Dockerfiles for api/web and a full `docker compose up`

---

## 3. Decisions

| # | Topic | Decision |
|---|-------|----------|
| D1 | Database access | Raw `pg`, no ORM. The goal is SQL practice. Kysely might come later as a comparison. |
| D2 | Migrations | `dbmate`, plain `.sql` files with up/down sections. |
| D3 | How matches are created | Likes with mutual match (8.4). The direct `POST /matches` stays. |
| D4 | Frontend styling | Tailwind CSS, no component library. |
| D5 | Version control | Git repository initialized. Commits only happen when explicitly requested. |

## 4. Open questions

| # | Question | Recommendation |
|---|----------|----------------|
| Q1 | Scope of Phase 8: all of it or a selection? | Go through 8.1 → 8.7 in order. 8.8 is optional. |
| Q2 | Auth now or later? | Later (Phase 9), once the core flow works. |
