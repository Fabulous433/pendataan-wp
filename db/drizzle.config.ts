import { defineConfig } from 'drizzle-kit'

export default defineConfig({
  schema: '../apps/api/src/infrastructure/db/schema/index.ts',
  out: './migrations',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env['DATABASE_URL'] ?? 'postgres://postgres:postgres@localhost:5433/pendataan_wp',
  },
  verbose: true,
  strict: true,
  extensionsFilters: ['postgis'],
  tablesFilter: [
    'users',
    'user_wilayah_assignment',
    'wp_daerah',
    'jenis_pajak_daerah',
    'objek_pajak_daerah',
    'objek_pbjt_mk',
    'objek_pbjt_ht',
    'objek_pbjt_hb',
    'objek_pbjt_pk',
    'objek_pbjt_ls',
    'ref_wilayah',
    'ref_rekening_pajak',
    'audit_log',
    'riwayat_status_wp',
    'riwayat_status_objek',
    'sync_checkpoint',
    'sync_conflict_log',
  ],
})
