/**
 * Mask a NIK (16-digit Indonesian ID number) for safe storage in audit logs.
 * Rule: show first 6 digits + 6 asterisks + last 4 digits
 * Example: '3578123456789012' → '357812******9012'
 *
 * NFR-06: NIK must never appear in full in audit_log
 */
export function maskNik(nik: string): string {
  if (!nik || nik.length !== 16) {
    // Non-standard: mask all but first 2 and last 2
    const len = nik?.length ?? 0
    if (len <= 4) return '****'
    return nik.slice(0, 2) + '*'.repeat(len - 4) + nik.slice(-2)
  }
  return nik.slice(0, 6) + '******' + nik.slice(12)
}

/**
 * Recursively mask any 'nik' key found in a plain object before it goes
 * into audit_log.old_value / audit_log.new_value.
 */
export function maskNikInObject(obj: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(obj)) {
    if (key === 'nik' && typeof value === 'string') {
      result[key] = maskNik(value)
    } else if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
      result[key] = maskNikInObject(value as Record<string, unknown>)
    } else {
      result[key] = value
    }
  }
  return result
}
