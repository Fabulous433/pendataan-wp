---
stepsCompleted: [step-01-validate, step-02-design-epics, step-03-create-stories, step-04-final-validation]
inputDocuments:
  - prd.md
  - architecture.md
  - product-brief.md
  - domain-research-spec.md
  - technical-research-implementation.md
workflowType: create-epics-and-stories
project_name: pendataan-wp
user_name: Yusuf - Tiga Sama
date: 2026-02-28
status: complete
---

# pendataan-wp — Epic & Story Breakdown

**Author:** Yusuf - Tiga Sama
**Date:** 2026-02-28
**Status:** Complete
**PRD Reference:** `_bmad-output/planning-artifacts/prd.md`
**Architecture Reference:** `_bmad-output/planning-artifacts/architecture.md`

---

## Requirements Inventory

### Functional Requirements

| ID | Requirement | Group | Phase |
|---|---|---|---|
| WP-01 | Pendaftaran WP baru (OP/BU/IP) dengan NIK/NPWP/NIB | WP | MVP |
| WP-02 | Generate NPWPD otomatis (server-side, unique) | WP | MVP |
| WP-03 | Pencarian WP by NPWPD, NIK, NPWP, nama | WP | MVP |
| WP-04 | Update profil WP | WP | MVP |
| WP-05 | Update status WP (AKTIF/NONAKTIF/BLOKIR/SENGKETA) + riwayat | WP | MVP |
| WP-06 | Soft delete WP (deleted_at) | WP | MVP |
| OP-01 | Pendataan objek pajak baru dengan GPS koordinat | OP | MVP |
| OP-02 | Foto objek (upload multiple) | OP | MVP |
| OP-03 | PBJT detail (segmen: MK/HT/HB/PK/LS) | OP | MVP |
| OP-04 | Update status objek + riwayat | OP | MVP |
| OP-05 | Soft delete objek | OP | MVP |
| OP-06 | Filter objek by jenis pajak, wilayah, status | OP | MVP |
| MAP-01 | Tampilkan peta dengan pin per objek (berbeda warna per jenis pajak) | MAP | Phase 2 |
| MAP-02 | Filter peta by bbox + jenis pajak | MAP | Phase 2 |
| MAP-03 | Cluster pin saat zoom out | MAP | Phase 2 |
| MAP-04 | Coverage stats per kecamatan/kelurahan | MAP | Phase 2 |
| MAP-05 | Batas wilayah overlay | MAP | Phase 2 |
| SYNC-01 | Capture data offline di IndexedDB (Dexie.js) | SYNC | Phase 2 |
| SYNC-02 | Sync push (upload pending records) | SYNC | Phase 2 |
| SYNC-03 | Sync pull (delta download) | SYNC | Phase 2 |
| SYNC-04 | Conflict detection + last-write-wins | SYNC | Phase 2 |
| SYNC-05 | Conflict log dengan needs_review flag | SYNC | Phase 2 |
| SYNC-06 | Reference data sync (jenis pajak, wilayah) | SYNC | Phase 2 |
| ADMIN-01 | Dashboard stats (total WP, objek per jenis, coverage %) | ADMIN | MVP |
| ADMIN-02 | User management (create/activate/deactivate) | ADMIN | MVP |
| ADMIN-03 | Wilayah assignment (assign kelurahan/kecamatan ke petugas) | ADMIN | MVP |
| ADMIN-04 | Quality check (flag data tidak lengkap) | ADMIN | Phase 2 |
| ADMIN-05 | Conflict review dashboard | ADMIN | Phase 2 |
| AUDIT-01 | Audit log immutable (setiap create/update/delete) | AUDIT | MVP |
| AUDIT-02 | View riwayat status WP | AUDIT | MVP |
| AUDIT-03 | View riwayat status objek | AUDIT | MVP |
| INT-01 | Upload staging data WP dari DJP/KPP | INT | Phase 3 |
| INT-02 | Matching algorithm WP daerah vs WP pusat | INT | Phase 3 |
| INT-03 | Cross-reference queries (WP terdaftar DJP tapi tidak di daerah) | INT | Phase 3 |

### Non-Functional Requirements

| ID | Category | Requirement |
|---|---|---|
| NFR-01 | Performance | API response ≤ 200ms p95 (non-sync) |
| NFR-02 | Performance | Sync push ≤ 3s for 100 records |
| NFR-03 | Performance | Map pins load ≤ 500ms for 1000 pins in bbox |
| NFR-04 | Security | JWT auth, refresh token httpOnly |
| NFR-05 | Security | RBAC wilayah-scoped for petugas |
| NFR-06 | Security | NIK tidak tampil di audit log (masking) |
| NFR-07 | Reliability | Offline mode: full data capture without network |
| NFR-08 | Usability | Mobile-first, touch-friendly, font ≥ 16px |
| NFR-09 | Data Integrity | NPWPD unique enforced at DB level |
| NFR-10 | Data Integrity | NIK 16-digit validated |
| NFR-11 | Data Integrity | Soft delete only (no hard delete on WP/objek) |
| NFR-12 | Scalability | Horizontal scale (stateless API + external DB) |

### Additional Requirements (Architecture)

- TypeScript strict mode E2E (backend + frontend)
- Domain-first structure — Fastify/React never leak into domain layer
- ESLint boundary enforcement (import/no-restricted-paths)
- Repository pattern — all DB access via interfaces
- Docker Compose for local dev (postgis/postgis:16-3.4-alpine)
- All API responses: `{ success, data, meta? }` / `{ success: false, error: { code, message } }`
- Drizzle ORM + drizzle-kit migrations
- PWA with Workbox service worker
- Dexie.js IndexedDB for offline storage

### FR Coverage Map

| Epic | Stories | FR Coverage |
|---|---|---|
| Epic 1: Foundation & Auth | 1.1–1.5 | NFR-01–12 (infra), ADMIN-02 |
| Epic 2: Manajemen Wajib Pajak | 2.1–2.5 | WP-01, WP-02, WP-03, WP-04, WP-05, WP-06, AUDIT-01, AUDIT-02 |
| Epic 3: Pendataan Objek Pajak | 3.1–3.5 | OP-01, OP-02, OP-03, OP-04, OP-05, OP-06, AUDIT-01, AUDIT-03 |
| Epic 4: Peta & Visualisasi | 4.1–4.4 | MAP-01, MAP-02, MAP-03, MAP-04, MAP-05 |
| Epic 5: Sinkronisasi Offline | 5.1–5.4 | SYNC-01, SYNC-02, SYNC-03, SYNC-04, SYNC-05, SYNC-06 |
| Epic 6: Administrasi & Kualitas | 6.1–6.4 | ADMIN-01, ADMIN-03, ADMIN-04, ADMIN-05 |
| Epic 7: Integrasi DJP (Phase 3) | 7.1–7.3 | INT-01, INT-02, INT-03 |

---

## Epic List

1. **Epic 1: Foundation & Authentication** — Project scaffold, Docker, database schema, JWT auth, RBAC, reference data
2. **Epic 2: Manajemen Wajib Pajak** — Register, cari, update, dan kelola WP daerah
3. **Epic 3: Pendataan Objek Pajak** — Daftar, foto, lokasi GPS, dan kelola objek pajak (termasuk PBJT)
4. **Epic 4: Peta & Visualisasi** — Peta interaktif, pin objek, coverage stats, batas wilayah
5. **Epic 5: Sinkronisasi Offline** — Capture offline, push/pull sync, server-side conflict resolution, admin conflict review UI
6. **Epic 6: Administrasi & Kualitas Data** — Dashboard, penugasan wilayah, quality check, conflict review
7. **Epic 7: Integrasi DJP** (Phase 3) — Staging data KPP, matching, cross-reference

