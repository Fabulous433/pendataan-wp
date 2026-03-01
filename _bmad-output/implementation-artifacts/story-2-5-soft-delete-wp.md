# Story 2.5: Hapus (Soft Delete) Wajib Pajak

Status: complete

## Story

As an **Admin Bapenda**,
I want to mark a WP as deleted without removing data from the database,
So that historical records and audit trail are preserved for regulatory compliance.

## Acceptance Criteria

1. `ADMIN_BAPENDA`: `DELETE /api/v1/wp-daerah/:id` → `deleted_at = NOW()`, `status = 'NONAKTIF'`, HTTP 200
2. Soft-deleted WP not returned by `GET /api/v1/wp-daerah` (default `deleted_at IS NULL`)
3. `GET /api/v1/wp-daerah/:id` on soft-deleted WP → HTTP 404 NOT_FOUND
4. Soft delete → `audit_log` entry: `action='DELETE'`, `old_value` full snapshot
5. `SUPERADMIN` query with `?includeDeleted=true` → soft-deleted WP included

## Tasks / Subtasks

- [ ] Task 1: Extend WP Repository
  - [ ] 1.1 Add `softDeleteWp(id, userId)` to `wp.repository.drizzle.ts` — sets `deleted_at`, `status='NONAKTIF'`, cascade soft-delete to linked `objek_pajak_daerah`

- [ ] Task 2: Extend WP Service
  - [ ] 2.1 Add `softDeleteWp()` to `wp.service.ts` — ADMIN_BAPENDA/SUPERADMIN only, audit log
  - [ ] 2.2 Add tests

- [ ] Task 3: Extend WP Route
  - [ ] 3.1 Add `DELETE /api/v1/wp-daerah/:id` to `wp-daerah.route.ts`
  - [ ] 3.2 Update list/get routes to handle `includeDeleted` param
  - [ ] 3.3 Add route tests

## Dev Notes

### Cascade Soft Delete
In a single DB transaction:
1. Set `wp_daerah.deleted_at = NOW()`, `status = 'NONAKTIF'`
2. Set `objek_pajak_daerah.deleted_at = NOW()` WHERE `wp_id = id AND deleted_at IS NULL`

### Physical DELETE
- Forbidden at application level (service throws if attempted)
- Neither service nor repository exposes a hard-delete method

### SUPERADMIN includeDeleted
- `GET /api/v1/wp-daerah?includeDeleted=true` — only SUPERADMIN can use; others get 403 if they pass this param

### References
- [Source: epics.md#Story 2.5]
- Depends on Stories 2.1, 2.2, 2.3

## Dev Agent Record

### Agent Model Used
Claude Sonnet 4.6 (GitHub Copilot)

### Completion Notes List

### File List
