import postgres from 'postgres'
import { drizzle } from 'drizzle-orm/postgres-js'
import { sql } from 'drizzle-orm'
import { refRekeningPajak } from '../../apps/api/src/infrastructure/db/schema/ref-rekening-pajak'

const DATABASE_URL =
  process.env['DATABASE_URL'] ??
  'postgres://postgres:postgres@localhost:5433/pendataan_wp'

const client = postgres(DATABASE_URL, { max: 1 })
const db = drizzle(client)

/**
 * Mapping from CSV "JENIS PAJAK" label → jenis_pajak_daerah.kode
 */
const JENIS_PAJAK_MAP: Record<string, string> = {
  'Reklame': 'REKL',
  'Air Tanah': 'AIR-TH',
  'Sarang Burung Walet': 'SBW',
  'Mineral Bukan Logam dan Batuan': 'MBLB',
  'Opsen Pajak Mineral Bukan Logam dan Batuan (MBLB)': 'OPS-MBLB',
  'PBJT - Makanan dan/atau Minuman': 'PBJT-MK',
  'PBJT - Tenaga Listrik': 'PBJT-LS',
  'PBJT - Jasa Perhotelan': 'PBJT-HT',
  'PBJT - Jasa Parkir': 'PBJT-PK',
  'PBJT - Jasa Kesenian dan Hiburan': 'PBJT-HB',
  'Opsen Pajak Kendaraan Bermotor (PKB)': 'OPS-PKB',
  'Opsen Bea Balik Nama Kendaraan Bermotor (BBNKB)': 'OPS-BBNKB',
}

/**
 * Raw rekening data derived from:
 * - KEPMENDAGRI NO. 050-5889 TAHUN 2021
 * - KEPMENDAGRI NO. 900.1.15.5-1317 TAHUN 2023
 * - SURAT DIRJEN BINA KEUDA NO. 900.1.15.5-20741-KEUDA TAHUN 2023 (HKPD PDL)
 */
