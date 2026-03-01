# Story 3.2: Upload Foto Objek Pajak

Status: done

## Story

As a **Petugas Lapangan**,
I want to attach one or more photos to a tax object,
So that there is visual evidence of the object's physical condition and existence.

## Acceptance Criteria

1. `POST /api/v1/objek-pajak/:id/foto` with multipart form (≤5 JPEG/PNG files) → files saved to `uploads/objek/:id/`, `foto_urls` array updated, HTTP 200
2. File > 5MB → HTTP 400 VALIDATION_ERROR ("Ukuran file melebihi batas 5MB")
3. Non-image file type → HTTP 400 VALIDATION_ERROR ("Hanya file JPEG dan PNG yang diizinkan")
4. `GET /api/v1/objek-pajak/:id` includes `foto_urls` as array of URL strings
5. Max 5 photos per objek — exceeding limit → HTTP 400 VALIDATION_ERROR

## Tasks / Subtasks

- [ ] Task 1: File Storage Utility
  - [ ] 1.1 Create `apps/api/src/core/utils/file-storage.ts` — `saveUploadedFile(id, filename, buffer)` → returns URL path

- [ ] Task 2: Extend Objek Service
  - [ ] 2.1 Add `addFotoToObjek(id, files[])` to `objek.service.ts`
  - [ ] 2.2 Add tests

- [ ] Task 3: Route
  - [ ] 3.1 Add `POST /api/v1/objek-pajak/:id/foto` to `objek-pajak.route.ts`
  - [ ] 3.2 Register `@fastify/multipart` plugin
  - [ ] 3.3 Add route tests

## Dev Notes

### Storage
- Phase 1: local filesystem `uploads/objek/:id/:filename`
- Static file serving via `@fastify/static` from `uploads/` dir
- URL format: `/uploads/objek/:id/:filename`

### Validation
- Max size 5MB = 5 * 1024 * 1024 bytes
- MIME types: `image/jpeg`, `image/png`
- Extension check: `.jpg`, `.jpeg`, `.png`
- Max 5 photos total (check existing `foto_urls.length + new files length`)

### References
- [Source: epics.md#Story 3.2]
- Depends on Story 3.1 (objek exists)

## Dev Agent Record

### Agent Model Used
Claude Sonnet 4.6 (GitHub Copilot)

### Completion Notes List
- `saveObjekFoto()` utility validates MIME type, extension, size (5MB max), saves to `uploads/objek/:id/`
- `addFotoToObjek()` service method validates 5-photo limit, updates `foto_urls` JSONB array
- `POST /api/v1/objek-pajak/:id/foto` route uses `@fastify/multipart` async iteration
- `@fastify/static` serves `uploads/` at `/uploads/` prefix
- Service logic covered by 2 unit tests (add + limit enforcement)

### File List
- `apps/api/src/core/utils/file-storage.ts` (new)
- `apps/api/src/http/routes/objek-pajak.route.ts` (modified — added POST /:id/foto)
- `apps/api/src/index.ts` (modified — registered @fastify/multipart + @fastify/static)