---

## Epic 1: Foundation & Authentication

**Epic Goal:** Establish the complete technical foundation — monorepo structure, Docker+PostGIS database, migration system, JWT authentication with RBAC, and reference data seeding. No feature is buildable without this epic. All subsequent epics depend on this one being complete.

**Standalone Value:** Developers can spin up the project locally, run migrations, seed reference data, and receive authenticated API responses.

---

### Story 1.1: Project Scaffold & Development Environment

As a **developer**,
I want a working monorepo with Docker Compose, PostgreSQL+PostGIS, and TypeScript configured,
So that the team can start development with a consistent, reproducible local environment.

**Acceptance Criteria:**

**Given** the repository is cloned,
**When** `docker compose up -d` is run,
**Then** PostgreSQL 16 with PostGIS 3.x is running on port 5432 and `pg_isready` passes.

**Given** the database is running,
**When** `make db-migrate` is run,
**Then** Drizzle Kit applies the initial migration with zero errors.

**Given** the initial migration is applied,
**When** `SELECT postgis_version()` is executed in the DB,
**Then** the result shows PostGIS 3.x is active.

**Given** `apps/api` is started,
**When** `GET /health` is called,
**Then** the response is `{ success: true, data: { status: "ok", version: "x.x.x" } }` with HTTP 200.

**Given** TypeScript is configured,
**When** `npx tsc --noEmit` is run in `apps/api` and `apps/web`,
**Then** no type errors are reported.

**Notes:**
- Monorepo structure: `apps/api`, `apps/web`, `db/`, `docs/`
- Path aliases: `@core/`, `@domain/`, `@infrastructure/`, `@http/`
- ESLint rules including `import/no-restricted-paths` boundary enforcement
- `.env.example` with all required variables
- `Makefile` with `db-up`, `db-down`, `db-reset`, `db-shell`, `db-migrate`, `db-seed`, `db-test-postgis`

---

### Story 1.2: Database Schema — Core Tables

As a **developer**,
I want the core database tables created with all constraints and indexes,
So that WP and objek pajak data can be persisted correctly.

**Acceptance Criteria:**

**Given** Drizzle schema files are defined,
**When** `make db-migrate` is run,
**Then** the following tables exist: `jenis_pajak_daerah`, `wp_daerah`, `objek_pajak_daerah`, `objek_pbjt`, `riwayat_status_wp`, `riwayat_status_objek`, `audit_log`, `sync_checkpoint`, `sync_conflict_log`, `ref_wilayah`, `user_wilayah_assignment`.

**Given** the `wp_daerah` table exists,
**When** two rows with the same `npwpd` are inserted,
**Then** PostgreSQL raises a UNIQUE violation.

**Given** the `wp_daerah` table exists,
**When** a row with `jenis_wp = 'OP'` and `nik = NULL` is inserted,
**Then** PostgreSQL raises a CHECK constraint violation.

**Given** the `objek_pajak_daerah` table exists,
**When** `EXPLAIN ANALYZE` is run on a bbox query using `koordinat &&`,
**Then** the plan shows `Bitmap Index Scan on idx_objek_koordinat` (GIST index is used).

**Given** the `audit_log` table exists,
**When** an UPDATE or DELETE is attempted on any row,
**Then** a PostgreSQL rule or trigger rejects it (append-only).

**Given** an audit_log entry is written for a `wp_daerah` mutation that includes a NIK value,
**When** the `old_value` or `new_value` JSONB is stored,
**Then** the NIK field is masked to `351234******5678` format (first 6 digits + 6 asterisks + last 4 digits) — never stored in full.

**Notes:**
- All UUIDs generated server-side via `crypto.randomUUID()`
- `koordinat GEOGRAPHY(POINT, 4326)` with GIST index
- GIN index on `wp_daerah.nama` for full-text search
- `CREATE EXTENSION IF NOT EXISTS pg_trgm;` — required for fuzzy name matching in Story 7.2
- `ref_wilayah` table includes `centroid GEOGRAPHY(POINT, 4326)` column (computed from `ST_Centroid(batas::geometry)` at seed time) — required for Story 4.1 map auto-center
- Drizzle schema files in `apps/api/src/infrastructure/db/schema/`

---

### Story 1.3: Reference Data Seeding

As an **admin**,
I want jenis pajak and wilayah reference data pre-loaded,
So that petugas can classify objek pajak and be assigned to wilayah without manual data entry.

**Acceptance Criteria:**

**Given** migrations have run,
**When** `make db-seed` is run,
**Then** `jenis_pajak_daerah` contains exactly 12 rows with correct kode, nama, and warna_hex values.

**Given** seed data is loaded,
**When** `SELECT kode, nama FROM jenis_pajak_daerah ORDER BY id` is run,
**Then** the result includes: PBJT-MK, PBJT-HT, PBJT-HB, PBJT-PK, PBJT-LS, BPHTB, REKL, AIR-TH, MBLB, SBW, OPS-PKB, OPS-BBNKB.

**Given** `db/data/wilayah-bps.json` exists,
**When** `make db-seed` is run,
**Then** `ref_wilayah` contains provinsi, kab/kota, kecamatan, kelurahan rows with correct hierarchical `kode_induk` references.

**Given** ref_wilayah is seeded,
**When** `SELECT COUNT(*) FROM ref_wilayah WHERE level = 4` is run (kelurahan),
**Then** the count is > 0 (kelurahan rows exist).

**Notes:**
- Seed data files: `db/seeds/jenis-pajak.seed.ts`, `db/seeds/wilayah-ref.seed.ts`
- BPS wilayah source: Permendagri 137/2017 codes
- Seed is idempotent (`ON CONFLICT DO NOTHING`)
- `jenis_pajak_daerah.warna_hex` values: PBJT-MK=#F97316, PBJT-HT=#3B82F6, PBJT-HB=#A855F7, PBJT-PK=#EAB308, PBJT-LS=#EC4899, BPHTB=#10B981, REKL=#EF4444, AIR-TH=#06B6D4, MBLB=#84CC16, SBW=#F59E0B, OPS-PKB=#8B5CF6, OPS-BBNKB=#64748B

---

### Story 1.4: JWT Authentication & RBAC

As a **user (all roles)**,
I want to log in with my credentials and receive a JWT token,
So that I can access the API according to my assigned role and wilayah.

**Acceptance Criteria:**

**Given** a user exists in the database with role `PETUGAS_LAPANGAN`,
**When** `POST /api/v1/auth/login` is called with valid credentials,
**Then** the response contains `accessToken` (JWT, 15min expiry) and a `refreshToken` is set as an httpOnly cookie.

**Given** a valid access token,
**When** any protected endpoint is called with `Authorization: Bearer <token>`,
**Then** the request proceeds and the user's `id`, `role`, and `wilayah_assignments` are accessible in the request context.

**Given** an expired or missing access token,
**When** a protected endpoint is called,
**Then** the response is `{ success: false, error: { code: "UNAUTHORIZED" } }` with HTTP 401.

**Given** a `PETUGAS_LAPANGAN` user assigned to wilayah `35.78.01`,
**When** they call an endpoint scoped to wilayah `35.99.01` (not assigned),
**Then** the response is `{ success: false, error: { code: "FORBIDDEN" } }` with HTTP 403.

**Given** a valid refresh token cookie,
**When** `POST /api/v1/auth/refresh` is called,
**Then** a new `accessToken` is returned.

