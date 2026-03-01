---
stepsCompleted: [1, 2, 3, 4, 5, 6, 7, 8]
inputDocuments:
  - prd.md
  - product-brief.md
  - domain-research-spec.md
  - technical-research-implementation.md
workflowType: architecture
project_name: pendataan-wp
user_name: Yusuf - Tiga Sama
date: 2026-02-28
status: complete
---

# Architecture Decision Document — pendataan-wp

**Author:** Yusuf - Tiga Sama
**Date:** 2026-02-28
**Status:** Complete
**PRD Reference:** `_bmad-output/planning-artifacts/prd.md`

---

## 1. Project Context & Architectural Constraints

### 1.1 Requirements Summary (from PRD)

| Category | Count | Key Items |
|---|---|---|
| Functional Requirements | 40+ | WP management, objek pajak, peta/GIS, offline sync, admin, audit, integrasi DJP |
| Non-Functional Requirements | 20+ | Performance, security, reliability, scalability, usability mobile-first |
| Regulatory Constraints | 4 | UU 1/2022, PP 35/2023, Pedum PDRD DJPK, UU ITE/PP 71/2019 |
| Tax Types | 12 | PBJT (5 segmen), BPHTB, Reklame, Air Tanah, MBLB, SBW, Opsen PKB/BBNKB |

### 1.2 Architectural Drivers

| Driver | Impact |
|---|---|
| **Mobile/Tablet-first** | UI layer must be touch-optimized; API designed for mobile consumption |
| **Offline-first** | Client must store + sync; conflict resolution required; sync protocol, not just REST CRUD |
| **Geospatial / GIS** | PostGIS extension required; GEOGRAPHY type; spatial indexes; map tile service |
| **Regulatory data integrity** | 1 WP = 1 NPWPD enforced at DB level; NIK/NPWP validation; soft delete only |
| **Audit trail immutable** | Append-only AUDIT_LOG; no update/delete on audit records |
| **DJP integration (Phase 3)** | Staging tables, matching algorithm, cross-reference queries |
| **Domain-first code structure** | Decouple business logic from HTTP framework to allow partial Go migration later |
| **TypeScript end-to-end** | Shared types between backend and frontend where possible |

### 1.3 Constraints

- **No Next.js** — React SPA/PWA only, no SSR
- **No PBB-P2** — no entities, tables, or routes related to PBB
- **PostgreSQL as single source of truth** — no secondary NoSQL store
- **Single repo or monorepo** — backend + frontend in one repository, organized by workspace
- **Node.js ≥ 20** for backend

---

## 2. Technology Stack Decisions

### 2.1 Stack Overview

| Layer | Technology | Version | Decision Rationale |
|---|---|---|---|
| **Language** | TypeScript | 5.x (strict) | Shared types E2E, safety, tooling |
| **Backend Runtime** | Node.js | 20 LTS | Stable, fast, wide ecosystem |
| **Backend Framework** | Fastify | 4.x | Fastest Node.js framework, excellent TypeScript support, plugin architecture aligns with domain-first design, schema-based validation built-in |
| **Database** | PostgreSQL | 16+ | Required (user spec), robust, ACID, mature |
| **GIS Extension** | PostGIS | 3.x | Native geospatial on PostgreSQL, GEOGRAPHY type, spatial indexes |
| **ORM / Query Builder** | Drizzle ORM | 0.30+ | TypeScript-native, zero-abstraction, explicit queries, lightweight, works excellently with PostGIS raw SQL escape hatches |
| **Frontend Framework** | React | 18.x | User spec, component ecosystem |
| **Frontend Build** | Vite | 5.x | Fast HMR, ESM-native, PWA plugin available |
| **PWA** | vite-plugin-pwa + Workbox | latest | Service worker, offline cache, background sync |
| **Offline DB (client)** | Dexie.js | 3.x | IndexedDB wrapper, TypeScript-friendly, bulk ops for sync |
| **Maps (client)** | Leaflet + React-Leaflet | 1.9.x + 4.x | Open source, lightweight, mobile-friendly, no API key required |
| **Maps (tiles)** | OpenStreetMap tiles or self-hosted | — | Free, no vendor lock-in |
| **Auth** | JWT (access token) + refresh token | — | Stateless, mobile-friendly |
| **Validation** | Zod | 3.x | TypeScript-first schema validation, shared between FE/BE |
| **Testing** | Vitest | 1.x | Vite-native, fast, Jest-compatible API |
| **HTTP Client** | Ky or fetch (native) | — | Lightweight, no Axios |
| **Container (Dev)** | Docker Compose | v2 | PostgreSQL + PostGIS local dev |
| **Linting** | ESLint + TypeScript ESLint | 8.x + 7.x | Strict mode |
| **Formatting** | Prettier | 3.x | Standard formatting |

### 2.2 Fastify Decision Detail

Fastify chosen over NestJS because:
- Lower overhead for domain-first architecture (NestJS forces its own DI/module system that competes with domain structure)
- Native Zod/JSON-Schema validation via `@fastify/type-provider-zod`
- Plugin system is additive, not prescriptive
- Better performance (critical for sync API under load)
- Simpler to migrate routes later if services split to Go

### 2.3 Drizzle ORM Decision Detail

Drizzle chosen over Prisma because:
- SQL-transparent: queries are explicit, no N+1 surprises
- PostGIS spatial functions callable via `sql` template literal without ORM fighting
- Lighter runtime footprint (no Prisma engine binary)
- Drizzle schema = TypeScript types directly
- Migration via `drizzle-kit` (similar DX to Prisma migrate)

---

## 3. Core Architectural Decisions

### 3.1 Architecture Pattern: Domain-First Monolith

```
Presentation Layer (Fastify routes / React components)
        ↓
Application Layer (Services / Use Cases)
        ↓
Domain Layer (Entities / Business Rules / Repository Interfaces)
        ↓
Infrastructure Layer (DB Repositories / External APIs / File Storage)
```

**Rule:** Business logic NEVER depends on Fastify or React. Dependencies point inward (domain knows nothing about HTTP).

### 3.2 API Design: REST + Sync API

| API Type | Purpose | Notes |
|---|---|---|
| **REST CRUD** | Standard admin/web operations | JSON, versioned `/api/v1/` |
| **Sync API** | Mobile offline sync | `POST /api/v1/sync/push` (bulk upload), `GET /api/v1/sync/pull` (delta download) |

---

### 3.2a Offline Sync Protocol (Formal Specification)

#### Overview

The sync protocol is a **two-phase push/pull** design. It is NOT a CRDT — it uses **optimistic last-write-wins** (LWW) with **conflict flagging** for human review.

#### Client State Machine

```
[ONLINE idle]
  │  connectivity lost
  ▼
[OFFLINE working]
  │  every write → append to sync_queue (Dexie)
  │  connectivity restored
  ▼
[SYNCING]
  ├─→ Phase 1: PUSH  POST /api/v1/sync/push
  │         wait for 200 OK
  ├─→ Phase 2: PULL  GET /api/v1/sync/pull?since=<checkpoint>
  │         merge server records into local IndexedDB
  └─→ Update sync_checkpoint.last_sync_at
  │
  ▼
[ONLINE idle]
```

#### Push Payload Schema

