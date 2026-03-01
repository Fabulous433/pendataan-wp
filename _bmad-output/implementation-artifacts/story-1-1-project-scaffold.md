# Story 1.1: Project Scaffold & Development Environment

Status: complete

## Story

As a **developer**,
I want a working monorepo with Docker Compose, PostgreSQL+PostGIS, and TypeScript configured,
So that the team can start development with a consistent, reproducible local environment.

## Acceptance Criteria

1. `docker compose up -d` → PostgreSQL 16 + PostGIS 3.x on port 5432, `pg_isready` passes
2. `make db-migrate` → Drizzle Kit initial migration applies with zero errors
3. `SELECT postgis_version()` returns PostGIS 3.x active
4. `GET /health` → `{ success: true, data: { status: "ok", version: "x.x.x" } }` HTTP 200
5. `bunx tsc --noEmit` in `apps/api` and `apps/web` → zero type errors

## Tasks / Subtasks

- [x] Task 1: Monorepo root setup (AC: 1,2,3,4,5)
  - [x] 1.1 Create root `package.json` with Bun workspaces (`apps/*`, `db`, `packages/*`) + `bunfig.toml`
  - [x] 1.2 Create root `tsconfig.base.json` with strict mode settings
  - [x] 1.3 Create root `.env.example` with all required variables
  - [x] 1.4 Create root `.gitignore`
  - [x] 1.5 Create `docker-compose.yml` with `postgis/postgis:16-3.4-alpine` service
  - [x] 1.6 Create `Makefile` with all required targets

- [x] Task 2: API app scaffold — `apps/api` (AC: 4,5)
  - [x] 2.1 Create `apps/api/package.json` with Fastify 4.x, TypeScript, Drizzle ORM deps
  - [x] 2.2 Create `apps/api/tsconfig.json` extending base, with path aliases `@core/`, `@domain/`, `@infrastructure/`, `@http/`
  - [x] 2.3 Create `apps/api/src/index.ts` — Fastify server entry point
  - [x] 2.4 Create `apps/api/src/http/routes/health.route.ts` — `GET /health`
  - [x] 2.5 Create `apps/api/.eslintrc.cjs` with `import/no-restricted-paths` boundary enforcement

- [x] Task 3: Web app scaffold — `apps/web` (AC: 5)
  - [x] 3.1 Create `apps/web/package.json` with React 18, Vite 5, TypeScript deps
  - [x] 3.2 Create `apps/web/tsconfig.json` extending base
  - [x] 3.3 Create `apps/web/vite.config.ts`
  - [x] 3.4 Create `apps/web/src/main.tsx` and `apps/web/src/App.tsx` stubs
  - [x] 3.5 Create `apps/web/index.html`

- [x] Task 4: Database migration scaffold — `db/` (AC: 2,3)
  - [x] 4.1 Create `db/package.json` with `drizzle-kit` and `drizzle-orm`
  - [x] 4.2 Create `db/drizzle.config.ts`
  - [x] 4.3 Create `apps/api/src/infrastructure/db/schema/index.ts` (placeholder — full schema in Story 1.2)
  - [x] 4.4 Create initial migration file via `drizzle-kit generate`

- [x] Task 5: Integration test — health endpoint (AC: 4)
  - [x] 5.1 Create `apps/api/src/http/routes/__tests__/health.test.ts`
  - [x] 5.2 Run test — must pass

## Dev Notes

### Architecture
- Domain-first monolith: `@core/` (shared types), `@domain/` (business logic), `@infrastructure/` (DB/external), `@http/` (Fastify routes)
- ESLint boundary: `import/no-restricted-paths` — `@http/` cannot import `@domain/` directly (must go via service injection)
- API response shape: `{ success: true, data: T, meta?: M }` | `{ success: false, error: { code: string, message: string } }`
- All UUIDs: `crypto.randomUUID()` — no `uuid` package needed

### Key Dependencies (apps/api)
```
fastify@^4.x
@fastify/cors
@fastify/cookie
drizzle-orm
postgres (pg driver for Drizzle)
zod
jsonwebtoken
@types/jsonwebtoken
bcryptjs
@types/bcryptjs
typescript@^5.x
```
_Note: NO tsx, NO vitest, NO npx — Bun is the runtime AND test runner._

### Key Dependencies (apps/web)
```
react@^18.x
react-dom@^18.x
vite@^5.x
@vitejs/plugin-react
typescript@^5.x
```
_Vite build uses Node; Bun runs scripts — no npm/npx anywhere._

### Path Aliases (tsconfig + eslint must both be configured)
```
@core/     → apps/api/src/core/
@domain/   → apps/api/src/domain/
@infrastructure/ → apps/api/src/infrastructure/
@http/     → apps/api/src/http/
```

### Makefile targets
```
db-up        docker compose up -d
db-down      docker compose down
db-reset     docker compose down -v && docker compose up -d
db-shell     docker exec -it pendataan-wp-db psql -U postgres -d pendataan_wp
db-migrate   cd db && bunx drizzle-kit push
db-seed      cd db && bun run seeds/index.ts
db-test-postgis  docker exec pendataan-wp-db psql -U postgres -d pendataan_wp -c "SELECT postgis_version();"
```

### Testing
- `bun test` (Bun built-in test runner) for all API unit + integration tests
- `apps/api/src/http/routes/__tests__/health.test.ts` uses Fastify `inject()` + `import { test, expect } from 'bun:test'`
- Run with: `bun test` inside `apps/api/`

### References
- [Source: _bmad-output/planning-artifacts/epics.md#Story 1.1]
- [Source: _bmad-output/planning-artifacts/architecture.md]

## Dev Agent Record

### Agent Model Used
Claude Sonnet 4.6 (GitHub Copilot)

### Debug Log References

### Completion Notes List

### File List