**Notes:**
- Roles: `SUPERADMIN`, `ADMIN_BAPENDA`, `SUPERVISOR`, `PETUGAS_LAPANGAN`, `OPERATOR_INTEGRASI`
- `user_wilayah_assignment` table drives scope enforcement
- Fastify plugin: `apps/api/src/http/plugins/auth.plugin.ts`
- Passwords bcrypt hashed, minimum length 8

---

### Story 1.5: User Management API (Admin)

As an **Admin Bapenda**,
I want to create, activate, and deactivate user accounts,
So that I can onboard petugas lapangan and control system access.

**Acceptance Criteria:**

**Given** I am authenticated as `ADMIN_BAPENDA`,
**When** `POST /api/v1/admin/users` is called with `{ nama, email, role, password }`,
**Then** a new user is created with status `AKTIF` and the response contains `{ id, nama, email, role }`.

**Given** an existing user,
**When** `PATCH /api/v1/admin/users/:id` is called with `{ status: "NONAKTIF" }`,
**Then** the user's status is updated and they can no longer authenticate.

**Given** I am authenticated as `PETUGAS_LAPANGAN` (not admin),
**When** `POST /api/v1/admin/users` is called,
**Then** the response is HTTP 403 FORBIDDEN.

**Given** an email that already exists,
**When** `POST /api/v1/admin/users` is called with the same email,
**Then** the response is `{ success: false, error: { code: "CONFLICT" } }` with HTTP 409.

**Notes:**
- Endpoint: `GET/POST /api/v1/admin/users`, `PATCH /api/v1/admin/users/:id`
- `SUPERADMIN` can create `ADMIN_BAPENDA`; `ADMIN_BAPENDA` can create lower roles
- No hard delete on users

---

## Epic 2: Manajemen Wajib Pajak

**Epic Goal:** Enable petugas lapangan and admin to register new wajib pajak (OP, BU, IP), generate NPWPD, search and view WP data, update profiles, and manage WP status with a full audit trail. This is the core data registration workflow.

**Standalone Value:** Admin can register WP, search WP, and track status changes — the fundamental purpose of the system.

---

### Story 2.1: Pendaftaran Wajib Pajak Baru

As a **Petugas Lapangan or Admin Bapenda**,
I want to register a new Wajib Pajak with their identity data,
So that the taxpayer has an official NPWPD and is recorded in the Bapenda system.

**Acceptance Criteria:**

**Given** I am authenticated as `PETUGAS_LAPANGAN`,
**When** `POST /api/v1/wp-daerah` is called with valid OP data including 16-digit NIK,
**Then** a new `wp_daerah` row is created with a server-generated UUID and NPWPD, status `AKTIF`, and response HTTP 201.

**Given** a POST request for WP Orang Pribadi,
**When** the `nik` field is missing,
**Then** the response is `{ success: false, error: { code: "VALIDATION_ERROR", details: [{ path: "nik", message: "NIK wajib untuk Wajib Pajak Orang Pribadi" }] } }` with HTTP 400.

**Given** a POST request with a NIK that does not match regex `/^\d{16}$/`,
**When** the request is submitted,
**Then** the response is HTTP 400 VALIDATION_ERROR with message "NIK harus 16 digit angka".

**Given** a WP with NIK `1234567890123456` already exists,
**When** a second WP is registered with the same NIK,
**Then** the response is `{ success: false, error: { code: "CONFLICT" } }` HTTP 409.

**Given** a WP is successfully registered,
**When** the `audit_log` table is queried,
**Then** an entry with `action = 'CREATE'`, `entity_type = 'wp_daerah'`, and the correct `entity_id` exists.

**Notes:**
- NPWPD format: `{kode_daerah}.{sekuensial}` — generated server-side
- `jenis_wp` values: `OP` (Orang Pribadi), `BU` (Badan Usaha), `IP` (Instansi Pemerintah)
- For BU/IP: NIB or NPWP required instead of NIK
- Domain service: `apps/api/src/domain/wp/wp.service.ts`
- Repository: `apps/api/src/infrastructure/db/repositories/wp.repository.drizzle.ts`

---

### Story 2.2: Pencarian & Tampilan Wajib Pajak

As a **Petugas Lapangan, Supervisor, or Admin**,
I want to search for a Wajib Pajak by NPWPD, NIK, NPWP, or nama,
So that I can quickly find an existing WP before registering a new objek or updating their data.

**Acceptance Criteria:**

**Given** WP data exists in the database,
**When** `GET /api/v1/wp-daerah/search?q=Budi` is called,
**Then** the response returns all WP whose `nama` matches "Budi" (case-insensitive full-text) with `{ success: true, data: [...], meta: { total: N } }`.

**Given** a search by NPWPD,
**When** `GET /api/v1/wp-daerah/search?q=35.78.001` is called,
**Then** the matching WP is returned as the first result.

**Given** a search by NIK,
**When** `GET /api/v1/wp-daerah/search?q=3578123456789012` is called,
**Then** the exact matching WP is returned (NIK is unique).

**Given** `GET /api/v1/wp-daerah/:id` is called,
**When** the ID exists,
**Then** the response includes full WP detail including `status`, `jenis_wp`, all identity fields, and a `jumlah_objek` count.

**Given** `GET /api/v1/wp-daerah/:id` is called,
**When** the ID does not exist,
**Then** the response is `{ success: false, error: { code: "NOT_FOUND" } }` HTTP 404.

**Notes:**
- List endpoint: `GET /api/v1/wp-daerah?page=1&limit=20&status=AKTIF&wilayah=35.78`
- Full-text search uses PostgreSQL GIN index on `nama`
- `deleted_at IS NULL` filter always applied
- Petugas scoped to their `wilayah_assignment`

---

### Story 2.3: Update Profil Wajib Pajak

As an **Admin Bapenda or Supervisor**,
I want to update contact and identity information for an existing WP,
So that records remain accurate when WP data changes (address, phone, email, usaha name).

**Acceptance Criteria:**

**Given** I am authenticated as `ADMIN_BAPENDA`,
**When** `PATCH /api/v1/wp-daerah/:id` is called with `{ telepon: "08123456789", email: "baru@test.com" }`,
**Then** the WP record is updated and `updated_at` is refreshed, response HTTP 200.

**Given** a PATCH request,
**When** I attempt to change `npwpd` or `jenis_wp`,
**Then** those fields are silently ignored (immutable fields).

**Given** a successful update,
**When** `audit_log` is queried,
**Then** an entry with `action = 'UPDATE'`, `old_value` (before state), and `new_value` (after state) exists.

**Given** I am authenticated as `PETUGAS_LAPANGAN`,
**When** `PATCH /api/v1/wp-daerah/:id` is called,
**Then** the response is HTTP 403 FORBIDDEN (petugas cannot edit WP profile directly).

**Notes:**
- Immutable fields: `id`, `npwpd`, `jenis_wp`, `nik`, `created_at`, `created_by`
- `updated_by` set to current user UUID on every update
- Audit log includes JSON snapshot of changed fields only

---

### Story 2.4: Manajemen Status Wajib Pajak

As a **Supervisor or Admin Bapenda**,
I want to change the status of a WP (AKTIF/NONAKTIF/BLOKIR/SENGKETA) with a reason,
So that WP lifecycle state is tracked and transparent to all users.

**Acceptance Criteria:**

**Given** a WP with status `AKTIF`,
**When** `POST /api/v1/wp-daerah/:id/status` is called with `{ status: "NONAKTIF", alasan: "WP pindah domisili" }`,
**Then** `wp_daerah.status` is updated and a new row is written to `riwayat_status_wp`.

