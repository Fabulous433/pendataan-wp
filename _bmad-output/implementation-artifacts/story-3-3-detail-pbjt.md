# Story 3.3: Detail PBJT (Pajak Barang dan Jasa Tertentu)

Status: done

## Story

As a **Petugas Lapangan**,
I want to fill in PBJT-specific details (segmen, kapasitas, jam operasional, estimasi omzet),
So that PBJT objects have the additional structured data required for tax assessment.

## Acceptance Criteria

1. `POST /api/v1/objek-pajak/:id/pbjt` with valid `{ segmen_pbjt, kapasitas, jam_buka, jam_tutup, estimasi_omzet }` → new `objek_pbjt` row created, HTTP 201
2. Objek with `jenis_pajak.is_pbjt = false` → HTTP 400 VALIDATION_ERROR ("PBJT detail hanya untuk objek jenis PBJT")
3. `objek_pbjt` already exists for objek → HTTP 409 CONFLICT
4. `GET /api/v1/objek-pajak/:id` includes a nested `pbjt` object when it exists
5. `PATCH /api/v1/objek-pajak/:id/pbjt` → updates mutable fields, HTTP 200

## Tasks / Subtasks

- [ ] Task 1: PBJT Repository
  - [ ] 1.1 Create `apps/api/src/infrastructure/db/repositories/pbjt.repository.drizzle.ts`
    - `createPbjt(data)` — insert objek_pbjt
    - `findPbjtByObjekId(objekId)` — nullable
    - `updatePbjt(objekId, data)` — partial update

- [ ] Task 2: Extend Objek Service
  - [ ] 2.1 Add `PbjtRepository` interface to `objek.service.ts`
  - [ ] 2.2 Add `addPbjtDetail(objekId, input)`, `updatePbjtDetail(objekId, input)` methods
  - [ ] 2.3 Extend `getObjekById` to include `pbjt` nested object
  - [ ] 2.4 Add tests

- [ ] Task 3: Route
  - [ ] 3.1 Add `POST /api/v1/objek-pajak/:id/pbjt` and `PATCH /api/v1/objek-pajak/:id/pbjt` to `objek-pajak.route.ts`
  - [ ] 3.2 Add route tests

## Dev Notes

### Segments
`MK` (Makanan/Minuman), `HT` (Hotel), `HB` (Hiburan), `PK` (Parkir), `LS` (Listrik)

### is_pbjt Check
Query `jenis_pajak_daerah` via FK join or separate lookup — if `is_pbjt = false` → reject

### estimasi_omzet
Stored as text to avoid float precision issues. Accept as number in API, store as string.

### References
- [Source: epics.md#Story 3.3]
- Depends on Story 3.1

## Dev Agent Record

### Agent Model Used
Claude Sonnet 4.6 (GitHub Copilot)

### Completion Notes List
- `pbjt.repository.drizzle.ts`: createPbjt, findPbjtByObjekId, updatePbjt
- Service: addPbjtDetail (with isPbjt check + CONFLICT guard), updatePbjtDetail, getObjekById includes pbjt nested
- Routes: POST + PATCH /api/v1/objek-pajak/:id/pbjt
- estimasiOmzet stored as text string
- 3 PBJT unit tests pass (creates, rejects non-PBJT, rejects duplicate)

### File List
- `apps/api/src/infrastructure/db/repositories/pbjt.repository.drizzle.ts` (new)
- `apps/api/src/domain/objek/objek.service.ts` (includes addPbjtDetail, updatePbjtDetail)
- `apps/api/src/http/routes/objek-pajak.route.ts` (includes POST/PATCH /pbjt)
