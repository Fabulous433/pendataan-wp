# Story 1.5: User Management API (Admin)

Status: complete

## Story

As an **Admin Bapenda**,
I want to create, activate, and deactivate user accounts,
So that I can onboard petugas lapangan and control system access.

## Acceptance Criteria

1. `ADMIN_BAPENDA`: `POST /api/v1/admin/users` with `{ nama, email, role, password }` → 201 + `{ id, nama, email, role }`
2. `PATCH /api/v1/admin/users/:id` with `{ status: "NONAKTIF" }` → user updated, can no longer authenticate
3. `PETUGAS_LAPANGAN`: `POST /api/v1/admin/users` → HTTP 403 FORBIDDEN
4. Duplicate email → `{ success: false, error: { code: "CONFLICT" } }` HTTP 409
5. `GET /api/v1/admin/users` → returns list of all users (SUPERADMIN/ADMIN_BAPENDA/SUPERVISOR only)

## Tasks / Subtasks

- [x] Task 1: Extend User Repository
  - [x] 1.1 Add `createUser`, `updateUserStatus`, `listUsers` to `user.repository.drizzle.ts`

- [x] Task 2: User Service (Domain)
  - [x] 2.1 Create `apps/api/src/domain/users/user.service.ts` — role hierarchy enforcement, create/update/list
  - [x] 2.2 Create `apps/api/src/domain/users/__tests__/user.service.test.ts`

- [x] Task 3: Admin Users Route
  - [x] 3.1 Create `apps/api/src/http/routes/admin-users.route.ts`
  - [x] 3.2 Create `apps/api/src/http/routes/__tests__/admin-users.test.ts`

- [x] Task 4: Wire up route
  - [x] 4.1 Update `apps/api/src/index.ts` — register adminUsersRoute

## Dev Notes

### Role Hierarchy for User Creation
| Creator Role | Can Create Roles |
|---|---|
| SUPERADMIN | All roles |
| ADMIN_BAPENDA | SUPERVISOR, PETUGAS_LAPANGAN, OPERATOR_INTEGRASI |
| Others | 403 FORBIDDEN |

### Role Hierarchy for GET (listing) users
- SUPERADMIN, ADMIN_BAPENDA, SUPERVISOR — can list all users
- Others — 403

### Password Rules
- Minimum 8 chars
- bcrypt hash rounds: 12 (production), 10 (test)

### Response Shape (POST 201)
```json
{ "success": true, "data": { "id": "...", "nama": "...", "email": "...", "role": "..." } }
```

## Dev Agent Record

### Agent Model Used
Claude Sonnet 4.6 (GitHub Copilot)

### Completion Notes List

- All 4 tasks complete
- Extended `user.repository.drizzle.ts` with `createUser`, `updateUserStatus`, `listUsers`
- `user.service.ts` — factory pattern with `UserManagementRepository` interface; `CREATABLE_ROLES` map enforces hierarchy; `omitPasswordHash` ensures no leakage
- `admin-users.route.ts` — GET/POST /api/v1/admin/users + PATCH /api/v1/admin/users/:id; Zod validation; `authenticate` preHandler on all routes
- `index.ts` updated to register `adminUsersRoute`
- Test results: 14/14 service tests + 11/11 route tests = 25 new tests pass
- 0 TypeScript errors (`bunx tsc --noEmit`)
- Total suite: 53/53 non-DB tests pass

### File List

- `apps/api/src/infrastructure/db/repositories/user.repository.drizzle.ts` (extended)
- `apps/api/src/domain/users/user.service.ts` (new)
- `apps/api/src/domain/users/__tests__/user.service.test.ts` (new)
- `apps/api/src/http/routes/admin-users.route.ts` (new)
- `apps/api/src/http/routes/__tests__/admin-users.test.ts` (new)
- `apps/api/src/index.ts` (updated)