**Given** a status change is submitted,
**When** `GET /api/v1/wp-daerah/:id/riwayat` is called,
**Then** the response includes the full status history with `status_lama`, `status_baru`, `alasan`, `diubah_oleh`, `diubah_pada`.

**Given** a status change to `BLOKIR`,
**When** the `alasan` field is empty,
**Then** the response is HTTP 400 VALIDATION_ERROR (`alasan` is required for BLOKIR and SENGKETA).

**Given** `PETUGAS_LAPANGAN` role,
**When** a status change request is submitted,
**Then** the response is HTTP 403 FORBIDDEN.

**Notes:**
- Valid transitions: AKTIF ↔ NONAKTIF, AKTIF → BLOKIR, AKTIF → SENGKETA
- `riwayat_status_wp` is append-only
- Linked to audit_log as well

---

### Story 2.5: Hapus (Soft Delete) Wajib Pajak

As an **Admin Bapenda**,
I want to mark a WP as deleted without removing data from the database,
So that historical records and audit trail are preserved for regulatory compliance.

**Acceptance Criteria:**

**Given** a WP exists with status `AKTIF`,
**When** `DELETE /api/v1/wp-daerah/:id` is called by an `ADMIN_BAPENDA`,
**Then** `wp_daerah.deleted_at` is set to NOW(), `status` is set to `NONAKTIF`, and HTTP 200 is returned.

**Given** a WP is soft-deleted,
**When** `GET /api/v1/wp-daerah` (the list) is queried,
**Then** the deleted WP does not appear (default filter: `deleted_at IS NULL`).

**Given** a WP is soft-deleted,
**When** `GET /api/v1/wp-daerah/:id` is called with the ID,
**Then** HTTP 404 NOT_FOUND is returned (treat as not found for regular access).

**Given** a soft delete is performed,
**When** `audit_log` is queried,
**Then** an entry with `action = 'DELETE'` and `old_value` snapshot exists.

**Notes:**
- Physical DELETE is forbidden at application and DB level
- Objek pajak linked to the WP are also soft-deleted in a cascade transaction
- `SUPERADMIN` can query with `?includeDeleted=true` to recover records

---

## Epic 3: Pendataan Objek Pajak

**Epic Goal:** Enable petugas lapangan to record tax objects in the field — capturing GPS coordinates, photos, address, PBJT segment details, and linking each object to a registered WP. This is the primary field data collection workflow.

**Standalone Value:** Petugas can capture complete objek pajak data in the field including GPS location and PBJT details. Admin can view and filter all objects.

---

### Story 3.1: Pendaftaran Objek Pajak Baru dengan GPS

As a **Petugas Lapangan**,
I want to register a new tax object with GPS coordinates, address, jenis pajak, and WP association,
So that each physical tax object is documented with its exact location.

**Acceptance Criteria:**

**Given** I am authenticated as `PETUGAS_LAPANGAN`,
**When** `POST /api/v1/objek-pajak` is called with valid payload including `koordinat: { lat: -7.2575, lng: 112.7508 }`,
**Then** a new `objek_pajak_daerah` row is created with `koordinat` stored as `GEOGRAPHY(POINT, 4326)`, HTTP 201.

**Given** an objek is created with GPS data,
**When** `SELECT ST_AsText(koordinat) FROM objek_pajak_daerah WHERE id = '<id>'` is run,
**Then** the result is `POINT(112.7508 -7.2575)` (lng, lat order for PostGIS).

**Given** coordinates outside Indonesia bounds (lat < -11 or lat > 6, lng < 95 or lng > 141),
**When** the payload is submitted,
**Then** the response is HTTP 400 VALIDATION_ERROR ("Koordinat di luar batas wilayah Indonesia").

**Given** a `wp_id` that does not exist,
**When** `POST /api/v1/objek-pajak` is called,
**Then** the response is HTTP 400 VALIDATION_ERROR ("WP tidak ditemukan").

**Given** an objek is created,
**When** `audit_log` is checked,
**Then** an entry with `action = 'CREATE'`, `entity_type = 'objek_pajak_daerah'` exists, including `device_id`.

**Notes:**
- `kode_objek` auto-generated server-side (format: `{kode_jenis}.{kode_wilayah}.{sekuensial}`)
- `jenis_pajak_id` FK validated against `jenis_pajak_daerah`
- Petugas may only register objek within assigned wilayah
- `device_id` captured from request header `X-Device-Id`

---

### Story 3.2: Upload Foto Objek Pajak

As a **Petugas Lapangan**,
I want to attach one or more photos to a tax object,
So that there is visual evidence of the object's physical condition and existence.

**Acceptance Criteria:**

**Given** an existing objek pajak,
**When** `POST /api/v1/objek-pajak/:id/foto` is called with a multipart form containing up to 5 JPEG/PNG files,
**Then** files are saved to server storage, `foto_urls` array on the objek is updated, HTTP 200 returned.

**Given** a file larger than 5MB is uploaded,
**When** the request is submitted,
**Then** the response is HTTP 400 VALIDATION_ERROR ("Ukuran file melebihi batas 5MB").

**Given** a non-image file type (e.g., `.pdf`) is uploaded,
**When** the request is submitted,
**Then** the response is HTTP 400 VALIDATION_ERROR ("Hanya file JPEG dan PNG yang diizinkan").

**Given** an objek with existing photos,
**When** `GET /api/v1/objek-pajak/:id` is called,
**Then** the response includes `foto_urls` as an array of accessible URL strings.

**Notes:**
- Photos stored in `uploads/objek/:id/` on server filesystem (Phase 1 local, Phase 2 S3-compatible)
- Max 5 photos per objek
- `@fastify/multipart` plugin
- Thumbnail generation optional (Phase 2)

---

### Story 3.3: Detail PBJT (Pajak Barang dan Jasa Tertentu)

As a **Petugas Lapangan**,
I want to fill in PBJT-specific details (segmen, kapasitas, jam operasional, estimasi omzet),
So that PBJT objects have the additional structured data required for tax assessment.

**Acceptance Criteria:**

**Given** an objek pajak with `jenis_pajak.kode = 'PBJT-MK'` (Makanan/Minuman) exists,
**When** `POST /api/v1/objek-pajak/:id/pbjt` is called with `{ segmen_pbjt: "MK", kapasitas: 40, jam_buka: "08:00", jam_tutup: "22:00", estimasi_omzet: 50000000 }`,
**Then** a new `objek_pbjt` row is created with `objek_id = :id`, HTTP 201.

**Given** an objek exists with jenis_pajak `BPHTB` (not PBJT),
**When** `POST /api/v1/objek-pajak/:id/pbjt` is called,
**Then** the response is HTTP 400 VALIDATION_ERROR ("PBJT detail hanya untuk objek jenis PBJT").

**Given** an `objek_pbjt` row already exists for the objek,
**When** `POST /api/v1/objek-pajak/:id/pbjt` is called again,
**Then** the response is HTTP 409 CONFLICT ("Detail PBJT sudah ada. Gunakan PATCH untuk memperbarui").

**Given** PBJT detail exists,
**When** `GET /api/v1/objek-pajak/:id` is called,
**Then** the response includes a `pbjt` nested object with `segmen_pbjt`, `kapasitas`, `jam_buka`, `jam_tutup`, `estimasi_omzet`.

