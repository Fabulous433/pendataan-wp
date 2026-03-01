import { eq, and } from 'drizzle-orm'
import { db } from '../client'
import { users } from '../schema/users'
import { userWilayahAssignment } from '../schema/user-wilayah'

export type UserRecord = typeof users.$inferSelect
export type NewUserRecord = typeof users.$inferInsert

/**
 * Find a user by email address. Returns null if not found.
 */
export async function findUserByEmail(email: string): Promise<UserRecord | null> {
  const result = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1)

  return result[0] ?? null
}

/**
 * Find a user by ID. Returns null if not found.
 */
export async function findUserById(id: string): Promise<UserRecord | null> {
  const result = await db
    .select()
    .from(users)
    .where(eq(users.id, id))
    .limit(1)

  return result[0] ?? null
}

/**
 * Get the list of active kode_wilayah values assigned to a user.
 * Returns empty array for roles that don't use wilayah assignments.
 */
export async function getUserWilayahIds(userId: string): Promise<string[]> {
  const rows = await db
    .select({ kodeWilayah: userWilayahAssignment.kodeWilayah })
    .from(userWilayahAssignment)
    .where(
      and(
        eq(userWilayahAssignment.userId, userId),
        eq(userWilayahAssignment.active, true),
      ),
    )

  return rows.map((r) => r.kodeWilayah)
}

/**
 * Create a new user. Throws a PostgresError with code 23505 if email is duplicate.
 */
export async function createUser(data: NewUserRecord): Promise<UserRecord> {
  const [created] = await db
    .insert(users)
    .values(data)
    .returning()

  return created!
}

/**
 * Update a user's status. Returns the updated record, or null if not found.
 */
export async function updateUserStatus(
  id: string,
  status: 'AKTIF' | 'NONAKTIF',
): Promise<UserRecord | null> {
  const [updated] = await db
    .update(users)
    .set({ status, updatedAt: new Date() })
    .where(eq(users.id, id))
    .returning()

  return updated ?? null
}

/**
 * List all users ordered by creation date descending.
 * Excludes passwordHash for safety.
 */
export async function listUsers(): Promise<Omit<UserRecord, 'passwordHash'>[]> {
  const rows = await db
    .select({
      id: users.id,
      nama: users.nama,
      email: users.email,
      role: users.role,
      status: users.status,
      createdAt: users.createdAt,
      updatedAt: users.updatedAt,
      createdBy: users.createdBy,
    })
    .from(users)
    .orderBy(users.createdAt)

  return rows
}
