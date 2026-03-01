import { sql } from 'drizzle-orm'
import { db } from '../client'
import {
  objekDetailRekl,
  objekDetailAirTh,
  objekDetailSbw,
  objekDetailBphtb,
  objekDetailMblb,
  objekDetailOpsPkb,
  objekDetailOpsBbnkb,
  objekDetailOpsMblb,
} from '../schema/other-detail'

// ── Domain types (owned here, re-exported via objek.service) ──────────────────

export type JenisDetail = 'REKL' | 'AIR-TH' | 'SBW' | 'BPHTB' | 'MBLB' | 'OPS-PKB' | 'OPS-BBNKB' | 'OPS-MBLB'

export interface ObjekNonPbjtDetailBase {
  id: string
  objekId: string
  jenisDetail: JenisDetail
  createdAt: Date
  updatedAt: Date
}

export interface DetailRekl extends ObjekNonPbjtDetailBase {
  jenisDetail: 'REKL'
  judulReklame: string | null
  jenisKonstruksi: string | null
  ukuranPanjang: string | null
  ukuranLebar: string | null
  luasTotal: string | null
  nilaiSewa: string | null
  lamaPemasanganHari: number | null
  tanggalPasang: string | null
  tanggalLepas: string | null
}

export interface DetailAirTh extends ObjekNonPbjtDetailBase {
  jenisDetail: 'AIR-TH'
  adaAlatPengukur: boolean
  tipeKriteriaAir: string | null
  kelompokUsaha: string | null
  kedalamanSumurMeter: string | null
  estimasiVolumeM3Bulan: string | null
  estimasiOmzetUsaha: string | null
}

export interface DetailSbw extends ObjekNonPbjtDetailBase {
  jenisDetail: 'SBW'
  tipeSarang: string | null
  luasGedungM2: string | null
  jumlahLantai: number | null
  estimasiProduksiKgBulan: string | null
  hargaPerKg: string | null
}

export interface DetailBphtb extends ObjekNonPbjtDetailBase {
  jenisDetail: 'BPHTB'
  luasTanahM2: string | null
  luasBangunanM2: string | null
  njopTanah: string | null
  njopBangunan: string | null
  njopTotal: string | null
  jenisTanah: string | null
  jenisPenggunaanBangunan: string | null
  jenisTransaksi: string | null
  namaPihakKedua: string | null
  nikPihakKedua: string | null
  alamatPihakKedua: string | null
}

export interface DetailMblb extends ObjekNonPbjtDetailBase {
  jenisDetail: 'MBLB'
  jenisMineral: string | null
  lokasiTambang: string | null
  luasAreaTambang: string | null
  volumeProduksiM3Bulan: string | null
  izinUsahaNomor: string | null
  estimasiOmzetBulan: string | null
}

export interface DetailOpsPkb extends ObjekNonPbjtDetailBase {
  jenisDetail: 'OPS-PKB'
  jenisKendaraan: string | null
  noPolisi: string | null
  merekKendaraan: string | null
  tahunKendaraan: number | null
  ccMesin: number | null
  bobotKendaraanKg: number | null
}

export interface DetailOpsBbnkb extends ObjekNonPbjtDetailBase {
  jenisDetail: 'OPS-BBNKB'
  jenisKendaraan: string | null
  noPolisi: string | null
  merekKendaraan: string | null
  tahunKendaraan: number | null
  statusKendaraan: string | null
  namaPenjual: string | null
  nikPenjual: string | null
  alamatPenjual: string | null
}

export interface DetailOpsMblb extends ObjekNonPbjtDetailBase {
  jenisDetail: 'OPS-MBLB'
  jenisMineral: string | null
  volumeProduksiM3Bulan: string | null
  estimasiOmzetBulan: string | null
  asalDaerah: string | null
}

export type ObjekNonPbjtDetail =
  | DetailRekl
  | DetailAirTh
  | DetailSbw
  | DetailBphtb
  | DetailMblb
  | DetailOpsPkb
  | DetailOpsBbnkb
  | DetailOpsMblb

