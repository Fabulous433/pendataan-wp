import { describe, test, expect } from 'bun:test'
import { maskNik, maskNikInObject } from '../nik'

describe('maskNik', () => {
  test('masks 16-digit NIK correctly', () => {
    expect(maskNik('3578123456789012')).toBe('357812******9012')
    expect(maskNik('1234567890123456')).toBe('123456******3456')
    expect(maskNik('0000000000000000')).toBe('000000******0000')
  })

  test('returns masked value for short/invalid NIK', () => {
    const result = maskNik('1234')
    expect(result).toBe('****')
  })

  test('handles 6-char NIK', () => {
    const result = maskNik('123456')
    expect(result.length).toBeGreaterThan(0)
  })
})

describe('maskNikInObject', () => {
  test('masks nik key in flat object', () => {
    const input = { nik: '3578123456789012', nama: 'Budi' }
    const result = maskNikInObject(input)
    expect(result['nik']).toBe('357812******9012')
    expect(result['nama']).toBe('Budi')
  })

  test('masks nik key in nested object', () => {
    const input = { data: { nik: '1234567890123456', status: 'AKTIF' } }
    const result = maskNikInObject(input)
    expect((result['data'] as Record<string, unknown>)['nik']).toBe('123456******3456')
  })

  test('leaves non-nik fields unchanged', () => {
    const input = { npwpd: '3578.00001', nama: 'PT Test' }
    const result = maskNikInObject(input)
    expect(result).toEqual(input)
  })
})
