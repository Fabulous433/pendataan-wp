import { db } from '../client'
import { auditLog } from '../schema/audit-log'
import { maskNikInObject } from '@core/utils/nik'

export type AuditAction = 'CREATE' | 'UPDATE' | 'DELETE'

export interface WriteAuditLogInput {
  action: AuditAction
  entityType: string
  entityId: string
  oldValue?: Record<string, unknown> | null
  newValue?: Record<string, unknown> | null
  performedBy?: string | null
  deviceId?: string | null
}

/**
 * Write an immutable audit log entry.
 * NIK values in oldValue/newValue are automatically masked before storage.
 */
export async function writeAuditLog(input: WriteAuditLogInput): Promise<void> {
  await db.insert(auditLog).values({
    id: crypto.randomUUID(),
    action: input.action,
    entityType: input.entityType,
    entityId: input.entityId,
    oldValue: input.oldValue ? maskNikInObject(input.oldValue) : null,
    newValue: input.newValue ? maskNikInObject(input.newValue) : null,
    performedBy: input.performedBy ?? null,
    deviceId: input.deviceId ?? null,
  })
}