// ── Record types ──────────────────────────────────────────────────────────────

export type DetailReklRecord = typeof objekDetailRekl.$inferSelect
export type DetailAirThRecord = typeof objekDetailAirTh.$inferSelect
export type DetailSbwRecord = typeof objekDetailSbw.$inferSelect
export type DetailBphtbRecord = typeof objekDetailBphtb.$inferSelect
export type DetailMblbRecord = typeof objekDetailMblb.$inferSelect
export type DetailOpsPkbRecord = typeof objekDetailOpsPkb.$inferSelect
export type DetailOpsBbnkbRecord = typeof objekDetailOpsBbnkb.$inferSelect
export type DetailOpsMblbRecord = typeof objekDetailOpsMblb.$inferSelect

// ── Mappers ───────────────────────────────────────────────────────────────────

function reklToDetail(r: DetailReklRecord): ObjekNonPbjtDetail {
  return {
    id: r.id, objekId: r.objekId, jenisDetail: 'REKL',
    judulReklame: r.judulReklame ?? null,
    jenisKonstruksi: r.jenisKonstruksi ?? null,
    ukuranPanjang: r.ukuranPanjang ?? null,
    ukuranLebar: r.ukuranLebar ?? null,
    luasTotal: r.luasTotal ?? null,
    nilaiSewa: r.nilaiSewa ?? null,
    lamaPemasanganHari: r.lamaPemasanganHari ?? null,
    tanggalPasang: r.tanggalPasang ?? null,
    tanggalLepas: r.tanggalLepas ?? null,
    createdAt: r.createdAt, updatedAt: r.updatedAt,
  }
}

function airThToDetail(r: DetailAirThRecord): ObjekNonPbjtDetail {
  return {
    id: r.id, objekId: r.objekId, jenisDetail: 'AIR-TH',
    adaAlatPengukur: r.adaAlatPengukur ?? false,
    tipeKriteriaAir: r.tipeKriteriaAir ?? null,
    kelompokUsaha: r.kelompokUsaha ?? null,
    kedalamanSumurMeter: r.kedalamanSumurMeter ?? null,
    estimasiVolumeM3Bulan: r.estimasiVolumeM3Bulan ?? null,
    estimasiOmzetUsaha: r.estimasiOmzetUsaha ?? null,
    createdAt: r.createdAt, updatedAt: r.updatedAt,
  }
}

function sbwToDetail(r: DetailSbwRecord): ObjekNonPbjtDetail {
  return {
    id: r.id, objekId: r.objekId, jenisDetail: 'SBW',
    tipeSarang: r.tipeSarang ?? null,
    luasGedungM2: r.luasGedungM2 ?? null,
    jumlahLantai: r.jumlahLantai ?? null,
    estimasiProduksiKgBulan: r.estimasiProduksiKgBulan ?? null,
    hargaPerKg: r.hargaPerKg ?? null,
    createdAt: r.createdAt, updatedAt: r.updatedAt,
  }
}

function bphtbToDetail(r: DetailBphtbRecord): ObjekNonPbjtDetail {
  return {
    id: r.id, objekId: r.objekId, jenisDetail: 'BPHTB',
    luasTanahM2: r.luasTanahM2 ?? null,
    luasBangunanM2: r.luasBangunanM2 ?? null,
    njopTanah: r.njopTanah ?? null,
    njopBangunan: r.njopBangunan ?? null,
    njopTotal: r.njopTotal ?? null,
    jenisTanah: r.jenisTanah ?? null,
    jenisPenggunaanBangunan: r.jenisPenggunaanBangunan ?? null,
    jenisTransaksi: r.jenisTransaksi ?? null,
    namaPihakKedua: r.namaPihakKedua ?? null,
    nikPihakKedua: r.nikPihakKedua ?? null,
    alamatPihakKedua: r.alamatPihakKedua ?? null,
    createdAt: r.createdAt, updatedAt: r.updatedAt,
  }
}