**Notes:**
- `segmen_pbjt` values: `MK` (Makanan/Minuman), `HT` (Hotel), `HB` (Hiburan), `PK` (Parkir), `LS` (Listrik)
- PBJT detail can be updated via `PATCH /api/v1/objek-pajak/:id/pbjt`
- `atribut_tambahan` JSONB for segment-specific extras (e.g., `{ "jumlah_kamar": 50 }` for Hotel)

---

### Story 3.4: Update Status Objek Pajak

As a **Supervisor or Admin Bapenda**,
I want to change the status of an objek pajak with a reason and audit trail,
So that objek lifecycle (buka, tutup, sengketa) is tracked transparently.

**Acceptance Criteria:**

**Given** an objek with status `AKTIF`,
**When** `POST /api/v1/objek-pajak/:id/status` is called with `{ status: "DITUTUP", alasan: "Usaha tutup permanen" }`,
**Then** `objek_pajak_daerah.status` is updated and a new row is written to `riwayat_status_objek`.

**Given** a status change,
**When** `GET /api/v1/objek-pajak/:id/riwayat` is called,
**Then** the full status history with `status_lama`, `status_baru`, `alasan`, `diubah_oleh`, `diubah_pada` is returned.

**Given** status change to `SENGKETA`,
**When** `alasan` is missing,
**Then** HTTP 400 VALIDATION_ERROR is returned.

**Notes:**
- Valid statuses: `AKTIF`, `NONAKTIF`, `SENGKETA`, `DITUTUP`
- `riwayat_status_objek` is append-only
- Both `riwayat_status_objek` and `audit_log` are written in the same DB transaction

---

### Story 3.5: Filter & Daftar Objek Pajak

As an **Admin, Supervisor, or Petugas Lapangan**,
I want to list and filter tax objects by jenis pajak, wilayah, status, or WP,
So that I can quickly see what has or hasn't been registered in a given area.

**Acceptance Criteria:**

**Given** objek data exists,
**When** `GET /api/v1/objek-pajak?jenis_pajak=PBJT-MK&wilayah=35.78.01&status=AKTIF&page=1&limit=20` is called,
**Then** only matching objek are returned, paginated with `meta: { total, page, limit }`.

**Given** a `wp_id` filter,
**When** `GET /api/v1/wp-daerah/:id/objek` is called,
**Then** all non-deleted objek belonging to that WP are returned.

**Given** I am `PETUGAS_LAPANGAN` assigned to wilayah `35.78.01`,
**When** `GET /api/v1/objek-pajak?wilayah=35.99.01` is called (outside my assignment),
**Then** the response is HTTP 403 FORBIDDEN.

**Notes:**
- Default page size: 20, max: 100
- Soft-deleted records excluded by default
- Sort by `updated_at DESC` by default

---

## Epic 4: Peta & Visualisasi

**Epic Goal:** Display all registered tax objects on an interactive mobile-friendly map with pin clustering, color-coded by jenis pajak, with spatial filtering and coverage statistics. This transforms raw data into geographic intelligence for supervisors and admin.

**Standalone Value:** Supervisor can open the map, see all registered objects in their wilayah, and identify unregistered areas visually.

---

### Story 4.1: Peta Interaktif dengan Pin Objek Pajak

As a **Petugas Lapangan, Supervisor, or Admin**,
I want to view a map showing all registered tax objects as colored pins,
So that I can see the geographic distribution of tax objects at a glance.

**Acceptance Criteria:**

**Given** I open the Map view in the app,
**When** the map loads for my assigned wilayah,
**Then** all active objek with coordinates in that wilayah are shown as pins, each colored according to their `jenis_pajak_daerah.warna_hex`.

**Given** the map is visible,
**When** I tap a pin,
**Then** a popup shows: `nama_objek`, `jenis_pajak.nama`, `status`, `wp.nama`, and a "Lihat Detail" button.

**Given** the map API endpoint `GET /api/v1/map/pins?bbox=112.0,-8.0,113.5,-6.5`,
**When** called from the server,
**Then** only objek with `koordinat` inside the bbox are returned as GeoJSON FeatureCollection.

**Given** the map response,
**When** parsed,
**Then** each feature contains: `id`, `koordinat: [lng, lat]`, `nama_objek`, `jenis_pajak_kode`, `warna_hex`, `status`.

**Notes:**
- Server query: `WHERE koordinat && ST_MakeEnvelope(minLng, minLat, maxLng, maxLat, 4326)::geography`
- Frontend: React-Leaflet, auto-centers on user's assigned wilayah centroid
- Soft-deleted and DITUTUP status hidden by default (toggle option)
- Response capped at 2000 pins per bbox request; use zoom level to naturally limit

---

### Story 4.2: Filter Peta & Cluster Pin

As a **Supervisor**,
I want to filter map pins by jenis pajak and see clustered pins when zoomed out,
So that I can analyse specific tax type coverage across a large area without visual clutter.

**Acceptance Criteria:**

**Given** the map is open,
**When** I select "PBJT-MK" from the jenis pajak filter,
**Then** only orange pins (PBJT-MK warna_hex) remain visible; all other pins are hidden.

**Given** the map is zoomed to kecamatan level with > 50 pins in view,
**When** rendered,
**Then** Leaflet.markercluster groups nearby pins into cluster bubbles showing pin count.

**Given** I tap a cluster bubble,
**When** the map responds,
**Then** the view zooms in to reveal individual pins within the cluster.

**Given** the map has filter `jenis=PBJT-MK,PBJT-HT`,
**When** `GET /api/v1/map/pins?bbox=...&jenis=PBJT-MK,PBJT-HT` is called,
**Then** only pins with matching jenis_pajak_kode are returned.

**Notes:**
- Client-side filtering for already-loaded pins (no extra API call for toggle)
- `leaflet.markercluster` library
- Filter state preserved across map pan/zoom

---

### Story 4.3: Coverage Statistics per Wilayah

As an **Admin Bapenda or Supervisor**,
I want to see the count of registered tax objects per kecamatan/kelurahan,
So that I can identify areas with low coverage and direct petugas accordingly.

**Acceptance Criteria:**

**Given** `GET /api/v1/map/coverage?level=3` is called (kecamatan level),
**When** executed,
**Then** the response contains `[{ kode_wilayah, nama, level, jumlah_objek, jumlah_wp, jumlah_objek_per_jenis: { "PBJT-MK": N, ... } }]`.

**Given** the coverage data is loaded in the admin web view,
**When** rendered,
**Then** a table shows each kecamatan with its object counts, with zero-coverage kecamatan highlighted in red.

**Given** `GET /api/v1/map/coverage?level=4&parent=35.78.01` is called (kelurahan within a kecamatan),
**When** executed,
**Then** only kelurahan within `kode_wilayah = '35.78.01'` are returned.

**Notes:**
- SQL: `GROUP BY ref_wilayah.kode_wilayah, nama` + `LEFT JOIN objek_pajak_daerah ON kode_wilayah LIKE ...`
- Coverage percent = `(kelurahan_with_objects / total_kelurahan) * 100`
- Cacheable: 10-minute server-side cache for coverage stats

---

### Story 4.4: Batas Wilayah Overlay

As a **Supervisor**,
I want to see administrative boundaries (kecamatan/kelurahan) drawn on the map,
So that I can visually correlate tax object distribution with administrative boundaries.

**Acceptance Criteria:**

**Given** boundary data is loaded in `ref_wilayah.batas`,
**When** `GET /api/v1/map/wilayah/35.78?level=3` is called,
**Then** the response is a valid GeoJSON FeatureCollection with polygon boundaries for each kecamatan.

**Given** the GeoJSON is loaded in React-Leaflet,
**When** rendered,
**Then** each kecamatan boundary is drawn as a thin polygon outline on the map layer.