```typescript
// POST /api/v1/sync/push
interface SyncPushRequest {
  deviceId: string            // stable device identifier (UUID generated on first install)
  lastSyncAt: string          // ISO 8601 UTC — checkpoint from previous pull
  records: SyncRecord[]
}

interface SyncRecord {
  localId: string             // client-side UUID (provisional until server assigns)
  entityType: 'wp_daerah' | 'objek_pajak_daerah' | 'objek_pbjt'
  operation: 'CREATE' | 'UPDATE' | 'DELETE'
  payload: Record<string, unknown>  // full entity snapshot (not diff)
  clientUpdatedAt: string     // ISO 8601 UTC — when the user made this change
}

// POST /api/v1/sync/push — Response
interface SyncPushResponse {
  success: true
  data: {
    accepted: number
    rejected: SyncRejection[]
    conflicts: SyncConflict[]
    serverTime: string        // ISO 8601 UTC — use as next lastSyncAt
  }
}

interface SyncRejection {
  localId: string
  reason: string              // 'VALIDATION_ERROR' | 'FORBIDDEN' | 'DUPLICATE_NPWPD'
  details?: unknown
}

interface SyncConflict {
  localId: string
  entityId: string            // server entity UUID
  conflictType: 'CONCURRENT_UPDATE' | 'DELETED_ON_SERVER'
  serverVersion: Record<string, unknown>
  clientVersion: Record<string, unknown>
  resolution: 'SERVER_WINS' | 'CLIENT_WINS' | 'FLAGGED'
}
```

#### Pull Payload Schema

```typescript
// GET /api/v1/sync/pull?since=<ISO8601>&entityTypes=wp_daerah,objek_pajak_daerah
interface SyncPullResponse {
  success: true
  data: {
    serverTime: string        // ISO 8601 UTC — use as next lastSyncAt
    records: SyncPullRecord[]
    hasMore: boolean          // true if > 500 records; client must paginate with cursor
    nextCursor?: string
  }
}

interface SyncPullRecord {
  entityType: 'wp_daerah' | 'objek_pajak_daerah' | 'objek_pbjt'
  operation: 'UPSERT' | 'DELETE'  // server normalizes to upsert/delete for client
  entityId: string
  payload: Record<string, unknown>
  serverUpdatedAt: string
}
```

#### Conflict Resolution Algorithm (Server-side)

```
For each incoming SyncRecord:

  1. VALIDATION — run Zod schema + business rule validation
     → if fails: reject with VALIDATION_ERROR, continue to next record

  2. SCOPE CHECK — verify deviceId/userId is authorized for entity's kode_wilayah
     → if fails: reject with FORBIDDEN

  3. FIND EXISTING — look up entity by (entityType + payload.id OR npwpd/kode_objek)

  4. NO CONFLICT PATH (entity not found OR clientUpdatedAt > server updated_at)
     → Apply the change (INSERT or UPDATE)
     → Write to audit_log
     → Add to accepted count

  5. CONFLICT PATH (entity found AND server updated_at >= clientUpdatedAt
                    AND changed_by != current user)

     a) Compare field-level: if no shared fields were changed → MERGE (apply non-overlapping fields)
     b) If shared fields overlap:
        → Apply CLIENT record (last-write-wins by clientUpdatedAt)
        → Write to sync_conflict_log with BOTH versions
        → Set conflict_log.needs_review = TRUE
        → Return SyncConflict with resolution = 'CLIENT_WINS' (flagged for admin)

  6. DELETED ON SERVER (entity has deleted_at set)
     → Reject client UPDATE, return SyncConflict with resolution = 'SERVER_WINS'
     → Client must remove from local IndexedDB
```

#### Conflict Log Table

```sql
CREATE TABLE sync_conflict_log (
  id              BIGSERIAL PRIMARY KEY,
  entity_type     VARCHAR(50) NOT NULL,
  entity_id       UUID NOT NULL,
  device_id       VARCHAR(100) NOT NULL,
  user_id         UUID NOT NULL,
  conflict_type   VARCHAR(30) NOT NULL,   -- 'CONCURRENT_UPDATE' | 'DELETED_ON_SERVER'
  server_version  JSONB NOT NULL,
  client_version  JSONB NOT NULL,
  resolution      VARCHAR(20) NOT NULL,   -- 'CLIENT_WINS' | 'SERVER_WINS' | 'MERGED'
  needs_review    BOOLEAN NOT NULL DEFAULT TRUE,
  reviewed_by     UUID,
  reviewed_at     TIMESTAMPTZ,
  review_note     TEXT,
  occurred_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_conflict_review ON sync_conflict_log(needs_review) WHERE needs_review = TRUE;
CREATE INDEX idx_conflict_entity ON sync_conflict_log(entity_type, entity_id);
```

#### Reference Data Sync (one-time + invalidation)

```
GET /api/v1/sync/reference?v=<clientRefVersion>

Response:
  { version: '<hash>', data: { jenis_pajak: [...], wilayah_kerja: [...] } }
  → If v matches server version: 304 Not Modified
  → Client stores version hash in Dexie 'meta' table
  → Petugas assignment changes trigger version bump on server
```

### 3.3 Database Schema Design

#### Entity Relationship

```
WP_DAERAH ────────── NPWPD (1:1, unique)
     │
     └──────────── OBJEK_PAJAK_DAERAH (1:N)
                         │
                         ├── JENIS_PAJAK_DAERAH (N:1, FK)
                         │
                         ├── OBJEK_PBJT (1:0..1, optional detail)
                         │
                         └── OBJEK_GENERIK_ATRIBUT (JSONB, optional extra attrs)

WP_DAERAH ──────────── RIWAYAT_STATUS_WP (1:N)
OBJEK_PAJAK_DAERAH ─── RIWAYAT_STATUS_OBJEK (1:N)
ALL ENTITIES ────────── AUDIT_LOG (append-only)

WILAYAH_KERJA ──────── USER_PETUGAS (N:M via assignment table)
STAGING_WP_KPP ──────── LINK_WP_PUSAT_DAERAH (Phase 3)
```

#### Key Table Decisions

| Table | PK Type | Notes |
|---|---|---|
| `wp_daerah` | `UUID` | Business key: `npwpd` (unique, not null) |
| `npwpd` | inline di `wp_daerah` | Column `npwpd VARCHAR(20) UNIQUE NOT NULL` |
| `objek_pajak_daerah` | `UUID` | FK: `wp_id`, `jenis_pajak_id` |
| `objek_pbjt` | FK = `objek_id` | 1:1 extension table, PK is also FK |
| `jenis_pajak_daerah` | `SMALLINT` (enum-like) | Seed data only, no user creation |
| `riwayat_status_wp` | `BIGSERIAL` | Append-only |
| `riwayat_status_objek` | `BIGSERIAL` | Append-only |
| `audit_log` | `BIGSERIAL` | Append-only, no UPDATE/DELETE |

#### Coordinate Storage

```sql
-- GEOGRAPHY type for accurate distance calculations across Indonesia
koordinat GEOGRAPHY(POINT, 4326)

-- Spatial index (required for performance)
CREATE INDEX idx_objek_koordinat ON objek_pajak_daerah USING GIST(koordinat);
```

#### JSONB Strategy (minimal, controlled)

Only for PBJT extra attributes beyond core fields:
```sql
-- objek_pbjt table
atribut_tambahan JSONB DEFAULT '{}'

-- Example: {"kapasitas_kursi": 40, "sistem_pembayaran": ["cash", "qris"]}
```
Core identity fields (nama, alamat, kapasitas, omzet) remain as proper columns, never in JSONB.

### 3.4 Authentication & Authorization

| Concern | Decision |
|---|---|
| **Auth method** | JWT access token (15 min expiry) + refresh token (7 days, httpOnly cookie) |
| **RBAC** | Role-based: `SUPERADMIN`, `ADMIN_BAPENDA`, `SUPERVISOR`, `PETUGAS_LAPANGAN`, `OPERATOR_INTEGRASI` |
| **Scope enforcement** | Petugas only sees/edits WP/objek in assigned `wilayah_kerja` |
| **API auth** | `Authorization: Bearer <token>` header |
| **Mobile** | Token stored in IndexedDB (not localStorage for security) |

### 3.5 Offline Architecture