function mblbToDetail(r: DetailMblbRecord): ObjekNonPbjtDetail {
  return {
    id: r.id, objekId: r.objekId, jenisDetail: 'MBLB',
    jenisMineral: r.jenisMineral ?? null,
    lokasiTambang: r.lokasiTambang ?? null,
    luasAreaTambang: r.luasAreaTambang ?? null,
    volumeProduksiM3Bulan: r.volumeProduksiM3Bulan ?? null,
    izinUsahaNomor: r.izinUsahaNomor ?? null,
    estimasiOmzetBulan: r.estimasiOmzetBulan ?? null,
    createdAt: r.createdAt, updatedAt: r.updatedAt,
  }
}

function opsPkbToDetail(r: DetailOpsPkbRecord): ObjekNonPbjtDetail {
  return {
    id: r.id, objekId: r.objekId, jenisDetail: 'OPS-PKB',
    jenisKendaraan: r.jenisKendaraan ?? null,
    noPolisi: r.noPolisi ?? null,
    merekKendaraan: r.merekKendaraan ?? null,
    tahunKendaraan: r.tahunKendaraan ?? null,
    ccMesin: r.ccMesin ?? null,
    bobotKendaraanKg: r.bobotKendaraanKg ?? null,
    createdAt: r.createdAt, updatedAt: r.updatedAt,
  }
}

function opsBbnkbToDetail(r: DetailOpsBbnkbRecord): ObjekNonPbjtDetail {
  return {
    id: r.id, objekId: r.objekId, jenisDetail: 'OPS-BBNKB',
    jenisKendaraan: r.jenisKendaraan ?? null,
    noPolisi: r.noPolisi ?? null,
    merekKendaraan: r.merekKendaraan ?? null,
    tahunKendaraan: r.tahunKendaraan ?? null,
    statusKendaraan: r.statusKendaraan ?? null,
    namaPenjual: r.namaPenjual ?? null,
    nikPenjual: r.nikPenjual ?? null,
    alamatPenjual: r.alamatPenjual ?? null,
    createdAt: r.createdAt, updatedAt: r.updatedAt,
  }
}

function opsMblbToDetail(r: DetailOpsMblbRecord): ObjekNonPbjtDetail {
  return {
    id: r.id, objekId: r.objekId, jenisDetail: 'OPS-MBLB',
    jenisMineral: r.jenisMineral ?? null,
    volumeProduksiM3Bulan: r.volumeProduksiM3Bulan ?? null,
    estimasiOmzetBulan: r.estimasiOmzetBulan ?? null,
    asalDaerah: r.asalDaerah ?? null,
    createdAt: r.createdAt, updatedAt: r.updatedAt,
  }
}

// ── createDetail ──────────────────────────────────────────────────────────────