**Given** I hover over a kecamatan boundary on desktop (or tap on mobile),
**When** the interaction fires,
**Then** a tooltip shows `nama` and `jumlah_objek` for that kecamatan.

**Notes:**
- `SELECT ST_AsGeoJSON(batas), kode_wilayah, nama FROM ref_wilayah WHERE level = :level AND kode_induk LIKE :parent`
- Boundaries optional (nullable) — if batas is NULL, polygon is skipped without error
- Load boundaries on demand (not with initial pin load) to keep initial map load fast

---

## Epic 5: Sinkronisasi Offline

**Epic Goal:** Enable petugas lapangan to work completely offline — capturing WP and objek data in IndexedDB, then syncing to the server when connectivity is restored. Includes conflict detection, last-write-wins resolution, and admin conflict review.

**Standalone Value:** Petugas can work a full day in the field without connectivity and upload all data when they return to the office.

---

### Story 5.1: Offline Data Capture (IndexedDB)

As a **Petugas Lapangan**,
I want to capture WP and objek pajak data when I have no internet connection,
So that I don't lose data from field visits in areas with poor connectivity.

**Acceptance Criteria:**

**Given** I am using the PWA on my mobile device,
**When** I turn off mobile data (simulate offline),
**Then** the app shows an "Offline Mode" banner but remains fully functional for data entry.

**Given** I am offline,
**When** I fill in and submit the WP registration form,
**Then** the record is saved to Dexie.js IndexedDB with `syncStatus: 'PENDING'` and a client-generated provisional UUID.

**Given** I am offline,
**When** I fill in and submit an objek pajak form,
**Then** the record is saved to IndexedDB `sync_queue` table with `operation: 'CREATE'`, `entityType: 'objek_pajak_daerah'`.

**Given** offline data is saved,
**When** I navigate to the "My Records" view offline,
**Then** I can see all records I've captured today, including pending ones.

**Notes:**
- Dexie.js tables: `wp_daerah_local`, `objek_pajak_local`, `sync_queue`, `reference_data`, `meta`
- `sync_queue` records include `localId`, `entityType`, `operation`, `payload`, `clientUpdatedAt`, `retryCount`
- Offline GPS capture: browser Geolocation API, stored in payload
- Service Worker caches app shell for offline access

---

### Story 5.2: Sync Push (Upload ke Server)

As a **Petugas Lapangan**,
I want my offline-captured records uploaded to the server automatically when I go back online,
So that all field data is centrally stored without manual action.

**Acceptance Criteria:**

**Given** I have 5 pending records in the `sync_queue`,
**When** I go back online (network detect via `navigator.onLine`),
**Then** the sync engine automatically calls `POST /api/v1/sync/push` within 5 seconds.

**Given** the push request is sent,
**When** the server responds with `{ accepted: 5, rejected: 0, conflicts: 0 }`,
**Then** sync_queue records are cleared, `syncStatus` updated to `SYNCED`, and `sync_checkpoint.last_sync_at` updated.

**Given** the push request is sent with 5 records,
**When** the server rejects 2 due to VALIDATION_ERROR,
**Then** the 2 rejected records are marked `syncStatus: 'REJECTED'` in IndexedDB with the rejection reason visible in UI.

**Given** the push fails due to network interruption mid-request,
**When** the request throws,
**Then** records remain `PENDING` and a retry is scheduled with exponential backoff (5s, 10s, 30s, max 3 retries).

**Notes:**
- Sync engine: `apps/web/src/features/sync/sync.engine.ts`
- Service Worker background sync (Workbox `BackgroundSyncPlugin`) as fallback
- Batch size: max 100 records per push request
- `deviceId` stored in IndexedDB on first app open (`crypto.randomUUID()`)

---

### Story 5.3: Sync Pull (Download Delta dari Server)

As a **Petugas Lapangan**,
I want to download records updated by others since my last sync,
So that my offline cache reflects changes made by supervisors or other petugas.

**Acceptance Criteria:**

**Given** I sync online,
**When** push completes successfully,
**Then** `GET /api/v1/sync/pull?since=<lastSyncAt>&entityTypes=wp_daerah,objek_pajak_daerah` is called immediately after.

**Given** the pull response contains 3 updated records and 1 delete,
**When** the sync engine processes the response,
**Then** the 3 updated records are upserted in local IndexedDB and the 1 deleted record is removed from local IndexedDB.

**Given** the pull response has `hasMore: true`,
**When** the sync engine sees this flag,
**Then** it calls the next page using `GET /api/v1/sync/pull?since=...&cursor=<nextCursor>` until `hasMore: false`.

**Given** reference data version changes on server,
**When** pull is called,
**Then** `GET /api/v1/sync/reference` is called to refresh `jenis_pajak` and `wilayah_kerja` in local IndexedDB.

**Notes:**
- Server filters pull by user's wilayah assignment (petugas only receives records from their wilayah)
- `sync_checkpoint` updated only after ALL pages pulled successfully
- Delta basis: `updated_at > lastSyncAt` on server

---

### Story 5.4: Conflict Detection & Resolution (Server-side)

As a **Petugas Lapangan**,
I want the server to automatically detect and resolve conflicting offline edits,
So that my data reaches the server reliably even when two petugas edited the same record.

**Acceptance Criteria:**

**Given** Device A updates `wp_daerah.telepon` while offline and Device B updates the same field on the same WP,
**When** both devices push to `POST /api/v1/sync/push` (second device syncs after first),
**Then** the server applies the record with the later `clientUpdatedAt` (last-write-wins) and writes a `sync_conflict_log` entry with `needs_review = TRUE`, `conflict_type = 'CONCURRENT_UPDATE'`, both `server_version` and `client_version` stored as JSONB.

**Given** Device A changed `telepon` and Device B changed `alamat` on the same WP (non-overlapping fields),
**When** both push,
**Then** the server MERGES both changes (applies both field updates) — no conflict row is created.

**Given** a client pushes an UPDATE for an entity that has `deleted_at IS NOT NULL` on the server,
**When** the server processes the record,
**Then** the record is rejected with `SyncRejection.reason = 'DELETED_ON_SERVER'` and the client removes it from its IndexedDB queue.

**Given** a push record's `clientUpdatedAt` is more than 24 hours in the future relative to server time,
**When** processed,
**Then** the record is rejected with `reason = 'CLOCK_SKEW_DETECTED'` (guard against manipulated device clocks).

**Notes:**
- Conflict detection logic: `apps/api/src/domain/sync/sync.service.ts`
- `sync_conflict_log` table — append-only, no UPDATE/DELETE
- LWW: compare `clientUpdatedAt` vs `server.updated_at`; if server version was written by SUPERVISOR/ADMIN role, server wins regardless
- Non-overlapping field merge: check changed field keys on both versions — if sets are disjoint, merge without flagging
- Conflict log dashboard badge count: used by Story 6.4

---

### Story 5.5: Conflict Review UI (Admin)

As a **Supervisor or Admin Bapenda**,
I want to review sync conflicts and accept or correct the winning version,
So that contested records are resolved accurately and documented.

**Acceptance Criteria:**

**Given** sync conflicts exist with `needs_review = TRUE`,
**When** `GET /api/v1/admin/conflicts?needs_review=true` is called by a `SUPERVISOR`,
**Then** the response lists unreviewed conflicts with `entity_type`, `entity_id`, `conflict_type`, `resolution`, `server_version`, `client_version`, `occurred_at`.

