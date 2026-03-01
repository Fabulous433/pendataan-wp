import { sql } from 'drizzle-orm'
import { db } from '../client'
import {
  objekPbjtMk,
  objekPbjtHt,
  objekPbjtHb,
  objekPbjtPk,
  objekPbjtLs,
} from '../schema/pbjt-detail'
import type {
  ObjekPbjtDetail,
  SegmenPbjt,
  PbjtDetailMk,
  PbjtDetailHt,
  PbjtDetailHb,
  PbjtDetailPk,
  PbjtDetailLs,
} from '@domain/objek/objek.service'

// ── Record types ──────────────────────────────────────────────────────────────

export type PbjtMkRecord = typeof objekPbjtMk.$inferSelect
export type PbjtHtRecord = typeof objekPbjtHt.$inferSelect
export type PbjtHbRecord = typeof objekPbjtHb.$inferSelect
export type PbjtPkRecord = typeof objekPbjtPk.$inferSelect
export type PbjtLsRecord = typeof objekPbjtLs.$inferSelect

// ── Mappers ───────────────────────────────────────────────────────────────────

function mkToDetail(r: PbjtMkRecord): ObjekPbjtDetail {
  return {
    id: r.id, objekId: r.objekId, segmenPbjt: 'MK',
    jenisUsaha: r.jenisUsaha ?? null,
    kapasitasKursi: r.kapasitasKursi ?? null,
    jamBuka: r.jamBuka ?? null,
    jamTutup: r.jamTutup ?? null,
    estimasiOmzetHarian: r.estimasiOmzetHarian ?? null,
    menyediakanAlkohol: r.menyediakanAlkohol,
    createdAt: r.createdAt, updatedAt: r.updatedAt,
  }
}

function htToDetail(r: PbjtHtRecord): ObjekPbjtDetail {
  return {
    id: r.id, objekId: r.objekId, segmenPbjt: 'HT',
    jenisPenginapan: r.jenisPenginapan ?? null,
    jumlahKamar: r.jumlahKamar ?? null,
    bintang: r.bintang ?? null,
    jamCheckIn: r.jamCheckIn ?? null,
    jamCheckOut: r.jamCheckOut ?? null,
    estimasiOmzetHarian: r.estimasiOmzetHarian ?? null,
    createdAt: r.createdAt, updatedAt: r.updatedAt,
  }
}

function hbToDetail(r: PbjtHbRecord): ObjekPbjtDetail {
  return {
    id: r.id, objekId: r.objekId, segmenPbjt: 'HB',
    jenisHiburan: r.jenisHiburan ?? null,
    kapasitas: r.kapasitas ?? null,
    jamBuka: r.jamBuka ?? null,
    jamTutup: r.jamTutup ?? null,
    estimasiOmzetHarian: r.estimasiOmzetHarian ?? null,
    tarifTerendah: r.tarifTerendah ?? null,
    createdAt: r.createdAt, updatedAt: r.updatedAt,
  }
}

function pkToDetail(r: PbjtPkRecord): ObjekPbjtDetail {
  return {
    id: r.id, objekId: r.objekId, segmenPbjt: 'PK',
    jenisParkir: r.jenisParkir ?? null,
    kapasitasMobil: r.kapasitasMobil ?? null,
    kapasitasMotor: r.kapasitasMotor ?? null,
    estimasiOmzetHarian: r.estimasiOmzetHarian ?? null,
    tarifMobil: r.tarifMobil ?? null,
    tarifMotor: r.tarifMotor ?? null,
    createdAt: r.createdAt, updatedAt: r.updatedAt,
  }
}

function lsToDetail(r: PbjtLsRecord): ObjekPbjtDetail {
  return {
    id: r.id, objekId: r.objekId, segmenPbjt: 'LS',
    sumberListrik: r.sumberListrik ?? null,
    dayaTersambungKva: r.dayaTersambungKva ?? null,
    estimasiPenggunaanKwhBulan: r.estimasiPenggunaanKwhBulan ?? null,
    createdAt: r.createdAt, updatedAt: r.updatedAt,
  }
}

// ── createPbjt ────────────────────────────────────────────────────────────────

export async function createPbjt(
  data: Omit<ObjekPbjtDetail, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
): Promise<ObjekPbjtDetail> {
  const id = data.id ?? crypto.randomUUID()
  switch (data.segmenPbjt) {
    case 'MK': {
      const d = data as PbjtDetailMk
      const [row] = await db.insert(objekPbjtMk).values({
        id, objekId: d.objekId,
        jenisUsaha: d.jenisUsaha, kapasitasKursi: d.kapasitasKursi,
        jamBuka: d.jamBuka, jamTutup: d.jamTutup,
        estimasiOmzetHarian: d.estimasiOmzetHarian,
        menyediakanAlkohol: d.menyediakanAlkohol ?? false,
      }).returning()
      return mkToDetail(row!)
    }
    case 'HT': {
      const d = data as PbjtDetailHt
      const [row] = await db.insert(objekPbjtHt).values({
        id, objekId: d.objekId,
        jenisPenginapan: d.jenisPenginapan, jumlahKamar: d.jumlahKamar,
        bintang: d.bintang, jamCheckIn: d.jamCheckIn, jamCheckOut: d.jamCheckOut,
        estimasiOmzetHarian: d.estimasiOmzetHarian,
      }).returning()
      return htToDetail(row!)
    }
    case 'HB': {
      const d = data as PbjtDetailHb
      const [row] = await db.insert(objekPbjtHb).values({
        id, objekId: d.objekId,
        jenisHiburan: d.jenisHiburan, kapasitas: d.kapasitas,
        jamBuka: d.jamBuka, jamTutup: d.jamTutup,
        estimasiOmzetHarian: d.estimasiOmzetHarian, tarifTerendah: d.tarifTerendah,
      }).returning()
      return hbToDetail(row!)
    }
    case 'PK': {
      const d = data as PbjtDetailPk
      const [row] = await db.insert(objekPbjtPk).values({
        id, objekId: d.objekId,
        jenisParkir: d.jenisParkir,
        kapasitasMobil: d.kapasitasMobil, kapasitasMotor: d.kapasitasMotor,
        estimasiOmzetHarian: d.estimasiOmzetHarian,
        tarifMobil: d.tarifMobil, tarifMotor: d.tarifMotor,
      }).returning()
      return pkToDetail(row!)
    }
    case 'LS': {
      const d = data as PbjtDetailLs
      const [row] = await db.insert(objekPbjtLs).values({
        id, objekId: d.objekId,
        sumberListrik: d.sumberListrik,
        dayaTersambungKva: d.dayaTersambungKva,
        estimasiPenggunaanKwhBulan: d.estimasiPenggunaanKwhBulan,
      }).returning()
      return lsToDetail(row!)
    }
  }
}

