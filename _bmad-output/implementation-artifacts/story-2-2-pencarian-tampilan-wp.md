# Story 2.2: Pencarian & Tampilan Wajib Pajak

Status: complete

## Story

As a **Petugas Lapangan, Supervisor, or Admin**,
I want to search for a Wajib Pajak by NPWPD, NIK, NPWP, or nama,
So that I can quickly find an existing WP before registering a new objek or updating their data.

## Acceptance Criteria

1. `GET /api/v1/wp-daerah/search?q=Budi` → all WP whose `nama` matches "Budi" (case-insensitive) with `{ success: true, data: [...], meta: { total: N } }`
2. `GET /api/v1/wp-daerah/search?q=35.78.001` (NPWPD) → matching WP as first result
3. `GET /api/v1/wp-daerah/search?q=3578123456789012` (NIK) → exact match returned
4. `GET /api/v1/wp-daerah/:id` (exists) → full WP detail including `status`, `jenis_wp`, all identity fields, `jumlah_objek` count
5. `GET /api/v1/wp-daerah/:id` (not found) → HTTP 404 `{ code: "NOT_FOUND" }`
6. List: `GET /api/v1/wp-daerah?page=1&limit=20&status=AKTIF&wilayah=35.78` → paginated results, `deleted_at IS NULL`

## Tasks / Subtasks

- [ ] Task 1: Extend WP Repository
  - [ ] 1.1 Add `searchWp(q, options)`, `listWp(filters)`, `countWpForWilayah(kodeWilayah)` to `wp.repository.drizzle.ts`

- [ ] Task 2: Extend WP Service
  - [ ] 2.1 Add `searchWp()`, `getWpById()`, `listWp()` to `wp.service.ts`
  - [ ] 2.2 Add tests to `wp.service.test.ts`

- [ ] Task 3: Extend WP Route
  - [ ] 3.1 Add `GET /api/v1/wp-daerah/search`, `GET /api/v1/wp-daerah/:id`, `GET /api/v1/wp-daerah` to `wp-daerah.route.ts`
  - [ ] 3.2 Add route tests to `wp-daerah.test.ts`

## Dev Notes

### Search Strategy
- `q` param: detect type by pattern
  - `/^\d{16}$/` → NIK exact match (`WHERE nik = q`)
  - `/^\d{2}\.\d{2}\.\d+$/` → NPWPD prefix match
  - Otherwise → name trigram search via GIN index (`WHERE nama ILIKE '%q%'`)
- Always filter `deleted_at IS NULL`

### Pagination
```
meta: { total: N, page: 1, limit: 20, totalPages: M }
```

### Wilayah Scope for Petugas
- `PETUGAS_LAPANGAN`: only WP in assigned `kodeWilayah`
- Other roles: unrestricted

### References
- [Source: epics.md#Story 2.2]
- Depends on Story 2.1 (wp.repository.drizzle.ts baseline)

## Dev Agent Record

### Agent Model Used
Claude Sonnet 4.6 (GitHub Copilot)

### Completion Notes List

### File List
