# Project Context — pendataan-wp

> This file is the authoritative source of project-wide technical rules and decisions.
> All dev agents MUST load this file before implementing any story.

## Runtime & Package Manager

- **Runtime**: [Bun](https://bun.sh) — used for ALL JavaScript/TypeScript execution
- **Package Manager**: `bun` — NOT npm, NOT yarn, NOT pnpm
- **Scripts**: All `package.json` scripts use `bun run`, `bun test`, `bun x`, etc.
- **Workspaces**: Bun workspaces (`bun install` at root manages all packages)
- **Test Runner**: `bun test` (Bun's built-in test runner) — NOT vitest, NOT jest
- **Dev runner**: `bun --watch` or `bun run src/index.ts` — NOT tsx, NOT ts-node
- **Migration runner**: `bunx drizzle-kit` — NOT `npx drizzle-kit`
- **Makefile commands**: use `bun` equivalents everywhere

### Bun Commands Reference

| Old (npm/npx) | New (bun) |
|---|---|
| `npm install` | `bun install` |
| `npm run <script>` | `bun run <script>` |
| `npx <pkg>` | `bunx <pkg>` |
| `npx tsc --noEmit` | `bunx tsc --noEmit` |
| `npx drizzle-kit push` | `bunx drizzle-kit push` |
| `npx drizzle-kit generate` | `bunx drizzle-kit generate` |
| `npm test` | `bun test` |
| `tsx src/index.ts` | `bun run src/index.ts` |

## Stack

- **Backend**: TypeScript 5.x strict, Bun runtime, Fastify 4.x, Drizzle ORM 0.30+
- **Frontend**: React 18, Vite 5 (Vite still uses Node under the hood for build; Bun for scripts)
- **Database**: PostgreSQL 16 + PostGIS 3.x (Docker), `GEOGRAPHY(POINT, 4326)`
- **Auth**: JWT 15min access + refresh token (httpOnly cookie, 7 days)
- **Offline**: Dexie.js 3.x (IndexedDB), Workbox PWA
- **Testing**: `bun test` for all backend unit + integration tests

## Architecture Rules

- Domain-first monolith: `@core/` → `@domain/` → `@infrastructure/` → `@http/`
- No direct DB access from routes — repository pattern only
- ESLint `import/no-restricted-paths` boundary enforcement
- API response: `{ success: true, data, meta? }` | `{ success: false, error: { code, message } }`
- All UUIDs: `crypto.randomUUID()` — no external uuid package

## Monorepo Structure

```
pendataan-wp/
├── apps/
│   ├── api/          Fastify backend (Bun runtime)
│   └── web/          React PWA (Vite)
├── db/               Drizzle schema + migrations + seeds
├── docs/             Project knowledge
│   └── project-context.md  ← THIS FILE
├── packages/         Shared packages (if needed)
├── package.json      Bun workspaces root
├── bunfig.toml       Bun configuration
├── docker-compose.yml
└── Makefile
```

## bunfig.toml (root)

```toml
[install]
exact = true

[test]
coverage = true
```