```
Mobile PWA
  ├── Dexie.js (IndexedDB)
  │     ├── wp_daerah_local
  │     ├── objek_pajak_local
  │     ├── sync_queue (pending uploads)
  │     └── reference_data (jenis_pajak, wilayah — downloaded once)
  │
  ├── Service Worker (Workbox)
  │     ├── Cache API assets (app shell)
  │     ├── Background sync (when connectivity returns)
  │     └── Tile cache (map tiles for assigned wilayah)
  │
  └── Sync Engine (client)
        ├── Push: drain sync_queue → POST /api/v1/sync/push
        ├── Pull: GET /api/v1/sync/pull?since=<lastSyncAt>
        └── Conflict handler: flag to syncConflicts table
```

### 3.6 GIS / Mapping Architecture

| Component | Decision |
|---|---|
| **Server** | PostGIS 3.x on PostgreSQL 16 |
| **Coordinate type** | `GEOGRAPHY(POINT, 4326)` — WGS84 |
| **Spatial index** | GIST index on koordinat for all geo queries |
| **Map tiles (client)** | OpenStreetMap via Leaflet (no API key), cached by Service Worker |
| **Client library** | React-Leaflet + Leaflet.markercluster (cluster pins when zoomed out) |
| **Pin colors** | Coded per JENIS_PAJAK_DAERAH (seeded values with `warna_hex` column) |
| **Boundary data** | WIlayah batas from BPS shapefiles (stored as `GEOGRAPHY(MULTIPOLYGON)`) |

### 3.7 Data Layer Pattern: Repository Interface

```typescript
// domain/wp/wp.repository.interface.ts
export interface IWpRepository {
  findById(id: string): Promise<WpDaerah | null>
  findByNpwpd(npwpd: string): Promise<WpDaerah | null>
  findByNik(nik: string): Promise<WpDaerah | null>
  create(wp: CreateWpInput): Promise<WpDaerah>
  update(id: string, data: UpdateWpInput): Promise<WpDaerah>
  // etc.
}

// infrastructure/db/wp.repository.drizzle.ts
export class WpRepositoryDrizzle implements IWpRepository { ... }
```

### 3.8 Domain Boundary Rules (Hard Constraints)

> This section defines what each layer is **allowed to import**. These rules are enforced by ESLint `import/no-restricted-paths` and TypeScript path alias configuration. Any PR that violates a boundary is rejected.

#### Allowed Import Matrix

| From \ To | `core/` | `domain/` | `infrastructure/` | `http/` | `fastify` | `react` | `drizzle` |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| `core/` | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| `domain/` | ✅ | ✅ (own + siblings) | ❌ | ❌ | ❌ | ❌ | ❌ |
| `infrastructure/` | ✅ | ✅ (interfaces only) | ✅ | ❌ | ❌ | ❌ | ✅ |
| `http/` | ✅ | ✅ (services + schemas) | ✅ | ✅ | ✅ | ❌ | ❌ |

**Key rules in plain language:**

1. **Domain layer has ZERO knowledge of Fastify, Drizzle, or any infrastructure library.** It only imports from `core/` (errors, types) and other domain modules via their public interfaces.
2. **Infrastructure implements domain interfaces** — `WpRepositoryDrizzle implements IWpRepository`. No service or route calls Drizzle directly.
3. **HTTP routes only call domain services** — routes extract input from `request.body`, call `service.method(input)`, map result to response format. No business logic in routes.
4. **Shared Zod schemas live in domain** — `domain/wp/wp.schemas.ts`. Routes import these schemas; routes do NOT define business validation.
5. **No circular imports** — enforced by ESLint `import/no-cycle`.

#### ESLint Rule (add to `apps/api/.eslintrc.json`)

```json
{
  "rules": {
    "import/no-restricted-paths": ["error", {
      "zones": [
        {
          "target": "./src/domain",
          "from": "./src/infrastructure",
          "message": "Domain must not import from Infrastructure. Define an interface in domain instead."
        },
        {
          "target": "./src/domain",
          "from": "./src/http",
          "message": "Domain must not import from HTTP layer."
        },
        {
          "target": "./src/domain",
          "from": ["fastify", "@fastify/*"],
          "message": "Domain must not depend on Fastify."
        },
        {
          "target": "./src/domain",
          "from": ["drizzle-orm", "drizzle-kit"],
          "message": "Domain must not depend on Drizzle ORM."
        },
        {
          "target": "./src/infrastructure",
          "from": "./src/http",
          "message": "Infrastructure must not import from HTTP layer."
        }
      ]
    }],
    "import/no-cycle": ["error", { "maxDepth": 5 }]
  }
}
```

#### TypeScript Path Aliases (`tsconfig.json`)

Path aliases make the boundary visible and help prevent accidental deep imports:

```json
{
  "compilerOptions": {
    "paths": {
      "@core/*":           ["./src/core/*"],
      "@domain/*":         ["./src/domain/*"],
      "@infrastructure/*": ["./src/infrastructure/*"],
      "@http/*":           ["./src/http/*"]
    }
  }
}
```

#### Acceptable vs. Forbidden Patterns

```typescript
// ✅ GOOD — route calls domain service only
// apps/api/src/http/routes/wp.route.ts
import { WpService } from '@domain/wp/wp.service'
import { CreateWpSchema } from '@domain/wp/wp.schemas'

// ✅ GOOD — infrastructure implements domain interface
// apps/api/src/infrastructure/db/repositories/wp.repository.drizzle.ts
import type { IWpRepository } from '@domain/wp/wp.repository.interface'
import { db } from '@infrastructure/db/client'  // Drizzle client

// ❌ FORBIDDEN — domain importing Drizzle
// apps/api/src/domain/wp/wp.service.ts
import { eq } from 'drizzle-orm'  // BLOCKED by ESLint

// ❌ FORBIDDEN — route importing Drizzle directly
// apps/api/src/http/routes/wp.route.ts
import { db } from '@infrastructure/db/client'  // only infrastructure may do this

// ❌ FORBIDDEN — domain importing Fastify types for request/response
import type { FastifyRequest } from 'fastify'  // BLOCKED
```

#### Dependency Injection Pattern (no DI framework needed)

Wire dependencies in `server.ts` factory function only:

```typescript
// apps/api/src/http/server.ts
import { WpRepositoryDrizzle } from '@infrastructure/db/repositories/wp.repository.drizzle'
import { WpService } from '@domain/wp/wp.service'
import { wpRoute } from '@http/routes/wp.route'

export function buildApp() {
  const app = Fastify()

  // Wire once here
  const wpRepo = new WpRepositoryDrizzle(db)
  const wpService = new WpService(wpRepo)

  app.register(wpRoute, { wpService })
  return app
}
```

---

## 4. Implementation Patterns & Consistency Rules

> These rules exist to prevent AI agents from making conflicting implementation choices. All agents MUST follow these.

### 4.1 Naming Conventions

| Context | Convention | Example |
|---|---|---|
| **DB tables** | `snake_case`, plural | `wp_daerah`, `objek_pajak_daerah` |
| **DB columns** | `snake_case` | `tanggal_pendaftaran`, `jenis_wp` |
| **TypeScript types** | `PascalCase` | `WpDaerah`, `ObjekPajakDaerah` |
| **TypeScript variables** | `camelCase` | `wpDaerah`, `npwpd` |
| **API endpoints** | `kebab-case`, plural resource | `/api/v1/wp-daerah`, `/api/v1/objek-pajak` |
| **File names** | `kebab-case` | `wp-daerah.service.ts`, `objek-pajak.repository.ts` |
| **Zod schemas** | `PascalCase + Schema/Input/Output` | `CreateWpSchema`, `WpOutput` |
| **Env variables** | `SCREAMING_SNAKE_CASE` | `DATABASE_URL`, `JWT_SECRET` |