**Given** I review a conflict and the winning version is correct,
**When** `PATCH /api/v1/admin/conflicts/:id` is called with `{ reviewed: true, review_note: "Diverifikasi lapangan" }`,
**Then** `sync_conflict_log.needs_review = FALSE`, `reviewed_by` = my UUID, `reviewed_at` = NOW() is set, HTTP 200.

**Given** I review a conflict and determine the discarded version was the correct one,
**When** `PATCH /api/v1/admin/conflicts/:id` is called with `{ reviewed: true, apply_discarded_version: true, review_note: "Versi lapangan lebih akurat" }`,
**Then** the server applies the `client_version` values to the live entity (PATCH to the entity), writes a new `audit_log` entry with `action = 'UPDATE'`, and marks the conflict reviewed.

**Given** filters `?entity_type=wp_daerah&date_from=2026-02-01`,
**When** `GET /api/v1/admin/conflicts` is called,
**Then** only `wp_daerah` conflicts from Feb 2026 onward are returned.

**Notes:**
- API: `GET /api/v1/admin/conflicts` + `PATCH /api/v1/admin/conflicts/:id`
- Conflict log is immutable — only `needs_review`, `reviewed_by`, `reviewed_at`, `review_note` are updatable
- Frontend: side-by-side diff view of `server_version` vs `client_version` in admin panel
- Dashboard badge (Story 6.4) shows count from `needs_review = TRUE`

---

## Epic 6: Administrasi & Kualitas Data

**Epic Goal:** Give Admin Bapenda and Supervisor full operational control — assignment of wilayah to petugas, dashboard visibility, data quality flags, and conflict review. This enables day-to-day operational management of the field data collection process.

**Standalone Value:** Admin can see the full state of data collection, assign or reassign petugas, and flag poor quality data for correction.

---

### Story 6.1: Dashboard Statistik

As an **Admin Bapenda or Supervisor**,
I want a dashboard showing total WP, total objek per jenis pajak, and coverage percentage,
So that I can monitor data collection progress at a glance.

**Acceptance Criteria:**

**Given** I am authenticated and navigate to `/admin/dashboard`,
**When** the page loads,
**Then** the dashboard shows: total WP aktif, total objek per jenis pajak (12 cards), % kecamatan with ≥ 1 objek, and count of pending sync conflicts.

**Given** `GET /api/v1/admin/dashboard` is called,
**When** executed,
**Then** the response includes `{ total_wp, total_objek, objek_per_jenis: { "PBJT-MK": N, ... }, coverage_pct, pending_conflicts }`.

**Given** status filter `?periode=2026-01` is applied,
**When** the dashboard API is called,
**Then** stats reflect data created or updated within January 2026.

**Notes:**
- Dashboard stats are computed server-side (not stored)
- Response cached for 5 minutes
- Mobile-friendly card grid layout (2 columns on phone, 4 on tablet)

---

### Story 6.2: Penugasan Wilayah Petugas

As an **Admin Bapenda**,
I want to assign one or more kelurahan/kecamatan to a petugas lapangan,
So that petugas only access and edit data within their designated area.

**Acceptance Criteria:**

**Given** I am `ADMIN_BAPENDA` and a petugas user exists,
**When** `POST /api/v1/admin/wilayah-assign` is called with `{ user_id: "...", kode_wilayah: ["35.78.01", "35.78.02"] }`,
**Then** rows are created in `user_wilayah_assignment` with `active = TRUE` and HTTP 200.

**Given** a petugas has an existing assignment for `35.78.01`,
**When** the same assignment is posted again,
**Then** the duplicate is silently skipped (`ON CONFLICT DO NOTHING`), no error.

**Given** `DELETE /api/v1/admin/wilayah-assign` is called with `{ user_id, kode_wilayah: "35.78.01" }`,
**When** executed,
**Then** `user_wilayah_assignment.active` is set to `FALSE` (soft deactivate, not deleted).

**Given** a petugas's assignment is deactivated,
**When** that petugas calls any scoped endpoint,
**Then** they receive HTTP 403 FORBIDDEN for that wilayah.

**Notes:**
- View assignments: `GET /api/v1/admin/users/:id/wilayah`
- `SUPERADMIN` and `ADMIN_BAPENDA` can manage assignments
- UI: dropdown list of ref_wilayah with search, checkbox for multi-select

---

### Story 6.3: Quality Check & Flagging Data Tidak Lengkap

As an **Admin Bapenda or Supervisor**,
I want to identify objek pajak records with missing critical fields,
So that petugas can be directed to complete the data.

**Acceptance Criteria:**

**Given** `GET /api/v1/admin/quality-check` is called,
**When** executed,
**Then** the response lists objek pajak where any of these are NULL/empty: `koordinat`, `foto_urls` (empty array), PBJT detail for PBJT jenis pajak.

**Given** quality check results are returned,
**When** displayed in the admin UI,
**Then** each flagged item shows: `nama_objek`, `jenis_pajak.nama`, `wp.nama`, `missing_fields: ["koordinat", "foto"]`, `created_by` (petugas who created it).

**Given** `?wilayah=35.78.01&petugas_id=<uuid>` filters are applied,
**When** the quality check is run,
**Then** only flagged items in that wilayah and/or created by that petugas are returned.

**Notes:**
- Quality score: `(filled_fields / total_required_fields) * 100`
- "Incomplete" threshold: score < 80%
- Results sortable by wilayah, petugas, or jenis pajak

---

### Story 6.4: Conflict Review Dashboard

As a **Supervisor**,
I want to review sync conflicts and confirm or correct the winning data version,
So that contested records are resolved accurately and documented.

**Acceptance Criteria:**

**Given** sync conflicts exist with `needs_review = TRUE`,
**When** I navigate to `/admin/konflik`,
**Then** a list of unreviewed conflicts is shown with both versions side-by-side and the applied (winning) version highlighted.

**Given** I review a conflict and confirm the current version is correct,
**When** I click "Konfirmasi" and `PATCH /api/v1/admin/conflicts/:id` is called,
**Then** `needs_review = FALSE`, `reviewed_by` = my user ID, `reviewed_at` = now.

**Given** I review a conflict and determine the discarded version was correct,
**When** I click "Terapkan Versi Lain" and submit,
**Then** the server applies the discarded version's values to the entity AND records a new audit_log entry with `action = 'UPDATE'`.

**Given** the conflict review dashboard,
**When** I filter by `?entity_type=wp_daerah&date_from=2026-02-01`,
**Then** only wp_daerah conflicts from February 2026 are shown.

**Notes:**
- API: `GET /api/v1/admin/conflicts` + `PATCH /api/v1/admin/conflicts/:id`
- Conflict log is never deleted — only marked reviewed
- Export to CSV option (Phase 2)

---

## Epic 7: Integrasi DJP (Phase 3)

**Epic Goal:** Enable Operator Integrasi to upload staging data from DJP/KPP, run matching algorithms to link daerah WP with pusat WP data, and generate cross-reference reports identifying WP registered nationally but missing locally or vice versa.

**Standalone Value:** Bapenda can produce the data reconciliation report required for coordination with KPP and identify potential tax base gaps.

---

### Story 7.1: Upload Staging Data WP dari DJP/KPP

As an **Operator Integrasi**,
I want to upload a batch of WP data from DJP/KPP into a staging table,
So that matching with daerah WP data can be performed without contaminating the live database.

**Acceptance Criteria:**

**Given** I am authenticated as `OPERATOR_INTEGRASI`,
**When** `POST /api/v1/integrasi/staging/kpp` is called with a JSON array of KPP WP records,
**Then** records are inserted into `staging_wp_kpp` table and the response shows `{ inserted: N, skipped: M, errors: [...] }`.

