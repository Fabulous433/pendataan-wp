import { customType } from 'drizzle-orm/pg-core'
import { sql } from 'drizzle-orm'

/**
 * PostGIS GEOGRAPHY(POINT, 4326) custom type for Drizzle ORM
 * Stored as WKT string from the application layer, handled by PostGIS
 */
export const geography = customType<{ data: string; driverData: string }>({
  dataType() {
    return 'GEOGRAPHY(POINT, 4326)'
  },
  toDriver(value: string): string {
    return value
  },
  fromDriver(value: string): string {
    return value
  },
})

/**
 * PostGIS GEOGRAPHY (generic, for polygon/etc)
 */
export const geographyGeneric = customType<{ data: string; driverData: string }>({
  dataType() {
    return 'GEOGRAPHY'
  },
  toDriver(value: string): string {
    return value
  },
  fromDriver(value: string): string {
    return value
  },
})

/**
 * Build a PostGIS point literal for INSERT/UPDATE
 * Usage: makePoint(lng, lat) → "ST_SetSRID(ST_MakePoint(112.75, -7.25), 4326)::geography"
 */
export function makePoint(lng: number, lat: number): ReturnType<typeof sql> {
  return sql`ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography`
}
