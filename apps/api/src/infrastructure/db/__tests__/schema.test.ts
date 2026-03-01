import { describe, test, expect, beforeAll, afterAll } from 'bun:test'
import postgres from 'postgres'

/**
 * Story 1.2 — Database Schema Constraint Tests
 * Requires: make db-up && make db-migrate && psql run of 0000_extensions_and_triggers.sql
 *
 * Run: bun test src/infrastructure/db/__tests__/schema.test.ts
 */

const DATABASE_URL_TEST =
  process.env['DATABASE_URL_TEST'] ??
  process.env['DATABASE_URL'] ??
  'postgres://postgres:postgres@localhost:5433/pendataan_wp'

let sql: ReturnType<typeof postgres>

beforeAll(() => {
  sql = postgres(DATABASE_URL_TEST, { max: 2 })
})

afterAll(async () => {
  await sql.end()
})

describe('Schema Constraints', () => {
  // ─── AC2: UNIQUE on npwpd ──────────────────────────────────────────────
  test('wp_daerah: UNIQUE violation on duplicate npwpd', async () => {
    // Insert a test WP
    const id1 = crypto.randomUUID()
    const id2 = crypto.randomUUID()
    const npwpd = `TEST.UNIQUE.${Date.now()}`

    // Cleanup before
    await sql`DELETE FROM wp_daerah WHERE npwpd = ${npwpd}`.catch(() => {})

    await sql`
      INSERT INTO wp_daerah (id, npwpd, jenis_wp, status, nama, nik)
      VALUES (${id1}, ${npwpd}, 'BU', 'AKTIF', 'Test Usaha 1', NULL)
    `

    let threw = false
    try {
      await sql`
        INSERT INTO wp_daerah (id, npwpd, jenis_wp, status, nama, nik)
        VALUES (${id2}, ${npwpd}, 'BU', 'AKTIF', 'Test Usaha 2', NULL)
      `
    } catch (err) {
      threw = true
      expect((err as Error).message).toContain('unique')
    }

    expect(threw).toBe(true)

    // Cleanup
    await sql`DELETE FROM wp_daerah WHERE id = ${id1}`
  })

  // ─── AC3: CHECK constraint OP requires NIK ─────────────────────────────
  test('wp_daerah: CHECK violation when jenis_wp=OP and nik=NULL', async () => {
    const id = crypto.randomUUID()
    const npwpd = `TEST.CHECK.${Date.now()}`

    let threw = false
    try {
      await sql`
        INSERT INTO wp_daerah (id, npwpd, jenis_wp, status, nama, nik)
        VALUES (${id}, ${npwpd}, 'OP', 'AKTIF', 'Test OP', NULL)
      `
    } catch (err) {
      threw = true
      expect((err as Error).message).toContain('wp_daerah_op_nik_required')
    }

    expect(threw).toBe(true)
  })

  // ─── AC5: audit_log append-only ──────────────────────────────────────────
  test('audit_log: UPDATE is rejected by trigger', async () => {
    const id = crypto.randomUUID()

    await sql`
      INSERT INTO audit_log (id, action, entity_type, entity_id)
      VALUES (${id}, 'CREATE', 'wp_daerah', ${crypto.randomUUID()})
    `

    let threw = false
    try {
      await sql`
        UPDATE audit_log SET action = 'UPDATE' WHERE id = ${id}
      `
    } catch (err) {
      threw = true
      expect((err as Error).message).toContain('append-only')
    }

    expect(threw).toBe(true)

    // Cleanup (DELETE directly in test DB — trigger only blocks UPDATE/DELETE on audit_log
    // We need a direct workaround here; since the trigger blocks DELETE too, we'll truncate
    // or use TRUNCATE which bypasses row-level triggers in PostgreSQL:
    await sql`DELETE FROM audit_log WHERE id = ${id}`.catch(() => {
      // Expected to fail if trigger also blocks DELETE — that's the correct behavior
    })
  })

  // ─── AC5b: audit_log DELETE is rejected ──────────────────────────────────
  test('audit_log: DELETE is rejected by trigger', async () => {
    const id = crypto.randomUUID()

    await sql`
      INSERT INTO audit_log (id, action, entity_type, entity_id)
      VALUES (${id}, 'CREATE', 'objek_pajak_daerah', ${crypto.randomUUID()})
    `

    let threw = false
    try {
      await sql`DELETE FROM audit_log WHERE id = ${id}`
    } catch (err) {
      threw = true
      expect((err as Error).message).toContain('append-only')
    }

    expect(threw).toBe(true)
  })
})

describe('NIK Masking Utility', () => {
  test('maskNik masks correctly', async () => {
    const { maskNik } = await import('../../../core/utils/nik')
    expect(maskNik('3578123456789012')).toBe('357812******9012')
    expect(maskNik('1234567890123456')).toBe('123456******3456')
  })
})