const REKENING_DATA = [
  // Reklame (09)
  { kode: '4.1.01.09.01.0001', nama: 'Reklame Papan/Billboard/Videotron/Megatron', jenis: 'Reklame' },
  { kode: '4.1.01.09.02.0001', nama: 'Reklame Kain', jenis: 'Reklame' },
  { kode: '4.1.01.09.03.0001', nama: 'Reklame Melekat/Stiker', jenis: 'Reklame' },
  { kode: '4.1.01.09.04.0001', nama: 'Reklame Selebaran', jenis: 'Reklame' },
  { kode: '4.1.01.09.05.0001', nama: 'Reklame Berjalan', jenis: 'Reklame' },
  { kode: '4.1.01.09.06.0001', nama: 'Reklame Udara', jenis: 'Reklame' },
  { kode: '4.1.01.09.07.0001', nama: 'Reklame Apung', jenis: 'Reklame' },
  { kode: '4.1.01.09.09.0001', nama: 'Reklame Film/Slide', jenis: 'Reklame' },
  { kode: '4.1.01.09.10.0001', nama: 'Reklame Peragaan', jenis: 'Reklame' },

  // Air Tanah (12)
  { kode: '4.1.01.12.01.0001', nama: 'Air Tanah', jenis: 'Air Tanah' },

  // Sarang Burung Walet (13)
  { kode: '4.1.01.13.01.0001', nama: 'Sarang Burung Walet', jenis: 'Sarang Burung Walet' },

  // Mineral Bukan Logam dan Batuan (14)
  { kode: '4.1.01.14.01.0001', nama: 'Asbes', jenis: 'Mineral Bukan Logam dan Batuan' },
  { kode: '4.1.01.14.02.0001', nama: 'Batu Tulis', jenis: 'Mineral Bukan Logam dan Batuan' },
  { kode: '4.1.01.14.03.0001', nama: 'Batu Setengah Permata', jenis: 'Mineral Bukan Logam dan Batuan' },
  { kode: '4.1.01.14.04.0001', nama: 'Batu Kapur', jenis: 'Mineral Bukan Logam dan Batuan' },
  { kode: '4.1.01.14.05.0001', nama: 'Batu Apung', jenis: 'Mineral Bukan Logam dan Batuan' },
  { kode: '4.1.01.14.06.0001', nama: 'Batu Permata', jenis: 'Mineral Bukan Logam dan Batuan' },
  { kode: '4.1.01.14.07.0001', nama: 'Bentonit', jenis: 'Mineral Bukan Logam dan Batuan' },
  { kode: '4.1.01.14.08.0001', nama: 'Dolomit', jenis: 'Mineral Bukan Logam dan Batuan' },
  { kode: '4.1.01.14.09.0001', nama: 'Felspar', jenis: 'Mineral Bukan Logam dan Batuan' },
  { kode: '4.1.01.14.10.0001', nama: 'Garam Batu (Halite)', jenis: 'Mineral Bukan Logam dan Batuan' },
  { kode: '4.1.01.14.11.0001', nama: 'Grafit', jenis: 'Mineral Bukan Logam dan Batuan' },
  { kode: '4.1.01.14.12.0001', nama: 'Granit/Andesit', jenis: 'Mineral Bukan Logam dan Batuan' },
  { kode: '4.1.01.14.13.0001', nama: 'Gips', jenis: 'Mineral Bukan Logam dan Batuan' },
  { kode: '4.1.01.14.14.0001', nama: 'Kalsit', jenis: 'Mineral Bukan Logam dan Batuan' },
  { kode: '4.1.01.14.15.0001', nama: 'Kaolin', jenis: 'Mineral Bukan Logam dan Batuan' },
  { kode: '4.1.01.14.16.0001', nama: 'Leusit', jenis: 'Mineral Bukan Logam dan Batuan' },
  { kode: '4.1.01.14.17.0001', nama: 'Magnesit', jenis: 'Mineral Bukan Logam dan Batuan' },
  { kode: '4.1.01.14.18.0001', nama: 'Mika', jenis: 'Mineral Bukan Logam dan Batuan' },
  { kode: '4.1.01.14.19.0001', nama: 'Marmer', jenis: 'Mineral Bukan Logam dan Batuan' },
  { kode: '4.1.01.14.20.0001', nama: 'Nitrat', jenis: 'Mineral Bukan Logam dan Batuan' },
  { kode: '4.1.01.14.21.0001', nama: 'Opsidien', jenis: 'Mineral Bukan Logam dan Batuan' },
  { kode: '4.1.01.14.22.0001', nama: 'Oker', jenis: 'Mineral Bukan Logam dan Batuan' },
  { kode: '4.1.01.14.23.0001', nama: 'Pasir dan Kerikil', jenis: 'Mineral Bukan Logam dan Batuan' },
  { kode: '4.1.01.14.24.0001', nama: 'Pasir Kuarsa', jenis: 'Mineral Bukan Logam dan Batuan' },
  { kode: '4.1.01.14.25.0001', nama: 'Perlit', jenis: 'Mineral Bukan Logam dan Batuan' },
  { kode: '4.1.01.14.26.0001', nama: 'Phospat', jenis: 'Mineral Bukan Logam dan Batuan' },
  { kode: '4.1.01.14.27.0001', nama: 'Talk', jenis: 'Mineral Bukan Logam dan Batuan' },
  { kode: '4.1.01.14.28.0001', nama: 'Tanah Serap (Fullers Earth)', jenis: 'Mineral Bukan Logam dan Batuan' },
  { kode: '4.1.01.14.29.0001', nama: 'Tanah Diatome', jenis: 'Mineral Bukan Logam dan Batuan' },
  { kode: '4.1.01.14.30.0001', nama: 'Tanah Liat', jenis: 'Mineral Bukan Logam dan Batuan' },
  { kode: '4.1.01.14.31.0001', nama: 'Tawas (Alum)', jenis: 'Mineral Bukan Logam dan Batuan' },
  { kode: '4.1.01.14.32.0001', nama: 'Tras', jenis: 'Mineral Bukan Logam dan Batuan' },
  { kode: '4.1.01.14.33.0001', nama: 'Yarosif', jenis: 'Mineral Bukan Logam dan Batuan' },
  { kode: '4.1.01.14.34.0001', nama: 'Zeolit', jenis: 'Mineral Bukan Logam dan Batuan' },
  { kode: '4.1.01.14.35.0001', nama: 'Basal', jenis: 'Mineral Bukan Logam dan Batuan' },
  { kode: '4.1.01.14.36.0001', nama: 'Trakit', jenis: 'Mineral Bukan Logam dan Batuan' },
  { kode: '4.1.01.14.37.0001', nama: 'Mineral bukan Logam dan Batuan Lainnya', jenis: 'Mineral Bukan Logam dan Batuan' },
  { kode: '4.1.01.14.38.0001', nama: 'Belerang', jenis: 'Mineral Bukan Logam dan Batuan' },
  { kode: '4.1.01.14.39.0001', nama: 'Mineral bukan Logam dan Batuan Ikutan Dalam Suatu Pertambangan Mineral', jenis: 'Mineral Bukan Logam dan Batuan' },

  // Opsen MBLB (18)
  { kode: '4.1.01.18.01.0001', nama: 'Opsen Pajak Mineral Bukan Logam dan Batuan (MBLB)', jenis: 'Opsen Pajak Mineral Bukan Logam dan Batuan (MBLB)' },

  // PBJT (19)
  { kode: '4.1.01.19.01.0001', nama: 'PBJT - Restoran', jenis: 'PBJT - Makanan dan/atau Minuman' },
  { kode: '4.1.01.19.01.0002', nama: 'PBJT - Penyedia Jasa Boga atau Katering', jenis: 'PBJT - Makanan dan/atau Minuman' },
  { kode: '4.1.01.19.02.0001', nama: 'PBJT - Konsumsi Tenaga Listrik dari Sumber Lain', jenis: 'PBJT - Tenaga Listrik' },
  { kode: '4.1.01.19.02.0002', nama: 'PBJT - Konsumsi Tenaga Listrik yang Dihasilkan Sendiri', jenis: 'PBJT - Tenaga Listrik' },
  { kode: '4.1.01.19.03.0001', nama: 'PBJT - Hotel', jenis: 'PBJT - Jasa Perhotelan' },
  { kode: '4.1.01.19.03.0002', nama: 'PBJT - Hostel', jenis: 'PBJT - Jasa Perhotelan' },
  { kode: '4.1.01.19.03.0003', nama: 'PBJT - Vila', jenis: 'PBJT - Jasa Perhotelan' },
  { kode: '4.1.01.19.03.0004', nama: 'PBJT - Pondok Wisata', jenis: 'PBJT - Jasa Perhotelan' },
  { kode: '4.1.01.19.03.0005', nama: 'PBJT - Motel', jenis: 'PBJT - Jasa Perhotelan' },
  { kode: '4.1.01.19.03.0006', nama: 'PBJT - Losmen', jenis: 'PBJT - Jasa Perhotelan' },
  { kode: '4.1.01.19.03.0007', nama: 'PBJT - Wisma Pariwisata', jenis: 'PBJT - Jasa Perhotelan' },
  { kode: '4.1.01.19.03.0008', nama: 'PBJT - Pesanggarahan', jenis: 'PBJT - Jasa Perhotelan' },
  { kode: '4.1.01.19.03.0009', nama: 'PBJT - Rumah Penginapan/Guesthouse/Bungalo/Resort/Cottage', jenis: 'PBJT - Jasa Perhotelan' },
  { kode: '4.1.01.19.03.0010', nama: 'PBJT - Tempat Tinggal Pribadi yang Difungsikan sebagai Hotel', jenis: 'PBJT - Jasa Perhotelan' },
  { kode: '4.1.01.19.03.0011', nama: 'PBJT - Glamping', jenis: 'PBJT - Jasa Perhotelan' },
  { kode: '4.1.01.19.04.0001', nama: 'PBJT - Penyediaan atau Penyelenggaraan Tempat Parkir', jenis: 'PBJT - Jasa Parkir' },
  { kode: '4.1.01.19.04.0002', nama: 'PBJT - Pelayanan Memarkirkan Kendaraan (Parkir Valet)', jenis: 'PBJT - Jasa Parkir' },
  { kode: '4.1.01.19.05.0001', nama: 'PBJT - Tontonan Film atau Bentuk Tontonan Audio Visual Lainnya yang Dipertontonkan secara Langsung di Suatu Lokasi Tertentu', jenis: 'PBJT - Jasa Kesenian dan Hiburan' },
  { kode: '4.1.01.19.05.0002', nama: 'PBJT - Pergelaran Kesenian, Musik, Tari, dan/atau Busana', jenis: 'PBJT - Jasa Kesenian dan Hiburan' },
  { kode: '4.1.01.19.05.0003', nama: 'PBJT - Kontes Kecantikan', jenis: 'PBJT - Jasa Kesenian dan Hiburan' },
  { kode: '4.1.01.19.05.0004', nama: 'PBJT - Kontes Binaraga', jenis: 'PBJT - Jasa Kesenian dan Hiburan' },
  { kode: '4.1.01.19.05.0005', nama: 'PBJT - Pameran', jenis: 'PBJT - Jasa Kesenian dan Hiburan' },
  { kode: '4.1.01.19.05.0006', nama: 'PBJT - Pertunjukan Sirkus, Akrobat, dan Sulap', jenis: 'PBJT - Jasa Kesenian dan Hiburan' },
  { kode: '4.1.01.19.05.0007', nama: 'PBJT - Pacuan Kuda dan Perlombaan Kendaraan Bermotor', jenis: 'PBJT - Jasa Kesenian dan Hiburan' },
  { kode: '4.1.01.19.05.0008', nama: 'PBJT - Permainan Ketangkasan', jenis: 'PBJT - Jasa Kesenian dan Hiburan' },
  { kode: '4.1.01.19.05.0009', nama: 'PBJT - Olahraga Permainan dengan Menggunakan Tempat/Ruang dan/atau Peralatan dan Perlengkapan untuk Olahraga dan Kebugaran', jenis: 'PBJT - Jasa Kesenian dan Hiburan' },
  { kode: '4.1.01.19.05.0010', nama: 'PBJT - Rekreasi Wahana Air, Wahana Ekologi, Wahana Pendidikan, Wahana Budaya, Wahana Salju, Wahana Permainan, Pemancingan, Agrowisata, dan Kebun Binatang', jenis: 'PBJT - Jasa Kesenian dan Hiburan' },
  { kode: '4.1.01.19.05.0011', nama: 'PBJT - Panti Pijat dan Pijat Refleksi', jenis: 'PBJT - Jasa Kesenian dan Hiburan' },
  { kode: '4.1.01.19.05.0012', nama: 'PBJT - Distkotek, Karaoke, Kelab Malam, Bar, dan Mandi Uap/Spa', jenis: 'PBJT - Jasa Kesenian dan Hiburan' },

  // Opsen PKB (20)
  { kode: '4.1.01.20.01.0001', nama: 'Opsen PKB', jenis: 'Opsen Pajak Kendaraan Bermotor (PKB)' },

  // Opsen BBNKB (21)
  { kode: '4.1.01.21.01.0001', nama: 'Opsen BBNKB', jenis: 'Opsen Bea Balik Nama Kendaraan Bermotor (BBNKB)' },
]