export async function createDetail(
  data: Omit<ObjekNonPbjtDetail, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
): Promise<ObjekNonPbjtDetail> {
  const id = data.id ?? crypto.randomUUID()
  switch (data.jenisDetail) {
    case 'REKL': {
      const d = data as DetailRekl
      const [row] = await db.insert(objekDetailRekl).values({
        id, objekId: d.objekId,
        judulReklame: d.judulReklame, jenisKonstruksi: d.jenisKonstruksi,
        ukuranPanjang: d.ukuranPanjang, ukuranLebar: d.ukuranLebar,
        luasTotal: d.luasTotal, nilaiSewa: d.nilaiSewa,
        lamaPemasanganHari: d.lamaPemasanganHari,
        tanggalPasang: d.tanggalPasang, tanggalLepas: d.tanggalLepas,
      }).returning()
      return reklToDetail(row!)
    }
    case 'AIR-TH': {
      const d = data as DetailAirTh
      const [row] = await db.insert(objekDetailAirTh).values({
        id, objekId: d.objekId,
        adaAlatPengukur: d.adaAlatPengukur,
        tipeKriteriaAir: d.tipeKriteriaAir, kelompokUsaha: d.kelompokUsaha,
        kedalamanSumurMeter: d.kedalamanSumurMeter,
        estimasiVolumeM3Bulan: d.estimasiVolumeM3Bulan,
        estimasiOmzetUsaha: d.estimasiOmzetUsaha,
      }).returning()
      return airThToDetail(row!)
    }
    case 'SBW': {
      const d = data as DetailSbw
      const [row] = await db.insert(objekDetailSbw).values({
        id, objekId: d.objekId,
        tipeSarang: d.tipeSarang, luasGedungM2: d.luasGedungM2,
        jumlahLantai: d.jumlahLantai,
        estimasiProduksiKgBulan: d.estimasiProduksiKgBulan,
        hargaPerKg: d.hargaPerKg,
      }).returning()
      return sbwToDetail(row!)
    }
    case 'BPHTB': {
      const d = data as DetailBphtb
      const [row] = await db.insert(objekDetailBphtb).values({
        id, objekId: d.objekId,
        luasTanahM2: d.luasTanahM2, luasBangunanM2: d.luasBangunanM2,
        njopTanah: d.njopTanah, njopBangunan: d.njopBangunan, njopTotal: d.njopTotal,
        jenisTanah: d.jenisTanah, jenisPenggunaanBangunan: d.jenisPenggunaanBangunan,
        jenisTransaksi: d.jenisTransaksi,
        namaPihakKedua: d.namaPihakKedua, nikPihakKedua: d.nikPihakKedua,
        alamatPihakKedua: d.alamatPihakKedua,
      }).returning()
      return bphtbToDetail(row!)
    }
    case 'MBLB': {
      const d = data as DetailMblb
      const [row] = await db.insert(objekDetailMblb).values({
        id, objekId: d.objekId,
        jenisMineral: d.jenisMineral, lokasiTambang: d.lokasiTambang,
        luasAreaTambang: d.luasAreaTambang,
        volumeProduksiM3Bulan: d.volumeProduksiM3Bulan,
        izinUsahaNomor: d.izinUsahaNomor,
        estimasiOmzetBulan: d.estimasiOmzetBulan,
      }).returning()
      return mblbToDetail(row!)
    }
    case 'OPS-PKB': {
      const d = data as DetailOpsPkb
      const [row] = await db.insert(objekDetailOpsPkb).values({
        id, objekId: d.objekId,
        jenisKendaraan: d.jenisKendaraan, noPolisi: d.noPolisi,
        merekKendaraan: d.merekKendaraan, tahunKendaraan: d.tahunKendaraan,
        ccMesin: d.ccMesin, bobotKendaraanKg: d.bobotKendaraanKg,
      }).returning()
      return opsPkbToDetail(row!)
    }
    case 'OPS-BBNKB': {
      const d = data as DetailOpsBbnkb
      const [row] = await db.insert(objekDetailOpsBbnkb).values({
        id, objekId: d.objekId,
        jenisKendaraan: d.jenisKendaraan, noPolisi: d.noPolisi,
        merekKendaraan: d.merekKendaraan, tahunKendaraan: d.tahunKendaraan,
        statusKendaraan: d.statusKendaraan,
        namaPenjual: d.namaPenjual, nikPenjual: d.nikPenjual,
        alamatPenjual: d.alamatPenjual,
      }).returning()
      return opsBbnkbToDetail(row!)
    }
    case 'OPS-MBLB': {
      const d = data as DetailOpsMblb
      const [row] = await db.insert(objekDetailOpsMblb).values({
        id, objekId: d.objekId,
        jenisMineral: d.jenisMineral,
        volumeProduksiM3Bulan: d.volumeProduksiM3Bulan,
        estimasiOmzetBulan: d.estimasiOmzetBulan,
        asalDaerah: d.asalDaerah,
      }).returning()
      return opsMblbToDetail(row!)
    }
  }
}

