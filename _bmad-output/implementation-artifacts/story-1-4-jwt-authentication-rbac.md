# Story 1.4: JWT Authentication & RBAC

Status: complete

## Story

As a **user (all roles)**,
I want to log in with my credentials and receive a JWT token,
So that I can access the API according to my assigned role and wilayah.

## Acceptance Criteria

1. `POST /api/v1/auth/login` with valid credentials → `accessToken` (15min JWT) in body + `refresh_token` httpOnly cookie (7 days)
2. Protected endpoint called with valid `Authorization: Bearer <token>` → proceeds, `request.user.id/role/wilayahIds` accessible
3. Expired or missing access token → `{ success: false, error: { code: "UNAUTHORIZED" } }` HTTP 401
4. PETUGAS_LAPANGAN assigned only to `35.78.01` calls endpoint scoped to `35.99.01` → HTTP 403 FORBIDDEN
5. `POST /api/v1/auth/refresh` with valid cookie → new `accessToken` returned

## Tasks / Subtasks

- [x] Task 1: User Repository
  - [x] 1.1 Create `apps/api/src/infrastructure/db/repositories/user.repository.drizzle.ts` — `findByEmail`, `findById`, `getWilayahAssignments`

- [x] Task 2: Auth Service (Domain)
  - [x] 2.1 Create `apps/api/src/domain/auth/auth.service.ts` — `login()`, `refreshTokens()`, `verifyAccessToken()`
  - [x] 2.2 Create `apps/api/src/domain/auth/__tests__/auth.service.test.ts`

- [x] Task 3: Auth Fastify Plugin
  - [x] 3.1 Create `apps/api/src/http/plugins/auth.plugin.ts` — `authenticate` preHandler, `request.user` decorator, `assertWilayahScope()` helper

- [x] Task 4: Auth Routes
  - [x] 4.1 Create `apps/api/src/http/routes/auth.route.ts` — POST /api/v1/auth/login, POST /api/v1/auth/refresh
  - [x] 4.2 Create `apps/api/src/http/routes/__tests__/auth.test.ts`

- [x] Task 5: Wire up in server entry
  - [x] 5.1 Update `apps/api/src/index.ts` — register `@fastify/cookie` + authRoute

## Dev Notes

### Token Design
- **Access token**: JWT HS256, 15min — payload `{ sub: userId, email, role, wilayahIds: string[] }`
- **Refresh token**: JWT HS256, 7 days — payload `{ sub: userId }` — set as `Set-Cookie: refresh_token=<token>; HttpOnly; Path=/api/v1/auth/refresh; SameSite=Strict`
- Signing secrets: `JWT_SECRET`, `JWT_REFRESH_SECRET` (from `.env`)

### Response Shape
```json
{ "success": true, "data": { "accessToken": "eyJ..." } }
```

### Auth Plugin
- Decorator on `FastifyRequest`: `user: { id: string; email: string; role: UserRole; wilayahIds: string[] }`
- `authenticate` preHandler: extracts Bearer, verifies JWT, populates `request.user`
- `assertWilayahScope(request, kodeWilayah)` — throws 403 if `role !== SUPERADMIN && role !== ADMIN_BAPENDA && !wilayahIds.includes(kodeWilayah)`

### RBAC Decision Matrix
| Role | Wilayah Scoped? |
|---|---|
| SUPERADMIN | No (all access) |
| ADMIN_BAPENDA | No (all access within kode_daerah) |
| SUPERVISOR | No (read-only scope, enforced per story) |
| PETUGAS_LAPANGAN | Yes — only assigned kodeWilayah |
| OPERATOR_INTEGRASI | No — only DJP endpoints |

### Key Libraries (already in package.json)
- `jsonwebtoken@^9.0.2` — `jwt.sign`, `jwt.verify`
- `bcryptjs@^2.4.3` — `bcrypt.compare`
- `@fastify/cookie@^9.3.1` — cookie parsing/setting

### Test Strategy
- Auth service tests: mock the user repository, test login/refresh/verify logic in isolation (no DB)
- Route tests: start real server on port 3092, test full HTTP flow (DB required for full path, but use a stub user for unit tests)

## Dev Agent Record

### Agent Model Used
Claude Sonnet 4.6 (GitHub Copilot)

### Completion Notes List

- All 5 tasks complete
- `user.repository.drizzle.ts` — `findUserByEmail`, `findUserById`, `getUserWilayahIds` using Drizzle ORM
- `auth.service.ts` — factory pattern `createAuthService(repo, config)` for testability; singleton exported for runtime use; `AuthError` class with typed `code`
- `auth.plugin.ts` — Fastify plugin adding `authenticate` preHandler decorator + `assertWilayahScope()` helper; module augmentation for `request.user` and `app.authenticate`
- `auth.route.ts` — POST /api/v1/auth/login + POST /api/v1/auth/refresh with full Zod validation and cookie handling
- `index.ts` — registers `@fastify/cookie`, `authPlugin`, `authRoute`
- Test results: 12/12 auth service (no DB) + 8/8 route tests = 20 new tests pass
- 0 TypeScript errors (`bunx tsc --noEmit`)
- 4 schema.test.ts failures are pre-existing (require running DB via `make db-up`)

### File List

- `apps/api/src/infrastructure/db/repositories/user.repository.drizzle.ts` (new)
- `apps/api/src/domain/auth/auth.service.ts` (new)
- `apps/api/src/domain/auth/__tests__/auth.service.test.ts` (new)
- `apps/api/src/http/plugins/auth.plugin.ts` (new)
- `apps/api/src/http/routes/auth.route.ts` (new)
- `apps/api/src/http/routes/__tests__/auth.test.ts` (new)
- `apps/api/src/index.ts` (updated)