### 4.2 API Response Format (ALL endpoints MUST use)

```typescript
// Success
{ success: true, data: T, meta?: { total?: number, page?: number } }

// Error
{ success: false, error: { code: string, message: string, details?: unknown } }

// Error codes: VALIDATION_ERROR, NOT_FOUND, UNAUTHORIZED, FORBIDDEN, CONFLICT, INTERNAL_ERROR
```

### 4.3 Database Access Rules

- **ALL DB access via Repository interface** — no direct Drizzle calls in services or routes
- **Transactions** via `db.transaction()` for multi-table writes (e.g., create WP + NPWPD + audit log)
- **Soft delete only** — `deleted_at TIMESTAMPTZ` column; no physical DELETE on WP/objek
- **Timestamps** — all tables have `created_at`, `updated_at` (auto-managed)
- **UUID generation** — server side only via `crypto.randomUUID()`, never client-generated
- **No raw SQL strings** — use Drizzle query builder or `sql` template literal with parameterized values

### 4.4 Validation Rules

```typescript
// All inputs validated with Zod at Fastify route level BEFORE hitting service
// Route schema = Zod schema converted via @fastify/type-provider-zod

// NIK validation
const nikSchema = z.string().regex(/^\d{16}$/, 'NIK harus 16 digit angka')

// NPWP validation  
const npwpSchema = z.string().regex(/^\d{2}\.\d{3}\.\d{3}\.\d{1}-\d{3}\.\d{3}$/, 'Format NPWP tidak valid')

// Coordinate validation (Indonesia bounds)
const koordinatSchema = z.object({
  lat: z.number().min(-11).max(6),
  lng: z.number().min(95).max(141)
})
```

### 4.5 Error Handling Pattern

```typescript
// domain/errors.ts — all domain errors extend AppError
export class AppError extends Error {
  constructor(public code: string, message: string, public statusCode = 400) {
    super(message)
  }
}
export class NotFoundError extends AppError { ... }      // 404
export class ConflictError extends AppError { ... }      // 409 (e.g., duplicate NPWPD)
export class ValidationError extends AppError { ... }    // 400
export class ForbiddenError extends AppError { ... }     // 403

// Fastify error handler converts AppError → standard response format
```

### 4.6 Audit Log Rule

**Every create/update/delete on `wp_daerah` and `objek_pajak_daerah` MUST write to `audit_log`.**

```typescript
// infrastructure/audit/audit.service.ts
interface AuditEntry {
  entity_type: 'wp_daerah' | 'objek_pajak_daerah'
  entity_id: string
  action: 'CREATE' | 'UPDATE' | 'DELETE'
  changed_by: string   // user_id
  changed_at: Date     // server UTC
  device_id?: string   // mobile device identifier
  old_value?: object   // JSON snapshot before
  new_value?: object   // JSON snapshot after
}
```

Audit log is written inside the same DB transaction as the main operation. If audit write fails, the whole transaction rolls back.

### 4.7 Sync Conflict Rule

```
If two clients update the same record (same entity_id) since lastSyncAt:
  → Apply last-write-wins by updated_at timestamp
  → Add entry to sync_conflict_log with both versions
  → Admin can review conflicts in dashboard
```

### 4.8 Environment Config

All config via `.env`, accessed only through a central `config.ts`:

```typescript
// src/core/config.ts
export const config = {
  db: { url: process.env.DATABASE_URL! },
  jwt: { secret: process.env.JWT_SECRET!, expiresIn: '15m' },
  refreshToken: { secret: process.env.REFRESH_TOKEN_SECRET!, expiresIn: '7d' },
  port: Number(process.env.PORT ?? 3000),
  env: process.env.NODE_ENV ?? 'development',
} as const
```

---

## 5. Project Structure

```
pendataan-wp/
├── .env.example
├── .eslintrc.json
├── .prettierrc
├── docker-compose.yml          ← PostgreSQL 16 + PostGIS dev
├── package.json                ← npm workspaces root
├── tsconfig.json               ← base TypeScript config
│
├── apps/
│   ├── api/                    ← Backend (Fastify)
│   │   ├── src/
│   │   │   ├── core/
│   │   │   │   ├── config.ts
│   │   │   │   ├── errors.ts
│   │   │   │   ├── logger.ts
│   │   │   │   └── types.ts    ← shared base types
│   │   │   │
│   │   │   ├── domain/         ← Business logic (NO framework deps)
│   │   │   │   ├── wp/
│   │   │   │   │   ├── wp.entity.ts
│   │   │   │   │   ├── wp.service.ts
│   │   │   │   │   ├── wp.repository.interface.ts
│   │   │   │   │   └── wp.schemas.ts   ← Zod schemas
│   │   │   │   ├── objek-pajak/
│   │   │   │   │   ├── objek-pajak.entity.ts
│   │   │   │   │   ├── objek-pajak.service.ts
│   │   │   │   │   ├── objek-pajak.repository.interface.ts
│   │   │   │   │   └── objek-pajak.schemas.ts
│   │   │   │   ├── pbjt/
│   │   │   │   │   ├── pbjt.entity.ts
│   │   │   │   │   ├── pbjt.service.ts
│   │   │   │   │   └── pbjt.schemas.ts
│   │   │   │   ├── jenis-pajak/
│   │   │   │   ├── audit/
│   │   │   │   │   └── audit.service.ts
│   │   │   │   └── sync/
│   │   │   │       ├── sync.service.ts
│   │   │   │       └── sync.types.ts
│   │   │   │
│   │   │   ├── infrastructure/   ← DB, external APIs
│   │   │   │   ├── db/
│   │   │   │   │   ├── schema/
│   │   │   │   │   │   ├── wp-daerah.schema.ts   ← Drizzle table definitions
│   │   │   │   │   │   ├── objek-pajak.schema.ts
│   │   │   │   │   │   ├── pbjt.schema.ts
│   │   │   │   │   │   ├── jenis-pajak.schema.ts
│   │   │   │   │   │   ├── audit-log.schema.ts
│   │   │   │   │   │   ├── riwayat-status.schema.ts
│   │   │   │   │   │   └── index.ts
│   │   │   │   │   ├── repositories/
│   │   │   │   │   │   ├── wp.repository.drizzle.ts
│   │   │   │   │   │   ├── objek-pajak.repository.drizzle.ts
│   │   │   │   │   │   └── pbjt.repository.drizzle.ts
│   │   │   │   │   └── client.ts   ← Drizzle client singleton
│   │   │   │   └── kpp/            ← Phase 3: KPP integration adapters
│   │   │   │       └── kpp.staging.repository.ts
│   │   │   │
│   │   │   └── http/               ← Fastify routes & plugins
│   │   │       ├── server.ts       ← Fastify app factory
│   │   │       ├── plugins/
│   │   │       │   ├── auth.plugin.ts    ← JWT verify hook
│   │   │       │   ├── cors.plugin.ts
│   │   │       │   └── error-handler.plugin.ts
│   │   │       └── routes/
│   │   │           ├── health.route.ts   ← GET /health
│   │   │           ├── auth.route.ts
│   │   │           ├── wp.route.ts
│   │   │           ├── objek-pajak.route.ts
│   │   │           ├── pbjt.route.ts
│   │   │           ├── map.route.ts      ← GIS queries
│   │   │           ├── sync.route.ts     ← Offline sync API
│   │   │           └── admin/
│   │   │               ├── users.route.ts
│   │   │               └── wilayah.route.ts
│   │   │
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   └── web/                    ← Frontend React SPA/PWA
│       ├── src/
│       │   ├── main.tsx
│       │   ├── app.tsx
│       │   ├── core/
│       │   │   ├── api-client.ts       ← typed API client (fetch wrapper)
│       │   │   ├── auth.store.ts       ← auth state (Zustand/Jotai)
│       │   │   └── config.ts
│       │   ├── features/
│       │   │   ├── map/
│       │   │   │   ├── MapView.tsx       ← main map component
│       │   │   │   ├── PinLayer.tsx
│       │   │   │   └── WilayahOverlay.tsx
│       │   │   ├── wp/
│       │   │   │   ├── WpForm.tsx
│       │   │   │   ├── WpSearch.tsx
│       │   │   │   └── WpDetail.tsx
│       │   │   ├── objek-pajak/
│       │   │   │   ├── ObjekForm.tsx
│       │   │   │   └── ObjekDetail.tsx
│       │   │   ├── pbjt/
│       │   │   │   └── PbjtDetailForm.tsx
│       │   │   ├── admin/
│       │   │   │   ├── Dashboard.tsx
│       │   │   │   ├── QualityCheck.tsx
│       │   │   │   └── WilayahAssign.tsx
│       │   │   └── sync/
│       │   │       ├── sync.engine.ts      ← offline sync logic
│       │   │       ├── sync.store.ts       ← Dexie.js local DB
│       │   │       └── SyncStatus.tsx
│       │   ├── components/           ← shared UI components
│       │   └── shared/
│       │       └── schemas.ts        ← shared Zod schemas (from api/domain)
│       ├── public/
│       │   └── sw.ts                 ← Service Worker (Workbox)
│       ├── vite.config.ts
│       ├── package.json
│       └── tsconfig.json
│
├── db/
│   ├── migrations/               ← Drizzle Kit generated migrations
│   │   └── 0000_init.sql
│   ├── seeds/
│   │   ├── jenis-pajak.seed.ts   ← PBJT, BPHTB, Reklame, etc. (12 types)
│   │   ├── wilayah-ref.seed.ts   ← provinsi/kab/kota/kecamatan/kelurahan (BPS)
│   │   └── wilayah-batas.seed.ts ← GeoJSON boundaries from BPS shapefile
│   ├── data/
│   │   ├── wilayah-bps.json      ← exported from BPS shapefile (kecamatan level)
│   │   └── jenis-pajak.json      ← static seed data for 12 jenis pajak
│   └── scripts/
│       └── seed.ts
│
└── docs/
    ├── spec/
    │   ├── 01_spec_overview.md
    │   ├── 02_data_domain_model_non_pbb.md
    │   ├── 03_business_rules.md
    │   └── 04_integration_kpp.md
    ├── api/
    │   ├── wp-daerah-api.md
    │   ├── objek-pajak-api.md
    │   └── sync-api.md
    └── db/
        ├── erd/
        └── ddl_core.sql          ← reference DDL (generated from Drizzle schema)
```