// ── findDetailByObjekId ───────────────────────────────────────────────────────

export async function findDetailByObjekId(objekId: string): Promise<ObjekNonPbjtDetail | null> {
  const [rekl] = await db.select().from(objekDetailRekl).where(sql`${objekDetailRekl.objekId} = ${objekId}`).limit(1)
  if (rekl) return reklToDetail(rekl)
  const [airTh] = await db.select().from(objekDetailAirTh).where(sql`${objekDetailAirTh.objekId} = ${objekId}`).limit(1)
  if (airTh) return airThToDetail(airTh)
  const [sbw] = await db.select().from(objekDetailSbw).where(sql`${objekDetailSbw.objekId} = ${objekId}`).limit(1)
  if (sbw) return sbwToDetail(sbw)
  const [bphtb] = await db.select().from(objekDetailBphtb).where(sql`${objekDetailBphtb.objekId} = ${objekId}`).limit(1)
  if (bphtb) return bphtbToDetail(bphtb)
  const [mblb] = await db.select().from(objekDetailMblb).where(sql`${objekDetailMblb.objekId} = ${objekId}`).limit(1)
  if (mblb) return mblbToDetail(mblb)
  const [opsPkb] = await db.select().from(objekDetailOpsPkb).where(sql`${objekDetailOpsPkb.objekId} = ${objekId}`).limit(1)
  if (opsPkb) return opsPkbToDetail(opsPkb)
  const [opsBbnkb] = await db.select().from(objekDetailOpsBbnkb).where(sql`${objekDetailOpsBbnkb.objekId} = ${objekId}`).limit(1)
  if (opsBbnkb) return opsBbnkbToDetail(opsBbnkb)
  const [opsMblb] = await db.select().from(objekDetailOpsMblb).where(sql`${objekDetailOpsMblb.objekId} = ${objekId}`).limit(1)
  if (opsMblb) return opsMblbToDetail(opsMblb)
  return null
}

// ── updateDetail ──────────────────────────────────────────────────────────────

