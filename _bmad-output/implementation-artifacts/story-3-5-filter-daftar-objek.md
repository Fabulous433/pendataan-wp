# Story 3.5: Filter & Daftar Objek Pajak

Status: done

## Story

As an **Admin, Supervisor, or Petugas Lapangan**,
I want to list and filter tax objects by jenis pajak, wilayah, status, or WP,
So that I can quickly see what has or hasn't been registered in a given area.

## Acceptance Criteria

1. `GET /api/v1/objek-pajak?jenis_pajak=PBJT-MK&wilayah=35.78.01&status=AKTIF&page=1&limit=20` → paginated results, `meta: { total, page, limit, totalPages }`
2. `GET /api/v1/wp-daerah/:id/objek` → all non-deleted objek for a WP
3. `PETUGAS_LAPANGAN` with `wilayah=35.99.01` (outside assignment) → HTTP 403 FORBIDDEN
4. Default sort: `updated_at DESC`, soft-deleted excluded
5. `GET /api/v1/objek-pajak?wp_id=<uuid>` → filterby WP (alternative to nested route)

## Tasks / Subtasks

- [ ] Task 1: Extend Objek Repository
  - [ ] 1.1 Add `jenisPajakKode` filter to `listObjek` (join with `jenis_pajak_daerah`)
  - [ ] 1.2 Add `listObjekByWpId(wpId)` shorthand

- [ ] Task 2: Extend Objek Service
  - [ ] 2.1 Add wilayah-scope enforcement for `PETUGAS_LAPANGAN` in `listObjek`
  - [ ] 2.2 Add `listObjekByWpId(wpId, actorRole, actorWilayahIds)` to service
  - [ ] 2.3 Add tests

- [ ] Task 3: Routes
  - [ ] 3.1 Add `GET /api/v1/objek-pajak` with query filters to `objek-pajak.route.ts`
  - [ ] 3.2 Add `GET /api/v1/wp-daerah/:id/objek` to `wp-daerah.route.ts`
  - [ ] 3.3 Add route tests

## Dev Notes

### Filter params
- `jenis_pajak` — kode string e.g. `PBJT-MK`
- `wilayah` — kode prefix e.g. `35.78.01`
- `status` — `AKTIF|NONAKTIF|SENGKETA|DITUTUP`
- `wp_id` — UUID
- `page`, `limit` (max 100)

### Wilayah Scope for PETUGAS_LAPANGAN
- If `wilayah` param provided: must be a sub-wilayah of one of `user.wilayahIds`
- If no `wilayah` param: auto-scope to user's first wilayah

### References
- [Source: epics.md#Story 3.5]
- Depends on Stories 3.1, 3.3

## Dev Agent Record

### Agent Model Used
Claude Sonnet 4.6 (GitHub Copilot)

### Completion Notes List
- GET /api/v1/objek-pajak supports: page, limit, wp_id, jenis_pajak (kode), wilayah, status filters
- PETUGAS_LAPANGAN auto-scoped to actorWilayahIds[0] if no wilayah param; 403 if querying outside assigned wilayah
- GET /api/v1/wp-daerah/:id/objek added to wp-daerah.route.ts
- Default sort: updated_at DESC, soft-deleted excluded
- 3 listObjek unit tests + 3 route tests pass

### File List
- `apps/api/src/http/routes/objek-pajak.route.ts` (includes GET /api/v1/objek-pajak)
- `apps/api/src/http/routes/wp-daerah.route.ts` (modified — added GET /:id/objek)
- `apps/api/src/domain/objek/objek.service.ts` (listObjek with scope enforcement)
