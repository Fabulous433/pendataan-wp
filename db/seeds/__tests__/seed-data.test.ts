import { describe, expect, test } from 'bun:test'
import { JENIS_PAJAK_DATA } from '../jenis-pajak.seed'
import wilayahData from '../../data/wilayah-bps.json'

describe('seed data — unit validation (no DB required)', () => {
  describe('JENIS_PAJAK_DATA', () => {
    test('has exactly 13 rows', () => {
      expect(JENIS_PAJAK_DATA.length).toBe(13)
    })

    test('all kode values are unique', () => {
      const kodes = JENIS_PAJAK_DATA.map((r) => r.kode)
      const unique = new Set(kodes)
      expect(unique.size).toBe(kodes.length)
    })

    test('all warna_hex are valid 7-char hex colour', () => {
      const hexRe = /^#[0-9A-Fa-f]{6}$/
      for (const row of JENIS_PAJAK_DATA) {
        expect(hexRe.test(row.warnaHex)).toBe(true)
      }
    })

    test('isPbjt is a boolean for every row', () => {
      for (const row of JENIS_PAJAK_DATA) {
        expect(typeof row.isPbjt).toBe('boolean')
      }
    })

    test('exactly 5 rows are PBJT', () => {
      const pbjt = JENIS_PAJAK_DATA.filter((r) => r.isPbjt)
      expect(pbjt.length).toBe(5)
    })

    test('kode prefix matches isPbjt flag', () => {
      for (const row of JENIS_PAJAK_DATA) {
        if (row.kode.startsWith('PBJT-')) {
          expect(row.isPbjt).toBe(true)
        } else {
          expect(row.isPbjt).toBe(false)
        }
      }
    })
  })

  describe('wilayah-bps.json', () => {
    const entries = wilayahData.wilayah

    test('has at least 1 row at each level 1–4', () => {
      for (const level of [1, 2, 3, 4] as const) {
        const found = entries.filter((e) => e.level === level)
        expect(found.length).toBeGreaterThan(0)
      }
    })

    test('all kode values are unique', () => {
      const kodes = entries.map((e) => e.kode)
      const unique = new Set(kodes)
      expect(unique.size).toBe(kodes.length)
    })

    test('level-2+ entries have a non-null kode_induk', () => {
      const higher = entries.filter((e) => e.level > 1)
      for (const e of higher) {
        expect(e.kode_induk).not.toBeNull()
      }
    })

    test('level-1 entry has null kode_induk', () => {
      const provinsi = entries.filter((e) => e.level === 1)
      for (const e of provinsi) {
        expect(e.kode_induk).toBeNull()
      }
    })

    test('kecamatan/kelurahan entries have centroid coordinates', () => {
      const withCoords = entries.filter(
        (e) => e.level >= 3,
      ) as Array<{ centroid_lat?: number; centroid_lng?: number; level: number }>
      for (const e of withCoords) {
        expect(typeof e.centroid_lat).toBe('number')
        expect(typeof e.centroid_lng).toBe('number')
      }
    })

    test('Kabupaten OKU Selatan kode is 16.09', () => {
      const okus = entries.find((e) => e.nama === 'Kabupaten Ogan Komering Ulu Selatan')
      expect(okus).toBeDefined()
      expect(okus?.kode).toBe('16.09')
    })
  })
})
