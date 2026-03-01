# Story 2.3: Update Profil Wajib Pajak

Status: complete

## Story

As an **Admin Bapenda or Supervisor**,
I want to update contact and identity information for an existing WP,
So that records remain accurate when WP data changes (address, phone, email, usaha name).

## Acceptance Criteria

1. `ADMIN_BAPENDA`: `PATCH /api/v1/wp-daerah/:id` with `{ telepon, email }` → HTTP 200, `updated_at` refreshed
2. PATCH request attempting to change `npwpd` or `jenis_wp` → those fields silently ignored (immutable)
3. Successful update → `audit_log` entry: `action='UPDATE'`, `old_value` (before state), `new_value` (after state)
4. `PETUGAS_LAPANGAN`: `PATCH /api/v1/wp-daerah/:id` → HTTP 403 FORBIDDEN

## Tasks / Subtasks

- [ ] Task 1: Extend WP Repository
  - [ ] 1.1 Add `updateWp(id, data)` to `wp.repository.drizzle.ts`

- [ ] Task 2: Extend WP Service
  - [ ] 2.1 Add `updateWpProfile()` to `wp.service.ts` — immutable field guard, audit log write
  - [ ] 2.2 Add tests

- [ ] Task 3: Extend WP Route
  - [ ] 3.1 Add `PATCH /api/v1/wp-daerah/:id` to `wp-daerah.route.ts`
  - [ ] 3.2 Add route tests

## Dev Notes

### Immutable Fields (always stripped before update)
`id`, `npwpd`, `jenis_wp`, `nik`, `nib`, `npwp_nasional`, `created_at`, `created_by`

### Mutable Fields
`nama`, `nama_usaha`, `alamat`, `kelurahan_id`, `telepon`, `email`, `kode_pos`

### Audit Log for UPDATE
```ts
{
  action: 'UPDATE',
  entityType: 'wp_daerah',
  entityId: id,
  oldValue: { ...before },
  newValue: { ...after },
  performedBy: request.user.id,
}
```
Only changed fields in `oldValue`/`newValue` — not full snapshot.

### References
- [Source: epics.md#Story 2.3]
- Depends on Story 2.1

## Dev Agent Record

### Agent Model Used
Claude Sonnet 4.6 (GitHub Copilot)

### Completion Notes List

### File List