/**
 * Parse kode_rekening '4.1.01.AA.BB.CCCC' → { kodePajak, kodeSubPajak, kodeRincian }
 */
function parseKodeRekening(kodeRekening: string): {
  kodePajak: string
  kodeSubPajak: string
  kodeRincian: string
} {
  const parts = kodeRekening.split('.')
  // parts: ['4', '1', '01', 'AA', 'BB', 'CCCC']
  const kodePajak = parts[3]!.padStart(2, '0')    // AA
  const kodeSubPajak = parts[4]!.padStart(2, '0') // BB
  const subSubRaw = parts[5]!                       // CCCC (e.g. '0001')
  const kodeRincian = subSubRaw.slice(-2)           // CC (last 2 digits)
  return { kodePajak, kodeSubPajak, kodeRincian }
}

export async function seedRekeningPajak(): Promise<void> {
  console.log('Seeding ref_rekening_pajak...')

  // 1. Fetch jenis_pajak_daerah rows to resolve IDs
  const jpRows = await db.execute<{ id: string; kode: string }>(
    sql`SELECT id, kode FROM jenis_pajak_daerah`,
  )
  const jpArr = jpRows as unknown as Array<{ id: string; kode: string }>
  const jpMap = new Map(jpArr.map((r) => [r.kode, r.id]))

  // 2. Build insert rows
  const rows = REKENING_DATA.map((r) => {
    const jpKode = JENIS_PAJAK_MAP[r.jenis]
    if (!jpKode) throw new Error(`Unknown JENIS PAJAK: '${r.jenis}'`)
    const jpId = jpMap.get(jpKode)
    if (!jpId) throw new Error(`jenis_pajak_daerah kode='${jpKode}' not found in DB — run seedJenisPajak first`)

    const { kodePajak, kodeSubPajak, kodeRincian } = parseKodeRekening(r.kode)

    return {
      id: crypto.randomUUID(),
      kodeRekening: r.kode,
      namaRekening: r.nama,
      jenisPajakDaerahId: jpId,
      kodePajak,
      kodeSubPajak,
      kodeRincian,
    }
  })

  await db
    .insert(refRekeningPajak)
    .values(rows)
    .onConflictDoNothing({ target: refRekeningPajak.kodeRekening })

  console.log(`✓ ref_rekening_pajak: ${rows.length} rows seeded (idempotent)`)
}

// Run directly
if (import.meta.main) {
  await seedRekeningPajak()
  await client.end()
}

export { REKENING_DATA, JENIS_PAJAK_MAP, parseKodeRekening }
