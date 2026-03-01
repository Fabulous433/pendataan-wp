# Story 3.4: Update Status Objek Pajak

Status: done

## Story

As a **Supervisor or Admin Bapenda**,
I want to change the status of an objek pajak with a reason and audit trail,
So that objek lifecycle (buka, tutup, sengketa) is tracked transparently.

## Acceptance Criteria

1. `POST /api/v1/objek-pajak/:id/status` with `{ status: "DITUTUP", alasan: "..." }` → `objek_pajak_daerah.status` updated + new row in `riwayat_status_objek`, HTTP 200
2. `GET /api/v1/objek-pajak/:id/riwayat` → full history: `status_lama`, `status_baru`, `alasan`, `diubah_oleh`, `diubah_pada`
3. Status `SENGKETA` with empty `alasan` → HTTP 400 VALIDATION_ERROR
4. `PETUGAS_LAPANGAN` → HTTP 403 FORBIDDEN

## Tasks / Subtasks

- [ ] Task 1: Extend Riwayat Repository
  - [ ] 1.1 Add `writeRiwayatStatusObjek(data)` and `getRiwayatStatusObjek(objekId)` to `riwayat.repository.drizzle.ts`

- [ ] Task 2: Extend Objek Service
  - [ ] 2.1 Add `changeObjekStatus(id, input)` to `objek.service.ts`
  - [ ] 2.2 Add `getObjekRiwayat(objekId)` to `objek.service.ts`
  - [ ] 2.3 Add tests

- [ ] Task 3: Route
  - [ ] 3.1 Add `POST /api/v1/objek-pajak/:id/status` and `GET /api/v1/objek-pajak/:id/riwayat` to `objek-pajak.route.ts`
  - [ ] 3.2 Add route tests

## Dev Notes

### Valid Transitions
```
AKTIF → NONAKTIF, SENGKETA, DITUTUP
NONAKTIF → AKTIF, DITUTUP
SENGKETA → AKTIF (ADMIN_BAPENDA/SUPERADMIN only)
DITUTUP → (terminal, no further transitions)
```

### alasan Required For
- `SENGKETA`, `DITUTUP`

### riwayat_status_objek
- Append-only — `alasan` is `notNull()`, supply `'-'` if blank for NONAKTIF

### References
- [Source: epics.md#Story 3.4]
- Depends on Story 3.1

## Dev Agent Record

### Agent Model Used
Claude Sonnet 4.6 (GitHub Copilot)

### Completion Notes List
- riwayat.repository.drizzle.ts extended with writeRiwayatStatusObjek + getRiwayatStatusObjek
- Service: changeObjekStatus with full transition table, alasan validation for SENGKETA/DITUTUP
- SENGKETA → AKTIF requires ADMIN_BAPENDA or SUPERADMIN
- Routes: POST /:id/status + GET /:id/riwayat both tested
- 5 changeObjekStatus unit tests + 2 route tests pass

### File List
- `apps/api/src/infrastructure/db/repositories/riwayat.repository.drizzle.ts` (modified)
- `apps/api/src/domain/objek/objek.service.ts` (includes changeObjekStatus, getObjekRiwayat)
- `apps/api/src/http/routes/objek-pajak.route.ts` (includes POST /:id/status, GET /:id/riwayat)