---

## 6. Core Database Schema (DDL Reference)

```sql
-- Enable PostGIS + required extensions
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS pg_trgm;  -- fuzzy name matching (Story 7.2)

-- Reference: Jenis Pajak Daerah
CREATE TABLE jenis_pajak_daerah (
  id          SMALLSERIAL PRIMARY KEY,
  kode        VARCHAR(12) UNIQUE NOT NULL,  -- 'PBJT-MK', 'BPHTB', 'REKL', etc.
  nama        VARCHAR(100) NOT NULL,
  kategori    VARCHAR(50) NOT NULL,         -- 'PBJT', 'NON_PBJT'
  warna_hex   VARCHAR(7) DEFAULT '#3B82F6', -- for map pin color
  aktif       BOOLEAN DEFAULT TRUE
);

-- Wajib Pajak Daerah
CREATE TABLE wp_daerah (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  npwpd             VARCHAR(20) UNIQUE NOT NULL,
  jenis_wp          VARCHAR(2) NOT NULL CHECK (jenis_wp IN ('OP', 'BU', 'IP')),
  nik               VARCHAR(16),            -- wajib untuk OP
  npwp_pusat        VARCHAR(20),            -- NPWP DJP, optional
  nib               VARCHAR(30),            -- NIB OSS, untuk BU/IP
  nama              VARCHAR(255) NOT NULL,
  nama_usaha        VARCHAR(255),
  alamat            TEXT NOT NULL,
  kode_pos          VARCHAR(5),
  kode_wilayah      VARCHAR(10),            -- FK ke wilayah ref
  telepon           VARCHAR(20),
  email             VARCHAR(100),
  status            VARCHAR(20) NOT NULL DEFAULT 'AKTIF'
                      CHECK (status IN ('AKTIF','NONAKTIF','BLOKIR','SENGKETA')),
  sumber_data       VARCHAR(50) DEFAULT 'PENDATAAN_LAPANGAN',
  tanggal_daftar    DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at        TIMESTAMPTZ,           -- soft delete
  created_by        UUID,
  updated_by        UUID,
  CONSTRAINT chk_wp_nik CHECK (jenis_wp != 'OP' OR nik IS NOT NULL)
);

CREATE UNIQUE INDEX idx_wp_nik_unique ON wp_daerah(nik)
  WHERE nik IS NOT NULL AND deleted_at IS NULL;
CREATE INDEX idx_wp_npwp ON wp_daerah(npwp_pusat) WHERE npwp_pusat IS NOT NULL;
CREATE INDEX idx_wp_nama ON wp_daerah USING GIN(to_tsvector('indonesian', nama));
CREATE INDEX idx_wp_status ON wp_daerah(status) WHERE deleted_at IS NULL;
CREATE INDEX idx_wp_wilayah ON wp_daerah(kode_wilayah);

-- Objek Pajak Daerah (generik)
CREATE TABLE objek_pajak_daerah (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  kode_objek      VARCHAR(30) UNIQUE NOT NULL,
  wp_id           UUID NOT NULL REFERENCES wp_daerah(id),
  jenis_pajak_id  SMALLINT NOT NULL REFERENCES jenis_pajak_daerah(id),
  nama_objek      VARCHAR(255) NOT NULL,
  alamat          TEXT NOT NULL,
  koordinat       GEOGRAPHY(POINT, 4326),  -- GPS location
  foto_urls       TEXT[],                   -- array of photo URLs/paths
  status          VARCHAR(20) NOT NULL DEFAULT 'AKTIF'
                    CHECK (status IN ('AKTIF','NONAKTIF','SENGKETA','DITUTUP')),
  sumber_data     VARCHAR(50) DEFAULT 'PENDATAAN_LAPANGAN',
  kode_wilayah    VARCHAR(10),
  catatan         TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at      TIMESTAMPTZ,
  created_by      UUID,
  updated_by      UUID,
  device_id       VARCHAR(100)             -- mobile device that created record
);

CREATE INDEX idx_objek_wp ON objek_pajak_daerah(wp_id);
CREATE INDEX idx_objek_jenis ON objek_pajak_daerah(jenis_pajak_id);
CREATE INDEX idx_objek_status ON objek_pajak_daerah(status) WHERE deleted_at IS NULL;
CREATE INDEX idx_objek_wilayah ON objek_pajak_daerah(kode_wilayah);
CREATE INDEX idx_objek_koordinat ON objek_pajak_daerah USING GIST(koordinat);

-- PBJT Detail (extension table)
CREATE TABLE objek_pbjt (
  objek_id          UUID PRIMARY KEY REFERENCES objek_pajak_daerah(id),
  segmen_pbjt       VARCHAR(10) NOT NULL
                      CHECK (segmen_pbjt IN ('MK','HT','HB','PK','LS')),
  -- MK=Makanan/Minuman, HT=Hotel, HB=Hiburan, PK=Parkir, LS=Listrik
  kapasitas         INTEGER,
  jam_buka          TIME,
  jam_tutup         TIME,
  estimasi_omzet    BIGINT,               -- Rp per bulan
  sistem_pembayaran TEXT[],
  atribut_tambahan  JSONB DEFAULT '{}'    -- segmen-specific extras
);

-- Riwayat Status WP
CREATE TABLE riwayat_status_wp (
  id            BIGSERIAL PRIMARY KEY,
  wp_id         UUID NOT NULL REFERENCES wp_daerah(id),
  status_lama   VARCHAR(20),
  status_baru   VARCHAR(20) NOT NULL,
  alasan        TEXT,
  diubah_oleh   UUID NOT NULL,
  diubah_pada   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Riwayat Status Objek
CREATE TABLE riwayat_status_objek (
  id            BIGSERIAL PRIMARY KEY,
  objek_id      UUID NOT NULL REFERENCES objek_pajak_daerah(id),
  status_lama   VARCHAR(20),
  status_baru   VARCHAR(20) NOT NULL,
  alasan        TEXT,
  diubah_oleh   UUID NOT NULL,
  diubah_pada   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Audit Log (immutable — no UPDATE/DELETE allowed)
CREATE TABLE audit_log (
  id            BIGSERIAL PRIMARY KEY,
  entity_type   VARCHAR(50) NOT NULL,
  entity_id     UUID NOT NULL,
  action        VARCHAR(10) NOT NULL CHECK (action IN ('CREATE','UPDATE','DELETE')),
  changed_by    UUID NOT NULL,
  changed_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  device_id     VARCHAR(100),
  ip_address    INET,
  old_value     JSONB,
  new_value     JSONB
);

CREATE INDEX idx_audit_entity ON audit_log(entity_type, entity_id);
CREATE INDEX idx_audit_changed_at ON audit_log(changed_at);

-- Sync tracking per device
CREATE TABLE sync_checkpoint (
  device_id       VARCHAR(100) NOT NULL,
  user_id         UUID NOT NULL,
  last_sync_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (device_id, user_id)
);

-- Wilayah Reference (BPS)
CREATE TABLE ref_wilayah (
  kode_wilayah    VARCHAR(10) PRIMARY KEY,  -- BPS standard code e.g. '35.01.01.001'
  level           SMALLINT NOT NULL,        -- 1=provinsi 2=kab/kota 3=kecamatan 4=kelurahan
  nama            VARCHAR(100) NOT NULL,
  kode_induk      VARCHAR(10),              -- FK to parent (self-referential)
  batas           GEOGRAPHY(MULTIPOLYGON, 4326),  -- boundary from BPS shapefile
  centroid        GEOGRAPHY(POINT, 4326),   -- ST_Centroid(batas::geometry) — for map auto-center
  FOREIGN KEY (kode_induk) REFERENCES ref_wilayah(kode_wilayah)
);

CREATE INDEX idx_wilayah_induk ON ref_wilayah(kode_induk);
CREATE INDEX idx_wilayah_level ON ref_wilayah(level);
CREATE INDEX idx_wilayah_batas ON ref_wilayah USING GIST(batas) WHERE batas IS NOT NULL;

-- User to Wilayah assignment (petugas lapangan scope)
CREATE TABLE user_wilayah_assignment (
  user_id         UUID NOT NULL,
  kode_wilayah    VARCHAR(10) NOT NULL REFERENCES ref_wilayah(kode_wilayah),
  assigned_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  assigned_by     UUID NOT NULL,
  active          BOOLEAN NOT NULL DEFAULT TRUE,
  PRIMARY KEY (user_id, kode_wilayah)
);
```

