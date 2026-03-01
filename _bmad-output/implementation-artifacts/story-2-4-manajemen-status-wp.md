# Story 2.4: Manajemen Status Wajib Pajak

Status: complete

## Story

As a **Supervisor or Admin Bapenda**,
I want to change the status of a WP (AKTIF/NONAKTIF/BLOKIR/SENGKETA) with a reason,
So that WP lifecycle state is tracked and transparent to all users.

## Acceptance Criteria

1. `POST /api/v1/wp-daerah/:id/status` with `{ status: "NONAKTIF", alasan: "WP pindah domisili" }` → `wp_daerah.status` updated + new row in `riwayat_status_wp`
2. `GET /api/v1/wp-daerah/:id/riwayat` → full status history: `status_lama`, `status_baru`, `alasan`, `diubah_oleh`, `diubah_pada`
3. Status change to `BLOKIR` with empty `alasan` → HTTP 400 VALIDATION_ERROR (`alasan` required for BLOKIR/SENGKETA)
4. `PETUGAS_LAPANGAN` attempts status change → HTTP 403 FORBIDDEN

## Tasks / Subtasks

- [ ] Task 1: Riwayat Repository
  - [ ] 1.1 Create `apps/api/src/infrastructure/db/repositories/riwayat.repository.drizzle.ts` — `writeRiwayatStatusWp`, `getRiwayatStatusWp`

- [ ] Task 2: Extend WP Service
  - [ ] 2.1 Add `changeWpStatus()` to `wp.service.ts` — valid transition guard, riwayat write, audit log
  - [ ] 2.2 Add `getWpRiwayat()` to `wp.service.ts`
  - [ ] 2.3 Add tests

- [ ] Task 3: Extend WP Route
  - [ ] 3.1 Add `POST /api/v1/wp-daerah/:id/status` and `GET /api/v1/wp-daerah/:id/riwayat` to `wp-daerah.route.ts`
  - [ ] 3.2 Add route tests

## Dev Notes

### Valid Status Transitions
```
AKTIF → NONAKTIF ✓
AKTIF → BLOKIR ✓
AKTIF → SENGKETA ✓
NONAKTIF → AKTIF ✓
BLOKIR → AKTIF ✓ (only SUPERADMIN/ADMIN_BAPENDA)
SENGKETA → AKTIF ✓ (only SUPERADMIN/ADMIN_BAPENDA)
```
All other transitions → HTTP 400 (`INVALID_TRANSITION`)

### alasan Required For
- BLOKIR, SENGKETA (validation error if empty)
- NONAKTIF — optional but recommended

### riwayat_status_wp Schema
- `status_lama`, `status_baru`, `alasan`, `diubah_oleh` (user id), `diubah_pada`
- Append-only table per Story 1.2 design

### References
- [Source: epics.md#Story 2.4]
- Depends on Story 2.1

## Dev Agent Record

### Agent Model Used
Claude Sonnet 4.6 (GitHub Copilot)

### Completion Notes List

### File List
