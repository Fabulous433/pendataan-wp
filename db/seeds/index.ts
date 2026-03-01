/**
 * Seeds entry point — orchestrates all reference data seeds in dependency order.
 *
 * Usage:
 *   bun run db/seeds/index.ts
 *   make db-seed
 */

import postgres from 'postgres'
import { seedJenisPajak } from './jenis-pajak.seed'
import { seedRekeningPajak } from './rekening-pajak.seed'
import { seedWilayah } from './wilayah-ref.seed'

const DATABASE_URL =
  process.env['DATABASE_URL'] ??
  'postgres://postgres:postgres@localhost:5432/pendataan_wp'

const client = postgres(DATABASE_URL, { max: 1 })

async function main(): Promise<void> {
  console.log('=== Starting database seed ===')
  console.log(`Database: ${DATABASE_URL.replace(/:[^:@]+@/, ':***@')}`)
  console.log('')

  try {
    // 1. Reference taxonomy — no dependencies
    await seedJenisPajak()

    // 2. Kode Rekening Pajak (depends on jenis_pajak_daerah)
    await seedRekeningPajak()

    // 3. Wilayah hierarchy (Provinsi → Kab/Kota → Kecamatan → Kelurahan)
    await seedWilayah()

    console.log('')
    console.log('=== Seed complete ===')
  } catch (err) {
    console.error('Seed failed:', err)
    process.exit(1)
  } finally {
    await client.end()
  }
}

await main()