export async function updateDetail(
  objekId: string,
  jenisDetail: JenisDetail,
  data: Partial<Omit<ObjekNonPbjtDetail, 'id' | 'objekId' | 'jenisDetail' | 'createdAt' | 'updatedAt'>>,
): Promise<ObjekNonPbjtDetail | null> {
  switch (jenisDetail) {
    case 'REKL': {
      const { judulReklame, jenisKonstruksi, ukuranPanjang, ukuranLebar, luasTotal,
              nilaiSewa, lamaPemasanganHari, tanggalPasang, tanggalLepas } = data as Partial<DetailReklRecord>
      const [row] = await db.update(objekDetailRekl)
        .set({ judulReklame, jenisKonstruksi, ukuranPanjang, ukuranLebar, luasTotal,
               nilaiSewa, lamaPemasanganHari, tanggalPasang, tanggalLepas, updatedAt: new Date() })
        .where(sql`${objekDetailRekl.objekId} = ${objekId}`)
        .returning()
      return row ? reklToDetail(row) : null
    }
    case 'AIR-TH': {
      const { adaAlatPengukur, tipeKriteriaAir, kelompokUsaha,
              kedalamanSumurMeter, estimasiVolumeM3Bulan, estimasiOmzetUsaha } = data as Partial<DetailAirThRecord>
      const [row] = await db.update(objekDetailAirTh)
        .set({ adaAlatPengukur, tipeKriteriaAir, kelompokUsaha,
               kedalamanSumurMeter, estimasiVolumeM3Bulan, estimasiOmzetUsaha, updatedAt: new Date() })
        .where(sql`${objekDetailAirTh.objekId} = ${objekId}`)
        .returning()
      return row ? airThToDetail(row) : null
    }
    case 'SBW': {
      const { tipeSarang, luasGedungM2, jumlahLantai,
              estimasiProduksiKgBulan, hargaPerKg } = data as Partial<DetailSbwRecord>
      const [row] = await db.update(objekDetailSbw)
        .set({ tipeSarang, luasGedungM2, jumlahLantai,
               estimasiProduksiKgBulan, hargaPerKg, updatedAt: new Date() })
        .where(sql`${objekDetailSbw.objekId} = ${objekId}`)
        .returning()
      return row ? sbwToDetail(row) : null
    }
    case 'BPHTB': {
      const { luasTanahM2, luasBangunanM2, njopTanah, njopBangunan, njopTotal,
              jenisTanah, jenisPenggunaanBangunan, jenisTransaksi,
              namaPihakKedua, nikPihakKedua, alamatPihakKedua } = data as Partial<DetailBphtbRecord>
      const [row] = await db.update(objekDetailBphtb)
        .set({ luasTanahM2, luasBangunanM2, njopTanah, njopBangunan, njopTotal,
               jenisTanah, jenisPenggunaanBangunan, jenisTransaksi,
               namaPihakKedua, nikPihakKedua, alamatPihakKedua, updatedAt: new Date() })
        .where(sql`${objekDetailBphtb.objekId} = ${objekId}`)
        .returning()
      return row ? bphtbToDetail(row) : null
    }
    case 'MBLB': {
      const { jenisMineral, lokasiTambang, luasAreaTambang,
              volumeProduksiM3Bulan, izinUsahaNomor, estimasiOmzetBulan } = data as Partial<DetailMblbRecord>
      const [row] = await db.update(objekDetailMblb)
        .set({ jenisMineral, lokasiTambang, luasAreaTambang,
               volumeProduksiM3Bulan, izinUsahaNomor, estimasiOmzetBulan, updatedAt: new Date() })
        .where(sql`${objekDetailMblb.objekId} = ${objekId}`)
        .returning()
      return row ? mblbToDetail(row) : null
    }
    case 'OPS-PKB': {
      const { jenisKendaraan, noPolisi, merekKendaraan, tahunKendaraan,
              ccMesin, bobotKendaraanKg } = data as Partial<DetailOpsPkbRecord>
      const [row] = await db.update(objekDetailOpsPkb)
        .set({ jenisKendaraan, noPolisi, merekKendaraan, tahunKendaraan,
               ccMesin, bobotKendaraanKg, updatedAt: new Date() })
        .where(sql`${objekDetailOpsPkb.objekId} = ${objekId}`)
        .returning()
      return row ? opsPkbToDetail(row) : null
    }
    case 'OPS-BBNKB': {
      const { jenisKendaraan, noPolisi, merekKendaraan, tahunKendaraan,
              statusKendaraan, namaPenjual, nikPenjual, alamatPenjual } = data as Partial<DetailOpsBbnkbRecord>
      const [row] = await db.update(objekDetailOpsBbnkb)
        .set({ jenisKendaraan, noPolisi, merekKendaraan, tahunKendaraan,
               statusKendaraan, namaPenjual, nikPenjual, alamatPenjual, updatedAt: new Date() })
        .where(sql`${objekDetailOpsBbnkb.objekId} = ${objekId}`)
        .returning()
      return row ? opsBbnkbToDetail(row) : null
    }
    case 'OPS-MBLB': {
      const { jenisMineral, volumeProduksiM3Bulan, estimasiOmzetBulan, asalDaerah } = data as Partial<DetailOpsMblbRecord>
      const [row] = await db.update(objekDetailOpsMblb)
        .set({ jenisMineral, volumeProduksiM3Bulan, estimasiOmzetBulan, asalDaerah, updatedAt: new Date() })
        .where(sql`${objekDetailOpsMblb.objekId} = ${objekId}`)
        .returning()
      return row ? opsMblbToDetail(row) : null
    }
  }
}

// ── Singleton export ──────────────────────────────────────────────────────────

export const otherDetailRepo = { createDetail, findDetailByObjekId, updateDetail }