#### Wilayah BPS Seed Data Approach

Seed file `db/seeds/wilayah-ref.seed.ts` loads from `db/data/wilayah-bps.json`:

```typescript
// db/seeds/wilayah-ref.seed.ts
import { db } from '../client'
import { refWilayah } from '../schema'
import wilayahData from '../data/wilayah-bps.json'

/**
 * BPS wilayah data source:
 *   - Download: https://www.bps.go.id/id/statistics-table/2/MTUxIzI=/kode-dan-nama-wilayah-administrasi-indonesia.html
 *   - Or use existing Kemendagri code list (Permendagri 137/2017 update)
 *   - Format: [{ kode, level, nama, kode_induk }]
 *   - Load boundaries separately from shapefile: https://data.humdata.org/dataset/indonesia-administrative-boundary
 */
export async function seedWilayah() {
  console.log('Seeding ref_wilayah from BPS data...')

  // 1. Load administrative codes (all levels, no geometry)
  await db.insert(refWilayah).values(
    wilayahData.map(w => ({
      kodeWilayah: w.kode,
      level: w.level,
      nama: w.nama,
      kodeInduk: w.kode_induk ?? null,
    }))
  ).onConflictDoNothing()

  console.log(`Inserted ${wilayahData.length} wilayah records`)

  // 2. Boundaries loaded separately (large data, Phase 1 optional)
  //    Run: npx ts-node db/scripts/load-boundaries.ts
  console.log('Note: Run load-boundaries.ts separately to load GeoJSON batas wilayah')
}
```

```typescript
// db/scripts/load-boundaries.ts — loads GeoJSON boundaries into ref_wilayah.batas
import { sql } from 'drizzle-orm'
import { db } from '../client'
import boundaryGeoJson from '../data/wilayah-bps.json'

export async function loadBoundaries() {
  for (const feature of boundaryGeoJson.features) {
    const kode = feature.properties.kode_wilayah
    const geom = JSON.stringify(feature.geometry)
    await db.execute(sql`
      UPDATE ref_wilayah
      SET
        batas    = ST_GeomFromGeoJSON(${geom})::geography,
        centroid = ST_Centroid(ST_GeomFromGeoJSON(${geom}))::geography
      WHERE kode_wilayah = ${kode}
    `)
  }
}
```

---

## 7. API Endpoint Reference

### Health

```
GET  /health                          → { status: 'ok', version: string }
```

### Auth

```
POST /api/v1/auth/login               → { accessToken, user }
POST /api/v1/auth/refresh             → { accessToken }
POST /api/v1/auth/logout
```

### WP Daerah

```
GET    /api/v1/wp-daerah              → list (paginated, filterable)
POST   /api/v1/wp-daerah              → create WP baru
GET    /api/v1/wp-daerah/:id          → detail
PATCH  /api/v1/wp-daerah/:id          → update
GET    /api/v1/wp-daerah/:id/objek    → semua objek pajak milik WP
GET    /api/v1/wp-daerah/search?q=    → search by NPWPD/NIK/NPWP/nama
```

### Objek Pajak

```
GET    /api/v1/objek-pajak            → list (filter: jenis_pajak, wilayah, status, wp_id)
POST   /api/v1/objek-pajak            → create
GET    /api/v1/objek-pajak/:id        → detail (includes PBJT detail jika ada)
PATCH  /api/v1/objek-pajak/:id        → update
GET    /api/v1/objek-pajak/:id/riwayat → riwayat status
```

### Map / GIS

```
GET  /api/v1/map/pins                 → pins dalam bbox: ?bbox=minLng,minLat,maxLng,maxLat&jenis=PBJT-MK
GET  /api/v1/map/coverage             → coverage stats per kecamatan/kelurahan
GET  /api/v1/map/wilayah/:kode        → boundary GeoJSON
```

### Sync (Offline)

```
POST /api/v1/sync/push                → upload pending records dari device
GET  /api/v1/sync/pull                → delta records sejak lastSyncAt
GET  /api/v1/sync/reference           → download reference data (jenis_pajak, wilayah)
```

### Admin

```
GET  /api/v1/admin/dashboard          → stats summary
GET  /api/v1/admin/quality-check      → data items flagged as incomplete
POST /api/v1/admin/wilayah-assign     → assign wilayah ke petugas
GET  /api/v1/admin/users              → list users
POST /api/v1/admin/users              → create user
```

