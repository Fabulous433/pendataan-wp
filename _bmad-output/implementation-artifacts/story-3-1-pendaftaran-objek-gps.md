# Story 3.1: Pendaftaran Objek Pajak Baru dengan GPS

Status: done

## Story

As a **Petugas Lapangan**,
I want to register a new tax object with GPS coordinates, address, jenis pajak, and WP association,
So that each physical tax object is documented with its exact location.

## Acceptance Criteria

1. `POST /api/v1/objek-pajak` with valid payload including `koordinat: { lat, lng }` → HTTP 201, `kode_objek` auto-generated, `koordinat` stored as `GEOGRAPHY(POINT, 4326)`
2. Coordinates outside Indonesia bounds (lat < -11 or lat > 6, lng < 95 or lng > 141) → HTTP 400 VALIDATION_ERROR
3. `wp_id` that does not exist → HTTP 400 VALIDATION_ERROR ("WP tidak ditemukan")
4. `audit_log` entry written with `action='CREATE'`, `entity_type='objek_pajak_daerah'`, `device_id` included
5. `PETUGAS_LAPANGAN` may only register objek within assigned wilayah (obj `kode_wilayah` matches one of `user.wilayahIds` prefixes)
6. `GET /api/v1/objek-pajak/:id` returns full objek detail including `koordinat: { lat, lng }` and `jenisPajak` nested object

## Tasks / Subtasks

- [ ] Task 1: Objek Repository
  - [ ] 1.1 Create `apps/api/src/infrastructure/db/repositories/objek.repository.drizzle.ts`
    - `createObjek(data)` — insert, return record
    - `findObjekById(id)` — by pk, excludes soft-deleted
    - `listObjek(options)` — paginated, filters: wpId, jenisPajakId, kodeWilayah, status
    - `getNextKodeObjek(kodeJenis, kodeWilayah)` — raw SQL sequence
    - `updateObjek(id, data)` — mutable fields
    - `softDeleteObjek(id, deletedBy)` — sets deleted_at
    - `countObjekByWilayah(kodeWilayah)` — for coverage stats

- [ ] Task 2: Objek Service
  - [ ] 2.1 Create `apps/api/src/domain/objek/objek.service.ts`
    - `registerObjek(input)` — validate, check WP exists, check wilayah scope, generate kodeObjek, create, audit log
    - `getObjekById(id)` — returns ObjekDetail (with jenisPajak, pbjt if exists)
    - `listObjek(options)` — paginated, wilayah scope for PETUGAS_LAPANGAN
  - [ ] 2.2 Create `apps/api/src/domain/objek/__tests__/objek.service.test.ts`

- [ ] Task 3: Route
  - [ ] 3.1 Create `apps/api/src/http/routes/objek-pajak.route.ts`
    - `POST /api/v1/objek-pajak`
    - `GET /api/v1/objek-pajak/:id`
  - [ ] 3.2 Create `apps/api/src/http/routes/__tests__/objek-pajak.test.ts` (port 3095)
  - [ ] 3.3 Register route in `apps/api/src/index.ts`

## Dev Notes

### kode_objek Format
`{KODE_JENIS}.{KODE_WILAYAH_SHORT}.{7-digit-seq}`
e.g. `PBJT-MK.3578.0000001`

`KODE_JENIS` = `jenis_pajak_daerah.kode`
`KODE_WILAYAH_SHORT` = first 4 chars of kodeWilayah (city code) e.g. `35.78` → `3578`

Raw SQL for next sequence:
```sql
SELECT COALESCE(MAX(CAST(split_part(kode_objek, '.', 3) AS INTEGER)), 0) + 1 AS next_seq
FROM objek_pajak_daerah
WHERE kode_objek LIKE '{kodeJenis}.{kodeWilayahShort}.%'
```

### koordinat Storage
- Input: `{ lat: number, lng: number }` in request body
- DB: `ST_GeomFromText('POINT(lng lat)', 4326)` via raw SQL
- Output: parse from WKT `POINT(lng lat)` → `{ lat, lng }`
- Schema field `koordinat` is `geography` custom type → stored as text in Drizzle, raw SQL for insert/select

### WP Validation
- `wpRepo.findWpById(wpId)` — if null → VALIDATION_ERROR "WP tidak ditemukan"
- WP must not be soft-deleted

### Wilayah Scope
- `PETUGAS_LAPANGAN`: `kodeWilayah` must start with one of `user.wilayahIds` values
- Other roles: unrestricted

### Device ID
- From request header `X-Device-Id` (optional, stored on objek)

### References
- [Source: epics.md#Story 3.1]
- Depends on Story 2.1 (WP exists)

## Dev Agent Record

### Agent Model Used
Claude Sonnet 4.6 (GitHub Copilot)

### Completion Notes List
- All tasks implemented in a single pass alongside Stories 3.2–3.5
- PostGIS koordinat stored as GEOGRAPHY(POINT,4326), returned as `{ lat, lng }` via WKT parsing
- kodeObjek format: `{kode_jenis}.{kodeWilayahShort}.{7-digit-seq}`
- 23 service tests + 13 route tests all pass

### File List
- `apps/api/src/infrastructure/db/repositories/jenis-pajak.repository.drizzle.ts` (new)
- `apps/api/src/infrastructure/db/repositories/objek.repository.drizzle.ts` (new)
- `apps/api/src/infrastructure/db/repositories/pbjt.repository.drizzle.ts` (new)
- `apps/api/src/infrastructure/db/repositories/riwayat.repository.drizzle.ts` (modified — added riwayatStatusObjek functions)
- `apps/api/src/domain/objek/objek.service.ts` (new)
- `apps/api/src/domain/objek/__tests__/objek.service.test.ts` (new)
- `apps/api/src/http/routes/objek-pajak.route.ts` (new)
- `apps/api/src/http/routes/__tests__/objek-pajak.test.ts` (new)
- `apps/api/src/index.ts` (modified — registered objekPajakRoute)
- `apps/api/src/core/utils/file-storage.ts` (new)
