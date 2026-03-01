import postgres from 'postgres'
import { drizzle } from 'drizzle-orm/postgres-js'
import { refWilayah } from '../../apps/api/src/infrastructure/db/schema/ref-wilayah'
import wilayahData from '../data/wilayah-oku-selatan.json'

const DATABASE_URL =
  process.env['DATABASE_URL'] ??
  'postgres://postgres:postgres@localhost:5433/pendataan_wp'

const client = postgres(DATABASE_URL, { max: 1 })
const db = drizzle(client)

type JenisWilayah = 'PROVINSI' | 'KAB_KOTA' | 'KECAMATAN' | 'KELURAHAN' | 'DESA'

interface WilayahEntry {
  kode: string
  nama: string
  level: number
  jenis_wilayah: JenisWilayah
  kode_induk: string | null
}

export async function seedWilayah(): Promise<void> {
  console.log('Seeding ref_wilayah (format PATDA)...')

  const entries = wilayahData.wilayah as WilayahEntry[]

  // Insert level by level so kode_induk parents always exist first
  const sorted = [...entries].sort((a, b) => a.level - b.level)

  let count = 0

  for (const entry of sorted) {
    await db
      .insert(refWilayah)
      .values({
        id: crypto.randomUUID(),
        kodeWilayah: entry.kode,
        kodeInduk: entry.kode_induk ?? null,
        nama: entry.nama,
        level: entry.level,
        jenisWilayah: entry.jenis_wilayah,
        batas: null,
        centroid: null,
      })
      .onConflictDoNothing({ target: refWilayah.kodeWilayah })

    count++
  }

  console.log(`✓ ref_wilayah: ${count} entries processed`)
}

// Run directly
if (import.meta.main) {
  await seedWilayah()
  await client.end()
}

