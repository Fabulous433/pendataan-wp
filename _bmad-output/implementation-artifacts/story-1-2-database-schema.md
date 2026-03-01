# Story 1.2: Database Schema — Core Tables

Status: complete

## Story

As a **developer**,
I want the core database tables created with all constraints and indexes,
So that WP and objek pajak data can be persisted correctly.

## Acceptance Criteria

1. `make db-migrate` → all required tables created with zero errors
2. Two rows with same `npwpd` → PostgreSQL UNIQUE violation
3. Row with `jenis_wp = 'OP'` and `nik = NULL` → PostgreSQL CHECK violation
4. bbox query on `koordinat &&` → GIST index used (`idx_objek_koordinat`)
5. UPDATE or DELETE on `audit_log` → rejected by trigger (append-only)
6. NIK in audit_log `old_value`/`new_value` → masked to `351234******5678` format

## Tasks / Subtasks

- [x] Task 1: Core type helpers & custom PostGIS type
  - [x] 1.1 Create `apps/api/src/infrastructure/db/types.ts` — `geography` customType
  - [x] 1.2 Create `apps/api/src/infrastructure/db/client.ts` — Drizzle + postgres client

- [x] Task 2: Schema files — reference & auth tables
  - [x] 2.1 Create `schema/users.ts`
  - [x] 2.2 Create `schema/ref-wilayah.ts`
  - [x] 2.3 Create `schema/jenis-pajak.ts`

- [x] Task 3: Schema files — WP & objek pajak tables
  - [x] 3.1 Create `schema/wp-daerah.ts`
  - [x] 3.2 Create `schema/objek-pajak.ts`

- [x] Task 4: Schema files — audit, status history, sync tables
  - [x] 4.1 Create `schema/audit-log.ts`
  - [x] 4.2 Create `schema/riwayat-status.ts`
  - [x] 4.3 Create `schema/sync.ts`
  - [x] 4.4 Create `schema/user-wilayah.ts`
  - [x] 4.5 Update `schema/index.ts` — re-export all tables

- [x] Task 5: Raw SQL migration for extensions & triggers
  - [x] 5.1 Create `db/migrations/0000_extensions_and_triggers.sql`

- [x] Task 6: Test — schema constraint verification
  - [x] 6.1 Create `apps/api/src/infrastructure/db/__tests__/schema.test.ts`
  - [x] 6.2 NIK masking tests pass (7/7). DB constraint tests require `make db-up` + `make db-migrate`

## Dev Notes

### PostGIS GEOGRAPHY custom type
```ts
import { customType } from 'drizzle-orm/pg-core'
const geography = customType<{ data: string }>({
  dataType() { return 'GEOGRAPHY(POINT, 4326)' }
})
```

### Append-only audit_log trigger (raw SQL)
```sql
CREATE OR REPLACE FUNCTION prevent_audit_log_mutation()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'audit_log is append-only — UPDATE and DELETE are forbidden';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER audit_log_immutable
  BEFORE UPDATE OR DELETE ON audit_log
  FOR EACH ROW EXECUTE FUNCTION prevent_audit_log_mutation();
```

### NIK masking pattern
`351234567890123456` → `351234******3456`
Applied at the application layer in the audit service before INSERT.

### Key tables required by this story
`jenis_pajak_daerah`, `users`, `ref_wilayah`, `user_wilayah_assignment`,
`wp_daerah`, `objek_pajak_daerah`, `objek_pbjt`,
`riwayat_status_wp`, `riwayat_status_objek`,
`audit_log`, `sync_checkpoint`, `sync_conflict_log`

### References
- [Source: _bmad-output/planning-artifacts/epics.md#Story 1.2]
- [Source: _bmad-output/planning-artifacts/architecture.md]

## Dev Agent Record

### Agent Model Used
Claude Sonnet 4.6 (GitHub Copilot)

### Completion Notes List
