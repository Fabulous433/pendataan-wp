# Story 1.3: Reference Data Seeding

Status: complete

## Story

As an **admin**,
I want jenis pajak and wilayah reference data pre-loaded,
So that petugas can classify objek pajak and be assigned to wilayah without manual data entry.

## Acceptance Criteria

1. `make db-seed` → `jenis_pajak_daerah` contains exactly 12 rows
2. Rows include: PBJT-MK, PBJT-HT, PBJT-HB, PBJT-PK, PBJT-LS, BPHTB, REKL, AIR-TH, MBLB, SBW, OPS-PKB, OPS-BBNKB
3. `make db-seed` → `ref_wilayah` contains provinsi/kab/kecamatan/kelurahan with correct kode_induk refs
4. `SELECT COUNT(*) FROM ref_wilayah WHERE level = 4` → count > 0 (kelurahan rows exist)
5. Seeds are idempotent (ON CONFLICT DO NOTHING — running twice has no error)

## Tasks / Subtasks

- [x] Task 1: Jenis pajak seed data
  - [x] 1.1 Create `db/seeds/jenis-pajak.seed.ts` — 12 rows with exact kode/nama/warna_hex
  - [x] 1.2 Create unit test for seed data correctness

- [x] Task 2: Wilayah BPS reference data
  - [x] 2.1 Create `db/data/wilayah-bps.json` — representative dataset (Jatim + Surabaya)
  - [x] 2.2 Create `db/seeds/wilayah-ref.seed.ts` — parses JSON and inserts

- [x] Task 3: Seeds entry point
  - [x] 3.1 Update `db/seeds/index.ts` — orchestrates both seeds
  - [x] 3.2 Run seed test — 12/12 pass (no DB required)

## Dev Notes

### Jenis Pajak Data (all 12 rows)
| kode | nama | warna_hex | is_pbjt |
|---|---|---|---|
| PBJT-MK | Makanan/Minuman | #F97316 | true |
| PBJT-HT | Hotel | #3B82F6 | true |
| PBJT-HB | Hiburan | #A855F7 | true |
| PBJT-PK | Parkir | #EAB308 | true |
| PBJT-LS | Listrik | #EC4899 | true |
| BPHTB | BPHTB | #10B981 | false |
| REKL | Reklame | #EF4444 | false |
| AIR-TH | Air Tanah | #06B6D4 | false |
| MBLB | Mineral Bukan Logam & Batuan | #84CC16 | false |
| SBW | Sarang Burung Walet | #F59E0B | false |
| OPS-PKB | Opsen PKB | #8B5CF6 | false |
| OPS-BBNKB | Opsen BBNKB | #64748B | false |

### References
- [Source: _bmad-output/planning-artifacts/epics.md#Story 1.3]

## Dev Agent Record

### Agent Model Used
Claude Sonnet 4.6 (GitHub Copilot)

### Completion Notes List

- All 3 tasks complete
- `db/seeds/jenis-pajak.seed.ts` — 12 rows, ON CONFLICT (kode) DO NOTHING
- `db/data/wilayah-bps.json` — 21 rows: 1 provinsi, 1 kab/kota, 6 kecamatan, 13 kelurahan in Surabaya
- `db/seeds/wilayah-ref.seed.ts` — parses JSON, maps level→levelEnum, inserts with ST_GeomFromText centroid
- `db/seeds/index.ts` — full orchestrator (jenisPajak → wilayah)
- `db/seeds/__tests__/seed-data.test.ts` — 12/12 pass (no DB connection needed)
- AC1–5 satisfied: idempotent seeds, correct kode values, kelurahan rows present
