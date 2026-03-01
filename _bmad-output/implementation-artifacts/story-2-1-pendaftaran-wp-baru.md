# Story 2.1: Pendaftaran Wajib Pajak Baru

Status: complete

## Story

As a **Petugas Lapangan or Admin Bapenda**,
I want to register a new Wajib Pajak with their identity data,
So that the taxpayer has an official NPWPD and is recorded in the Bapenda system.

## Acceptance Criteria

1. `POST /api/v1/wp-daerah` with valid OP data + 16-digit NIK → HTTP 201, new `wp_daerah` row with server-generated UUID + NPWPD, status `AKTIF`
2. OP request with missing `nik` → HTTP 400 `{ code: "VALIDATION_ERROR", details: [{ path: "nik", message: "NIK wajib untuk Wajib Pajak Orang Pribadi" }] }`
3. NIK not matching `/^\d{16}$/` → HTTP 400 VALIDATION_ERROR "NIK harus 16 digit angka"
4. Duplicate NIK → HTTP 409 `{ code: "CONFLICT" }`
5. Successful registration → `audit_log` row: `action='CREATE'`, `entity_type='wp_daerah'`, correct `entity_id`

## Tasks / Subtasks

- [ ] Task 1: WP Repository
  - [ ] 1.1 Create `apps/api/src/infrastructure/db/repositories/wp.repository.drizzle.ts` — `createWp`, `findWpByNik`, `findWpByNpwpd`, `findWpById`, `getNextNpwpdSequence`
  - [ ] 1.2 Create `apps/api/src/infrastructure/db/repositories/audit-log.repository.drizzle.ts` — `writeAuditLog`

- [ ] Task 2: WP Domain Service
  - [ ] 2.1 Create `apps/api/src/domain/wp/wp.service.ts` — `registerWp()` with validation, NPWPD generation, audit log write
  - [ ] 2.2 Create `apps/api/src/domain/wp/__tests__/wp.service.test.ts`

- [ ] Task 3: WP Route
  - [ ] 3.1 Create `apps/api/src/http/routes/wp-daerah.route.ts` — POST /api/v1/wp-daerah
  - [ ] 3.2 Create `apps/api/src/http/routes/__tests__/wp-daerah.test.ts`

- [ ] Task 4: Wire up
  - [ ] 4.1 Update `apps/api/src/index.ts` — register wpDaerahRoute

## Dev Notes

### NPWPD Generation
- Format: `{KODE_DAERAH}.{7-digit zero-padded sequence}` e.g. `3578.0000001`
- `KODE_DAERAH` from env `KODE_DAERAH` (default `3578`)
- Sequence: `SELECT MAX(npwpd) FROM wp_daerah` → parse last segment, increment
- Must be unique — use DB transaction to prevent races

### Jenis WP & Required Fields
| jenis_wp | Required field |
|---|---|
| OP | nik (16-digit) |
| BU | nib or npwp_nasional |
| IP | npwp_nasional or nib |

### Audit Log Entry
```ts
{
  entityType: 'wp_daerah',
  entityId: newWp.id,
  action: 'CREATE',
  newValue: { ...wpData (no passwordHash) },
  performedBy: request.user.id,
}
```

### Schema Reference
- Table: `wp_daerah` — from `apps/api/src/infrastructure/db/schema/wp-daerah.ts`
- Table: `audit_log` — from `apps/api/src/infrastructure/db/schema/audit-log.ts`
- Enum: `jenisWpEnum` ('OP', 'BU', 'IP'), `wpStatusEnum` ('AKTIF', 'NONAKTIF', 'BLOKIR', 'SENGKETA')

### References
- [Source: epics.md#Story 2.1]
- Architecture: domain-first, no direct DB in routes

## Dev Agent Record

### Agent Model Used
Claude Sonnet 4.6 (GitHub Copilot)

### Completion Notes List

### File List