---

## 8. Minimal Code Stubs

### GET /health (Fastify)

```typescript
// apps/api/src/http/routes/health.route.ts
import type { FastifyPluginAsync } from 'fastify'

export const healthRoute: FastifyPluginAsync = async (fastify) => {
  fastify.get('/health', async () => ({
    success: true,
    data: { status: 'ok', version: process.env.npm_package_version ?? '0.0.1' }
  }))
}
```

### POST /wp-daerah (create WP)

```typescript
// apps/api/src/http/routes/wp.route.ts
import { z } from 'zod'
import type { FastifyPluginAsync } from 'fastify'
import { WpService } from '../../domain/wp/wp.service'

const CreateWpSchema = z.object({
  jenis_wp: z.enum(['OP', 'BU', 'IP']),
  nik: z.string().regex(/^\d{16}$/).optional(),
  npwp_pusat: z.string().optional(),
  nib: z.string().optional(),
  nama: z.string().min(1).max(255),
  nama_usaha: z.string().optional(),
  alamat: z.string().min(1),
  kode_wilayah: z.string().optional(),
  telepon: z.string().optional(),
  email: z.string().email().optional(),
}).refine(d => d.jenis_wp !== 'OP' || !!d.nik, {
  message: 'NIK wajib untuk Wajib Pajak Orang Pribadi',
  path: ['nik'],
})

export const wpRoute: FastifyPluginAsync = async (fastify) => {
  const wpService = new WpService(/* inject repo */)

  fastify.post('/wp-daerah', {
    schema: { body: CreateWpSchema }
  }, async (request, reply) => {
    const wp = await wpService.createWp(request.body as z.infer<typeof CreateWpSchema>)
    return reply.status(201).send({ success: true, data: wp })
  })
}
```

### WpDaerah TypeScript Entity

```typescript
// apps/api/src/domain/wp/wp.entity.ts
export type JenisWp = 'OP' | 'BU' | 'IP'
export type StatusWp = 'AKTIF' | 'NONAKTIF' | 'BLOKIR' | 'SENGKETA'

export interface WpDaerah {
  id: string               // UUID
  npwpd: string
  jenisWp: JenisWp
  nik?: string             // required if jenisWp === 'OP'
  npwpPusat?: string
  nib?: string
  nama: string
  namaUsaha?: string
  alamat: string
  kodeWilayah?: string
  telepon?: string
  email?: string
  status: StatusWp
  tanggalDaftar: Date
  createdAt: Date
  updatedAt: Date
  deletedAt?: Date
}

export interface CreateWpInput extends Omit<WpDaerah, 'id' | 'npwpd' | 'createdAt' | 'updatedAt' | 'deletedAt'> {}
```

---

## 9. Docker Compose (Dev)

```yaml
# docker-compose.yml
version: '3.9'
services:
  db:
    image: postgis/postgis:16-3.4-alpine
    environment:
      POSTGRES_USER: pendataan
      POSTGRES_PASSWORD: pendataan_dev
      POSTGRES_DB: pendataan_wp
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U pendataan -d pendataan_wp"]
      interval: 5s
      timeout: 5s
      retries: 5

volumes:
  pgdata:
```

### 9.1 PostGIS Smoke Tests (run after `docker compose up`)

Run these queries to verify PostGIS is working before starting development.

```bash
# Connect to the dev database
docker compose exec db psql -U pendataan -d pendataan_wp
```

```sql
-- 1. Verify PostGIS extension is loaded
SELECT postgis_version();
-- Expected: '3.4 USE_GEOS=1 USE_PROJ=1 USE_STATS=1'

-- 2. Verify GEOGRAPHY type works
SELECT ST_AsText(
  ST_MakePoint(112.7508, -7.2575)::geography
);
-- Expected: POINT(112.7508 -7.2575)

-- 3. Insert a test objek with koordinat
INSERT INTO objek_pajak_daerah
  (id, kode_objek, wp_id, jenis_pajak_id, nama_objek, alamat, koordinat, status, created_by, updated_by)
VALUES
  (uuid_generate_v4(), 'TEST-001', '<any-wp-uuid>', 1,
   'Warung Test', 'Jl. Test No. 1',
   ST_MakePoint(112.7508, -7.2575)::geography,
   'AKTIF', uuid_generate_v4(), uuid_generate_v4());

-- 4. Query objects within bounding box (core map query)
SELECT id, nama_objek,
  ST_Y(koordinat::geometry) AS lat,
  ST_X(koordinat::geometry) AS lng
FROM objek_pajak_daerah
WHERE koordinat && ST_MakeEnvelope(112.0, -8.0, 113.5, -6.5, 4326)::geography
  AND deleted_at IS NULL;
-- Expected: returns the TEST-001 row (Surabaya region bbox)

-- 5. Distance query — objects within 2km radius of a point
SELECT id, nama_objek,
  ROUND(ST_Distance(
    koordinat,
    ST_MakePoint(112.7508, -7.2575)::geography
  )::numeric, 1) AS jarak_meter
FROM objek_pajak_daerah
WHERE ST_DWithin(
  koordinat,
  ST_MakePoint(112.7508, -7.2575)::geography,
  2000  -- 2000 meters = 2 km
)
ORDER BY jarak_meter;
-- Expected: TEST-001 at 0 meters

-- 6. Verify GIST index is used (check query plan)
EXPLAIN ANALYZE
SELECT id FROM objek_pajak_daerah
WHERE koordinat && ST_MakeEnvelope(112.0, -8.0, 113.5, -6.5, 4326)::geography;
-- Expected plan: Bitmap Index Scan on idx_objek_koordinat (GIST)

-- 7. Count objects per kecamatan (coverage query)
SELECT
  w.nama AS kecamatan,
  w.kode_wilayah,
  COUNT(o.id) AS jumlah_objek
FROM ref_wilayah w
LEFT JOIN objek_pajak_daerah o
  ON o.kode_wilayah LIKE (w.kode_wilayah || '%')
  AND o.deleted_at IS NULL
WHERE w.level = 3  -- kecamatan level
GROUP BY w.kode_wilayah, w.nama
ORDER BY jumlah_objek DESC;

-- 8. Test PostGIS boundary containment (wilayah filter)
SELECT o.id, o.nama_objek
FROM objek_pajak_daerah o
JOIN ref_wilayah w ON w.kode_wilayah = '35.78.01'  -- example: Surabaya Selatan
WHERE ST_Within(
  o.koordinat::geometry,
  w.batas::geometry
)
  AND o.deleted_at IS NULL;
-- Expected: only objects physically inside that kecamatan boundary

-- Clean up test data
DELETE FROM objek_pajak_daerah WHERE kode_objek = 'TEST-001';
```

### 9.2 Makefile Shortcuts (add to project root)

```makefile
# Makefile
db-up:
	docker compose up -d db

db-down:
	docker compose down

db-reset:
	docker compose down -v ; docker compose up -d db

db-shell:
	docker compose exec db psql -U pendataan -d pendataan_wp

db-migrate:
	npx drizzle-kit migrate --config apps/api/drizzle.config.ts

db-seed:
	npx tsx db/scripts/seed.ts

db-test-postgis:
	docker compose exec db psql -U pendataan -d pendataan_wp -c "SELECT postgis_version();"
```

---

## 10. Validation & Architecture Risks

### Known Risks & Mitigations

