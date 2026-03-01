import {
  pgTable,
  text,
  integer,
  timestamp,
  index,
  pgEnum,
  varchar,
  boolean,
} from "drizzle-orm/pg-core";
import { geographyGeneric } from "../types";

export const jenisWilayahEnum = pgEnum("jenis_wilayah", [
  "PROVINSI",
  "KAB_KOTA",
  "KECAMATAN",
  "KELURAHAN",
  "DESA",
]);

/**
 * ref_wilayah - Master data wilayah berformat PATDA (kode numerik concatenated).
 * Format kode:
 *   PROVINSI    → 2 digit  : "16"
 *   KAB_KOTA    → 4 digit  : "1609"
 *   KECAMATAN   → 7 digit  : "1609040"
 *   KELURAHAN   → 10 digit : "1609040059"
 *
 * Kode BPS untuk NPWPD (2 digit) diturunkan langsung dari kode_wilayah:
 *   Kecamatan : RIGHT(kode_wilayah, 2) → "40"
 *   Kelurahan : RIGHT(kode_wilayah, 2) → "59"
 */
export const refWilayah = pgTable(
  "ref_wilayah",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    // Kode PATDA (numerik concatenated, tanpa titik/strip)
    kodeWilayah: varchar("kode_wilayah", { length: 10 }).notNull().unique(),
    // Kode induk (FK lunak ke kode_wilayah level di atasnya, tanpa FK constraint)
    kodeInduk: varchar("kode_induk", { length: 10 }),
    nama: text("nama").notNull(),
    level: integer("level").notNull(), // 1=Provinsi 2=Kab/Kota 3=Kecamatan 4=Kelurahan/Desa
    jenisWilayah: jenisWilayahEnum("jenis_wilayah"),
    batas: geographyGeneric("batas"),
    centroid: geographyGeneric("centroid"),
    isActive: boolean("is_active").default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => ({
    idxKodeInduk: index("idx_ref_wilayah_kode_induk").on(table.kodeInduk),
    idxLevel: index("idx_ref_wilayah_level").on(table.level),
  }),
);