// ── findPbjtByObjekId ─────────────────────────────────────────────────────────

export async function findPbjtByObjekId(objekId: string): Promise<ObjekPbjtDetail | null> {
  const [mk] = await db.select().from(objekPbjtMk).where(sql`${objekPbjtMk.objekId} = ${objekId}`).limit(1)
  if (mk) return mkToDetail(mk)
  const [ht] = await db.select().from(objekPbjtHt).where(sql`${objekPbjtHt.objekId} = ${objekId}`).limit(1)
  if (ht) return htToDetail(ht)
  const [hb] = await db.select().from(objekPbjtHb).where(sql`${objekPbjtHb.objekId} = ${objekId}`).limit(1)
  if (hb) return hbToDetail(hb)
  const [pk] = await db.select().from(objekPbjtPk).where(sql`${objekPbjtPk.objekId} = ${objekId}`).limit(1)
  if (pk) return pkToDetail(pk)
  const [ls] = await db.select().from(objekPbjtLs).where(sql`${objekPbjtLs.objekId} = ${objekId}`).limit(1)
  if (ls) return lsToDetail(ls)
  return null
}

// ── updatePbjt ────────────────────────────────────────────────────────────────

export async function updatePbjt(
  objekId: string,
  segmenPbjt: SegmenPbjt,
  data: Partial<Omit<ObjekPbjtDetail, 'id' | 'objekId' | 'segmenPbjt' | 'createdAt' | 'updatedAt'>>,
): Promise<ObjekPbjtDetail | null> {
  switch (segmenPbjt) {
    case 'MK': {
      const { jenisUsaha, kapasitasKursi, jamBuka, jamTutup, estimasiOmzetHarian, menyediakanAlkohol } = data as Partial<PbjtMkRecord>
      const [row] = await db.update(objekPbjtMk)
        .set({ jenisUsaha, kapasitasKursi, jamBuka, jamTutup, estimasiOmzetHarian, menyediakanAlkohol, updatedAt: new Date() })
        .where(sql`${objekPbjtMk.objekId} = ${objekId}`)
        .returning()
      return row ? mkToDetail(row) : null
    }
    case 'HT': {
      const { jenisPenginapan, jumlahKamar, bintang, jamCheckIn, jamCheckOut, estimasiOmzetHarian } = data as Partial<PbjtHtRecord>
      const [row] = await db.update(objekPbjtHt)
        .set({ jenisPenginapan, jumlahKamar, bintang, jamCheckIn, jamCheckOut, estimasiOmzetHarian, updatedAt: new Date() })
        .where(sql`${objekPbjtHt.objekId} = ${objekId}`)
        .returning()
      return row ? htToDetail(row) : null
    }
    case 'HB': {
      const { jenisHiburan, kapasitas, jamBuka, jamTutup, estimasiOmzetHarian, tarifTerendah } = data as Partial<PbjtHbRecord>
      const [row] = await db.update(objekPbjtHb)
        .set({ jenisHiburan, kapasitas, jamBuka, jamTutup, estimasiOmzetHarian, tarifTerendah, updatedAt: new Date() })
        .where(sql`${objekPbjtHb.objekId} = ${objekId}`)
        .returning()
      return row ? hbToDetail(row) : null
    }
    case 'PK': {
      const { jenisParkir, kapasitasMobil, kapasitasMotor, estimasiOmzetHarian, tarifMobil, tarifMotor } = data as Partial<PbjtPkRecord>
      const [row] = await db.update(objekPbjtPk)
        .set({ jenisParkir, kapasitasMobil, kapasitasMotor, estimasiOmzetHarian, tarifMobil, tarifMotor, updatedAt: new Date() })
        .where(sql`${objekPbjtPk.objekId} = ${objekId}`)
        .returning()
      return row ? pkToDetail(row) : null
    }
    case 'LS': {
      const { sumberListrik, dayaTersambungKva, estimasiPenggunaanKwhBulan } = data as Partial<PbjtLsRecord>
      const [row] = await db.update(objekPbjtLs)
        .set({ sumberListrik, dayaTersambungKva, estimasiPenggunaanKwhBulan, updatedAt: new Date() })
        .where(sql`${objekPbjtLs.objekId} = ${objekId}`)
        .returning()
      return row ? lsToDetail(row) : null
    }
  }
}

// ── Singleton exports ─────────────────────────────────────────────────────────

export const pbjtRepo = { createPbjt, findPbjtByObjekId, updatePbjt }
