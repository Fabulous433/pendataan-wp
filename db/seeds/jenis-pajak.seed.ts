import postgres from 'postgres'
import { drizzle } from 'drizzle-orm/postgres-js'
import { jenisPajakDaerah } from '../../apps/api/src/infrastructure/db/schema/jenis-pajak'

const DATABASE_URL =
  process.env['DATABASE_URL'] ??
  'postgres://postgres:postgres@localhost:5433/pendataan_wp'

const client = postgres(DATABASE_URL, { max: 1 })
const db = drizzle(client)

const JENIS_PAJAK_DATA = [
  { kode: 'PBJT-MK', nama: 'Pajak Makanan/Minuman', warnaHex: '#F97316', isPbjt: true, kodeRekPajak: '19' },
  { kode: 'PBJT-HT', nama: 'Pajak Hotel', warnaHex: '#3B82F6', isPbjt: true, kodeRekPajak: '19' },
  { kode: 'PBJT-HB', nama: 'Pajak Hiburan', warnaHex: '#A855F7', isPbjt: true, kodeRekPajak: '19' },
  { kode: 'PBJT-PK', nama: 'Pajak Parkir', warnaHex: '#EAB308', isPbjt: true, kodeRekPajak: '19' },
  { kode: 'PBJT-LS', nama: 'Pajak Listrik', warnaHex: '#EC4899', isPbjt: true, kodeRekPajak: '19' },
  { kode: 'BPHTB', nama: 'Bea Perolehan Hak atas Tanah dan Bangunan', warnaHex: '#10B981', isPbjt: false, kodeRekPajak: null },
  { kode: 'REKL', nama: 'Pajak Reklame', warnaHex: '#EF4444', isPbjt: false, kodeRekPajak: '09' },
  { kode: 'AIR-TH', nama: 'Pajak Air Tanah', warnaHex: '#06B6D4', isPbjt: false, kodeRekPajak: '12' },
  { kode: 'MBLB', nama: 'Pajak Mineral Bukan Logam dan Batuan', warnaHex: '#84CC16', isPbjt: false, kodeRekPajak: '14' },
  { kode: 'SBW', nama: 'Pajak Sarang Burung Walet', warnaHex: '#F59E0B', isPbjt: false, kodeRekPajak: '13' },
  { kode: 'OPS-PKB', nama: 'Opsen Pajak Kendaraan Bermotor', warnaHex: '#8B5CF6', isPbjt: false, kodeRekPajak: '20' },
  { kode: 'OPS-BBNKB', nama: 'Opsen Bea Balik Nama Kendaraan Bermotor', warnaHex: '#64748B', isPbjt: false, kodeRekPajak: '21' },
  { kode: 'OPS-MBLB', nama: 'Opsen Pajak Mineral Bukan Logam dan Batuan', warnaHex: '#78716C', isPbjt: false, kodeRekPajak: '18' },
] as const

export async function seedJenisPajak(): Promise<void> {
  console.log('Seeding jenis_pajak_daerah...')

  const rows = JENIS_PAJAK_DATA.map((row) => ({
    id: crypto.randomUUID(),
    ...row,
  }))

  await db
    .insert(jenisPajakDaerah)
    .values(rows)
    .onConflictDoNothing({ target: jenisPajakDaerah.kode })

  console.log(`✓ jenis_pajak_daerah: ${rows.length} rows seeded (idempotent)`)
}

// Run directly
if (import.meta.main) {
  await seedJenisPajak()
  await client.end()
}

export { JENIS_PAJAK_DATA }