| Risk | Likelihood | Mitigation |
|---|---|---|
| Offline conflict complexity | Medium | Start with last-write-wins, add manual review in Phase 2 |
| PostGIS learning curve | Low | PostGIS is mature; Drizzle `sql` escape hatch handles spatial queries |
| Map tile loading on slow 4G | Medium | Workbox tile caching for assigned wilayah, progressive loading |
| Multi-kab/kota schema | Low | `kode_wilayah` column on all entities; row-level filtering by tenant |
| NPWPD generation collision | Low | DB UNIQUE constraint + optimistic retry in service |
| Phase 3 DJP data privacy | High | Staging tables separate from main schema; data masking on NIK in logs |

### Architecture Validation Checklist

- [x] PRD functional requirements mapped to API endpoints
- [x] All 12 tax types representable via JENIS_PAJAK_DAERAH + OBJEK_PBJT extension
- [x] 1 WP = 1 NPWPD enforced at DB level (UNIQUE constraint)
- [x] NIK required for OP enforced at DB level (CHECK constraint)
- [x] Coordinates stored as GEOGRAPHY with GIST index
- [x] Audit trail immutable (append-only table, no UPDATE/DELETE)
- [x] Soft delete on WP/objek (deleted_at column)
- [x] No PBB-P2 entities anywhere in schema
- [x] Offline sync protocol designed (push/pull endpoints)
- [x] Domain layer has zero dependency on Fastify
- [x] TypeScript strict mode throughout
- [x] Docker Compose for local dev

---

## 11. Architecture Decision Records (ADRs)

---

### ADR-001: Offline Sync Conflict Resolution Strategy

| Field | Value |
|---|---|
| **ID** | ADR-001 |
| **Date** | 2026-02-28 |
| **Status** | Accepted |
| **Deciders** | Yusuf - Tiga Sama, Winston (Architect), John (PM) |
| **Related** | §3.2 Sync Protocol, §4.7 Sync Conflict Rule |

#### Context

Petugas lapangan work in the field with poor connectivity (4G/3G). Multiple petugas may be assigned overlapping wilayah during a surge (e.g., census exercise), or a single petugas may sync from multiple devices. This creates a situation where:

- Two devices modify the same `wp_daerah` or `objek_pajak_daerah` record while offline
- Server receives both changes when both devices sync
- A decision must be made: which version to keep, and what to do with the discarded version

The domain also has a **regulatory requirement** (UU ITE, PP 71/2019): data corrections to WP records must be traceable. Simply discarding one version without a record is non-compliant.

#### Decision

**Use Last-Write-Wins (LWW) by `clientUpdatedAt` timestamp as the default resolution, combined with mandatory conflict flagging for admin review.**

Specifically:
1. The client record with the **later `clientUpdatedAt`** is applied to the server
2. **Both versions are persisted** in `sync_conflict_log` — the discarded version is never permanently lost
3. Server sets `needs_review = TRUE` on the conflict log entry
4. Admin dashboard shows a **"Konflik Data"** panel listing all unreviewed conflicts
5. Admin or supervisor reviews the conflict and either:  
   a. Confirms current version (mark reviewed, close)  
   b. Manually corrects the record and closes the conflict
6. Conflict log is **append-only** — no delete allowed (regulatory compliance)

Special case exceptions to LWW:
- If the server version has a **later `updated_at`** AND was updated by a **supervisor** or **admin** role, the server version wins (CLIENT_WINS is downgraded to SERVER_WINS)
- If the entity was **soft-deleted on server**, the client's UPDATE is rejected with `DELETED_ON_SERVER` conflict
- If only **non-overlapping fields** changed on both sides (e.g., device A updated `telepon`, device B updated `alamat`), the server **merges both** (no conflict flagged)

#### Alternatives Considered

| Option | Pros | Cons | Rejected Because |
|---|---|---|---|
| **Full CRDT** (Conflict-free Replicated Data Type) | No conflicts ever | Extremely complex to implement correctly for structured domain data (NPWPD, NIK, coordinates) | Complexity far exceeds benefit for this domain size |
| **Server always wins** | Simplest to implement | Mobile edits silently discarded — petugas work is lost | Unacceptable UX, defeats the purpose of offline work |
| **Client always wins** | Mobile edits always applied | Supervisor corrections could be overwritten by stale mobile data | Data integrity risk |
| **Operational Transform** | Granular field-level merge | Requires real-time connection or complex OT algorithm | Not feasible for offline-first with multi-day sync gaps |

#### Consequences

**Positive:**
- Simple to implement and understand
- Regulatory compliant — both versions preserved
- Admin has visibility and control over contested data
- Field petugas work is never silently discarded
- Merge path (non-overlapping fields) reduces flagged conflicts significantly

**Negative / Accepted Trade-offs:**
- Admin workload includes reviewing conflict logs (mitigated: expected rare, < 1% of syncs)
- `clientUpdatedAt` can be wrong if device clock is manipulated (mitigated: server compares against `sync_checkpoint.last_sync_at` to detect clock skew > 24h and rejects)
- In Phase 1, the "Konflik Data" admin UI adds implementation scope (mitigated: MVP shows count only, full review UI in Phase 2)

#### Implementation Files

- `apps/api/src/domain/sync/sync.service.ts` — conflict detection and resolution logic
- `apps/api/src/infrastructure/db/schema/sync-conflict-log.schema.ts` — Drizzle table
- `apps/api/src/http/routes/sync.route.ts` — push/pull endpoints
- `apps/web/src/features/sync/sync.engine.ts` — client-side conflict handler
- `apps/web/src/features/admin/QualityCheck.tsx` — admin conflict review UI

---

### ADR-002: Domain-First Monolith over Microservices

| Field | Value |
|---|---|
| **ID** | ADR-002 |
| **Date** | 2026-02-28 |
| **Status** | Accepted |

#### Context

Project is greenfield, team size is small-medium, domain is new (no existing service contracts). Tax types share common WP/objek entities — splitting by tax type would require cross-service joins or data duplication from day one.

#### Decision

**Single deployable monolith with domain-first internal structure.** Code is organized by domain (WP, objek-pajak, pbjt, sync) not by technical layer. Internal boundaries enforced by ESLint (see §3.8).

The architecture is **migration-ready**: because domain logic has zero Fastify dependencies, individual domains can be extracted to separate services (including Go rewrites) without changing domain code.

#### Consequences

- Simpler deployment for Phase 1-2 (single container)
- Domain boundary discipline is required from day 1 (enforced by ESLint rule in §3.8)
- If concurrent user load exceeds single-instance capacity, horizontal scaling of the monolith is the first response (stateless Fastify + external DB)

---

### ADR-003: GEOGRAPHY vs GEOMETRY for Coordinate Storage

| Field | Value |
|---|---|
| **ID** | ADR-003 |
| **Date** | 2026-02-28 |
| **Status** | Accepted |

#### Context

PostGIS offers two coordinate types: `GEOMETRY` (planar, fast) and `GEOGRAPHY` (spheroid, meters). For Indonesia spanning ~5000km East-West, planar calculations produce significant distance errors outside narrow zones.

#### Decision

**Use `GEOGRAPHY(POINT, 4326)`** for all coordinate columns. Distance calculations return accurate values in meters across the entire Indonesian archipelago without needing zone-specific projections.

#### Consequences

- Distance/area queries are accurate nationwide (critical for multi-kab/kota deployments)
- `GEOGRAPHY` operations are ~20% slower than `GEOMETRY` — acceptable given query volumes
- Map tile bbox queries still use `&&` operator which is supported on `GEOGRAPHY` with GIST index
- Developers must cast to `::geometry` for a small set of PostGIS functions that don't support `GEOGRAPHY` directly

---

## Out of Scope (Architecture)

- PBB-P2 database entities or API endpoints
- Payment / billing processing
- Native mobile app build (PWA sufficient for Phase 1)
- CI/CD pipeline (handled separately)
- Cloud infrastructure / Kubernetes (deployment concern, not architecture)
- Message queue / event streaming (not needed in Phase 1-2)