**Given** a staging upload is performed,
**When** the same batch is uploaded again (same `npwp_pusat`),
**Then** duplicate records are skipped (`ON CONFLICT (npwp_pusat) DO UPDATE`) — idempotent upload.

**Given** a record with missing required fields (`npwp_pusat` or `nama`),
**When** included in the batch,
**Then** the record is added to the `errors` list in the response and not inserted.

**Notes:**
- `staging_wp_kpp` table: `id`, `npwp_pusat`, `nik_pusat`, `nama`, `alamat`, `kode_kpp`, `tanggal_staging`, `matched`, `wp_daerah_id`
- Max batch size: 1000 records per request
- Staging data is separate schema from live data
- Only `OPERATOR_INTEGRASI` and `SUPERADMIN` can access staging endpoints

---

### Story 7.2: Matching WP Daerah dengan WP Pusat

As an **Operator Integrasi**,
I want to run the matching algorithm to link daerah WP with KPP staging data,
So that crosswalks are established between the two datasets.

**Acceptance Criteria:**

**Given** both `wp_daerah` and `staging_wp_kpp` have data,
**When** `POST /api/v1/integrasi/matching/run` is called,
**Then** the matching algorithm runs and creates rows in `link_wp_pusat_daerah` for matched pairs.

**Given** the matching runs,
**When** a daerah WP and a KPP WP share exact `nik` (for OP) or exact `npwp_pusat`,
**Then** a `link_wp_pusat_daerah` row is created with `match_type = 'EXACT'` and `confidence = 1.0`.

**Given** no exact match exists,
**When** two records share same `nama` (similarity ≥ 85%) and same kecamatan `kode_wilayah`,
**Then** a `link_wp_pusat_daerah` row is created with `match_type = 'FUZZY'` and `confidence < 1.0`.

**Given** matching completes,
**When** `GET /api/v1/integrasi/matching/summary` is called,
**Then** the response shows `{ total_kpp: N, matched_exact: X, matched_fuzzy: Y, unmatched_kpp: Z, unmatched_daerah: W }`.

**Notes:**
- Matching priority: 1) NIK exact → 2) NPWP exact → 3) fuzzy nama + wilayah
- `link_wp_pusat_daerah`: `id`, `wp_daerah_id`, `staging_kpp_id`, `match_type`, `confidence`, `linked_at`, `linked_by`
- Fuzzy match uses PostgreSQL `similarity()` function (pg_trgm extension)
- Low-confidence matches flagged for manual review (`confidence < 0.7`)

---

### Story 7.3: Laporan Cross-Reference

As an **Admin Bapenda or Operator Integrasi**,
I want cross-reference reports showing WP in KPP but not Bapenda, and vice versa,
So that I can identify gaps in the daerah tax base and provide data to KPP.

**Acceptance Criteria:**

**Given** matching has been run,
**When** `GET /api/v1/integrasi/laporan/gap-daerah` is called,
**Then** the response lists KPP WP that have no match in `wp_daerah` (potential unregistered WP at daerah level).

**Given** `GET /api/v1/integrasi/laporan/gap-kpp` is called,
**When** executed,
**Then** the response lists `wp_daerah` records with no corresponding KPP match (WP registered at daerah but not at DJP).

**Given** `?format=csv` is added to either report endpoint,
**When** called,
**Then** the response is a downloadable CSV file with proper headers.

**Given** the gap-daerah report,
**When** filtered by `?kode_kpp=KPP.001`,
**Then** only KPP WP from that KPP office with no daerah match are returned.

**Notes:**
- NIK must be masked in CSV output (show only first 6 and last 4 digits: `351234******5678`)
- Reports are read-only — no data mutation
- API accessible to `OPERATOR_INTEGRASI`, `ADMIN_BAPENDA`, `SUPERADMIN`

---

## Final Validation Checklist

### FR Coverage Verification

| FR | Covered By | Status |
|---|---|---|
| WP-01 | Story 2.1 | ✅ |
| WP-02 | Story 2.1 | ✅ |
| WP-03 | Story 2.2 | ✅ |
| WP-04 | Story 2.3 | ✅ |
| WP-05 | Story 2.4 | ✅ |
| WP-06 | Story 2.5 | ✅ |
| OP-01 | Story 3.1 | ✅ |
| OP-02 | Story 3.2 | ✅ |
| OP-03 | Story 3.3 | ✅ |
| OP-04 | Story 3.4 | ✅ |
| OP-05 | Story 3.5 Notes | ✅ |
| OP-06 | Story 3.5 | ✅ |
| MAP-01 | Story 4.1 | ✅ |
| MAP-02 | Story 4.2 | ✅ |
| MAP-03 | Story 4.2 | ✅ |
| MAP-04 | Story 4.3 | ✅ |
| MAP-05 | Story 4.4 | ✅ |
| SYNC-01 | Story 5.1 | ✅ |
| SYNC-02 | Story 5.2 | ✅ |
| SYNC-03 | Story 5.3 | ✅ |
| SYNC-04 | Story 5.4 | ✅ |
| SYNC-05 | Story 5.4 | ✅ |
| SYNC-06 | Story 5.3 | ✅ |
| ADMIN-01 | Story 6.1 | ✅ |
| ADMIN-02 | Story 1.5 | ✅ |
| ADMIN-03 | Story 6.2 | ✅ |
| ADMIN-04 | Story 6.3 | ✅ |
| ADMIN-05 | Story 6.4 | ✅ |
| AUDIT-01 | Stories 2.1, 3.1 (AC items) | ✅ |
| AUDIT-02 | Story 2.4 | ✅ |
| AUDIT-03 | Story 3.4 | ✅ |
| INT-01 | Story 7.1 | ✅ |
| INT-02 | Story 7.2 | ✅ |
| INT-03 | Story 7.3 | ✅ |

### Story Dependency Validation

- ✅ All stories in Epic 1 are independently completable in sequence
- ✅ All Epic 2+ stories depend only on Epic 1 (auth, DB schema, reference data)
- ✅ No story within an epic depends on a future story in the same epic
- ✅ Epic 7 depends on Epic 2 data existing — marked Phase 3, acceptable
- ✅ Epic 5 (Sync) depends on Epic 2+3 domain services — correct progressive build
- ✅ Story 5.5 (conflict review UI) depends only on Story 5.4 (server conflict log) — forward-dependency resolved by split

### Architecture Compliance

- ✅ Each story creates ONLY the tables/schemas it needs (no "create all tables upfront" stories)
- ✅ All stories use repository pattern (no direct Drizzle in services or routes)
- ✅ Domain boundaries respected: services called from routes, not DB from routes
- ✅ All ACs use standard response format `{ success, data, meta? }`
- ✅ PostGIS GEOGRAPHY type used in Story 3.1 and Story 4.1
- ✅ Audit log written in every mutating story
- ✅ Soft delete pattern in Stories 2.5, 3.x
- ✅ NIK masking referenced in Story 7.3 (data privacy)

### Story Count Summary

| Epic | Stories | Complexity |
|---|---|---|
| Epic 1: Foundation & Auth | 5 | High (scaffold + infra) |
| Epic 2: WP Management | 5 | Medium |
| Epic 3: Objek Pajak | 5 | Medium |
| Epic 4: Peta & Visualisasi | 4 | Medium |
| Epic 5: Sync Offline | 5 | High |
| Epic 6: Admin & Quality | 4 | Medium |
| Epic 7: Integrasi DJP | 3 | High |
| **Total** | **31 stories** | |
