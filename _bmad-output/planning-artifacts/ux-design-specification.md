---
stepsCompleted: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]
inputDocuments:
  - prd.md
  - architecture.md
  - epics.md
  - product-brief.md
  - domain-research-spec.md
  - technical-research-implementation.md
workflowType: create-ux-design
project_name: pendataan-wp
user_name: Yusuf - Tiga Sama
date: 2026-02-28
status: complete
platformPriority: "1.Mobile/Tablet(field) 2.Web/Desktop(admin)"
designSystem: "shadcn/ui + Tailwind CSS v4"
---

# UX Design Specification — pendataan-wp

**Author:** Yusuf - Tiga Sama  
**Date:** 2026-02-28  
**Status:** Complete  
**PRD Reference:** `_bmad-output/planning-artifacts/prd.md`  
**Architecture Reference:** `_bmad-output/planning-artifacts/architecture.md`  
**Epics Reference:** `_bmad-output/planning-artifacts/epics.md`

---

## Table of Contents

1. [Project Understanding & Discovery](#1-project-understanding--discovery)
2. [Core Experience & Primary Flows](#2-core-experience--primary-flows)
3. [Emotional Response & Tone](#3-emotional-response--tone)
4. [Inspiration & Reference Patterns](#4-inspiration--reference-patterns)
5. [Design System Choice](#5-design-system-choice)
6. [UX Principles & Design Philosophy](#6-ux-principles--design-philosophy)
7. [Visual Foundation](#7-visual-foundation)
8. [Screen Architecture & Design Directions](#8-screen-architecture--design-directions)
9. [User Journey Flows](#9-user-journey-flows)
10. [Component Strategy](#10-component-strategy)
11. [UX Consistency Patterns](#11-ux-consistency-patterns)
12. [Responsive Design & Accessibility](#12-responsive-design--accessibility)
13. [Implementation Priority Guide](#13-implementation-priority-guide)

---

## 1. Project Understanding & Discovery

### 1.1 Product Summary

**pendataan-wp** adalah aplikasi mobile/tablet-first untuk pendataan Wajib Pajak Daerah dan Objek Pajak non-PBB oleh Bapenda/BPKAD kabupaten/kota. Sistem menggantikan spreadsheet manual dengan alat terstruktur, GPS-enabled, offline-capable, dan terintegrasi GIS — sesuai mandat UU 1/2022 (HKPD) dan PP 35/2023.

### 1.2 User Roles & Primary Contexts

| Role | Platform | Primary Context | Key Needs |
|---|---|---|---|
| **Petugas Lapangan** | Mobile/Tablet | Outdoor, 4G/offline, glare, 1 tangan | Kecepatan, GPS otomatis, input minimal |
| **Admin Bapenda** | Web Desktop | Kantor, koneksi stabil | Data management, quality control, reporting |
| **Supervisor/Kabid** | Web Desktop | Kantor/rapat | Overview, coverage map, trend data |
| **Operator Integrasi** | Web Desktop | Kantor | DJP data staging, matching workflow |
| **Superadmin** | Web Desktop | Kantor | System configuration, user management |

### 1.3 Key UX Problems to Solve

| Problem | Solution Area |
|---|---|
| Formulir berbeda per jenis pajak (12 tipe) | Dynamic form engine per jenis pajak |
| GPS koordinat sering salah/tidak diisi | Auto-capture dengan visual confirm & manual override |
| Petugas kerja di area blank-spot | Full offline mode — IndexedDB + sync queue |
| Konflik data saat sync (device vs server) | Conflict diff UI + LWW resolution |
| Petugas tidak tahu status data yang belum sync | Persistent offline queue indicator |
| Admin tidak tahu wilayah mana yang belum didata | Coverage heat map per kecamatan/kelurahan |

### 1.4 UX Success Metrics (linked to PRD)

| Metric | Target |
|---|---|
| Waktu pendataan 1 objek baru | < 10 menit (US-1) |
| Formulir bisa diisi 100% offline | NFR-07 |
| GPS capture rate | > 95% objek punya koordinat valid (US-3) |
| Ukuran font minimum | ≥ 16px (NFR-08) |
| Touch target minimum | 44×44px (WCAG 2.5.5) |
| Sync success rate | > 99.5% (TS-2) |

---

## 2. Core Experience & Primary Flows

### 2.1 Primary Flow: Petugas Lapangan

```
Login → Lihat Peta Wilayah Kerja → Temukan Lokasi → 
  Skenario A (Objek Baru): Tap "+ Objek" → GPS Captured → Pilih Jenis Pajak → 
    Isi Formulir (dinamis per jenis) → Foto → Simpan → Pin muncul di peta
  Skenario B (WP Lama): Search WP → Tambah Objek → GPS → Formulir → Simpan
Sync otomatis saat online → Queue indicator hilang
```

**Critical Mobile UX Decisions:**
- Peta adalah layar utama (bukan list/dashboard)
- FAB `+ Objek Baru` selalu visible di peta
- GPS capture di step pertama formulir — bukan opsional
- Bottom navigation (tidak hamburger) — 4 tab: Peta, Daftar, Cari, Profil

### 2.2 Primary Flow: Admin Bapenda

```
Login → Dashboard Overview → 
  Task A: Quality Check → Lihat data incomplete → Tandai follow-up
  Task B: Assign Wilayah → Pilih petugas → Pilih kelurahan/kecamatan → Simpan
  Task C: Coverage Map → Filter kecamatan → Drill-down kelurahan
  Task D: User Management → Tambah/nonaktifkan petugas
```

### 2.3 Primary Flow: Supervisor

```
Login → Dashboard Statistik → 
  Grafik trend (WP baru/bulan, objek per jenis)
  Coverage map heat → Identify blank spots
  Drill-down kecamatan → List petugas aktif + progress
  Export laporan (CSV/PDF)
```

### 2.4 Primary Flow: Operator Integrasi

```
Login → DJP Integration Module →
  Upload CSV KPP → Preview staging data →
  Run auto-match → Review matched/unmatched →
  Confirm probable matches →
  Export gap list (NPWP tanpa NPWPD) → Assign ke tim lapangan
```

---

## 3. Emotional Response & Tone

### 3.1 Target Emotional Response

| Role | Target Feeling |
|---|---|
| Petugas Lapangan | **Confident** — "Aplikasi ini memandu saya, saya tidak bisa salah langkah" |
| Admin | **In Control** — "Saya bisa lihat semua data, tahu mana yang bermasalah" |
| Supervisor | **Informed** — "Saya bisa laporan ke Kepala Bapenda dengan data yang credible" |

### 3.2 Tone Principles

**PROFESIONAL · EFISIEN · TERPERCAYA · MEMBERDAYAKAN**

- **Profesional**: Govtech — bukan flashy/playful. Warna netral, typography bersih.
- **Efisien**: Minimum tap untuk task utama. Zero wasted screen real estate di mobile.
- **Terpercaya**: Data state selalu jelas (offline/synced/conflict). Tidak ada hidden state.
- **Memberdayakan**: Petugas lapangan tidak butuh bantuan teknis untuk menyelesaikan tugas.

### 3.3 Anti-patterns to Avoid

- ❌ Dark patterns (tombol konfirmasi besar, cancel kecil)
- ❌ Overloaded dashboards — setiap angka harus actionable
- ❌ Modals berlapis di mobile
- ❌ Form scroll panjang tanpa progress indicator
- ❌ Error messages teknis (`FOREIGN_KEY_VIOLATION`) — selalu humanized

---

## 4. Inspiration & Reference Patterns

### 4.1 Reference Applications

| App | What to Borrow |
|---|---|
| **Google Maps (field mode)** | GPS capture UX, map-first navigation, tap-to-pin |
| **Fulcrum / Collector for ArcGIS** | Offline-first field data collection, form-per-asset type |
| **iSPY / OSMand** | Offline tile management, sync status indicator |
| **Notion Mobile** | Clean card-based lists, status badges |
| **KemenPAN-RB apps (JAGA, LAPOR)** | Govtech tone, identity validation flows |
| **Shadcn/ui examples** | Component library aesthetic — clean, accessible, themeable |

### 4.2 Key Patterns to Adopt

1. **Map-first navigation** (like Google Maps): peta sebagai home, bukan list
2. **Step-by-step form wizard** (like Fulcrum): formulir panjang dibagi step, setiap step bisa disimpan draft
3. **Always-visible sync status** (like offline-capable apps): badge di header, tidak di settings
4. **Chip-based category filter** (like Maps): filter jenis pajak sebagai horizontal scrollable chips di atas peta
5. **Bottom sheet** (Android Material pattern): detail objek muncul dari bawah, tidak replace peta

---

## 5. Design System Choice

### 5.1 Decision: shadcn/ui + Tailwind CSS v4

**Rationale:**

| Criteria | Decision |
|---|---|
| Tech stack compatibility | React 18 + Vite 5 — shadcn/ui adalah copy-owned component approach, zero bundle lock-in |
| TypeScript support | Native TypeScript, typed props |
| Accessibility | Radix UI primitives — WCAG 2.1 AA built-in (aria roles, keyboard nav, focus management) |
| Customizability | Tailwind v4 + CSS variables — 12 warna jenis pajak sudah terdefinisi sebagai custom tokens |
| Mobile-first | Tailwind responsive prefixes (`sm:`, `md:`, `lg:`) — mobile-first by convention |
| Gov design precedent | Clean, neutral aesthetic — sesuai govtech |
| Developer availability | Ekosistem terbesar, mudah ditemukan developer lokal yang familiar |

### 5.2 Component Library Map

| Layer | Library | Scope |
|---|---|---|
| **Primitive (Accessible)** | Radix UI (via shadcn/ui) | Dialog, Dropdown, Select, Slider, Checkbox, Toast |
| **Layout & Styling** | Tailwind CSS v4 | All spacing, colors, typography, responsive |
| **Map** | React-Leaflet + Leaflet.markercluster | Map tiles, pin, cluster, polygon overlay |
| **Icons** | Lucide React | Consistent icon set, tree-shakable |
| **Charts** | Recharts | Dashboard graphs, coverage charts |
| **Date/Time** | date-fns | Tanggal pendataan, filtering |
| **Forms** | React Hook Form + Zod | Validation, dynamic fields |
| **Offline Storage** | Dexie.js 3.x | IndexedDB abstraction (no UI) |
| **PWA** | Workbox (via vite-plugin-pwa) | Service worker (no UI) |

### 5.3 Design Token Extensions

Tambahkan ke `tailwind.config.ts` / CSS variables:

```css
/* Tax type colors — from jenis_pajak_daerah.warna_hex seed */
:root {
  --color-pajak-pbjt-mk: #F97316;   /* orange  — Makanan/Minuman */
  --color-pajak-pbjt-ht: #3B82F6;   /* blue    — Perhotelan */
  --color-pajak-pbjt-hb: #A855F7;   /* purple  — Hiburan */
  --color-pajak-pbjt-pk: #EAB308;   /* yellow  — Parkir */
  --color-pajak-pbjt-ls: #EC4899;   /* pink    — Listrik */
  --color-pajak-bphtb:   #10B981;   /* emerald — BPHTB */
  --color-pajak-rekl:    #EF4444;   /* red     — Reklame */
  --color-pajak-air-th:  #06B6D4;   /* cyan    — Air Tanah */
  --color-pajak-mblb:    #84CC16;   /* lime    — MBLB */
  --color-pajak-sbw:     #F59E0B;   /* amber   — Sarang Walet */
  --color-pajak-ops-pkb: #8B5CF6;   /* violet  — Opsen PKB */
  --color-pajak-ops-bbnkb: #64748B; /* slate   — Opsen BBNKB */
  
  /* Sync status */
  --color-sync-pending:  #F97316; /* orange */
  --color-sync-synced:   #10B981; /* green */
  --color-sync-conflict: #EF4444; /* red */
  --color-sync-uploading: #3B82F6; /* blue */
  
  /* Coverage heat */
  --color-coverage-high:   #10B981; /* ≥70% */
  --color-coverage-medium: #EAB308; /* 40–69% */
  --color-coverage-low:    #EF4444; /* <40% */
  --color-coverage-zero:   #E5E7EB; /* 0% / no data */
}
```

---

## 6. UX Principles & Design Philosophy

### 6.1 Core UX Principles

**P1 — Offline First, Always**  
> Setiap interaksi dirancang assuming no connectivity. Network adalah enhancement, bukan requirement.  
> *Implementasi: Semua forms save to IndexedDB first, sync second. UI never blocks on network.*

**P2 — GPS is a First-Class Citizen**  
> Koordinat adalah data kritis — bukan nice-to-have. Auto-capture di step pertama, dengan visual confirm.  
> *Implementasi: GPS capture screen muncul sebelum form fields. Map preview dengan accuracy radius.*

**P3 — Role-Appropriate Complexity**  
> Petugas lapangan hanya lihat apa yang perlu di lapangan. Admin lihat lebih. Supervisor lihat aggregate.  
> *Implementasi: Navigation dan side menus disesuaikan per role. Not hidden — simply not rendered.*

**P4 — Form Guidance, Not Form Interrogation**  
> Formulir memandu, bukan menghakimi. Error state langsung di field, bukan toast global.  
> *Implementasi: Inline validation, helper text per field, smart defaults (e.g., jam operasional).*

**P5 — Data State is Always Visible**  
> Petugas harus tahu apakah data sudah aman tersimpan, sudah sync, atau ada masalah — tanpa masuk ke settings.  
> *Implementasi: Sync status badge di header, per-record status chip di list view.*

**P6 — Touch-First, Desktop-Enhanced**  
> Primary design target adalah jari, bukan cursor. Desktop gets additional columns and density.  
> *Implementasi: 44px minimum touch targets, bottom navigation, swipe gestures for list actions.*

**P7 — Human-Readable Errors**  
> Errors harus menjelaskan apa yang salah DAN apa yang harus dilakukan pengguna.  
> *Implementasi: Error message format: "[Apa yang salah]. [Apa yang harus dilakukan]." — e.g., "NIK tidak valid. NIK harus 16 digit angka."*

### 6.2 Govtech-Specific Principles

**G1 — Regulatory Compliance Made Easy**  
Petugas tidak perlu hafal PP 35/2023. Sistem enforces aturan transparently (e.g., "NIK wajib untuk WP Orang Pribadi" — bukan error code).

**G2 — Audit Trail Invisible but Real**  
Setiap aksi tersimpan di audit log — tapi UI tidak memberatkan pengguna dengan minta konfirmasi berulang. Action → immediate save → silent log.

**G3 — Data Masking Contextual**  
NIK ditampilkan partially (e.g., `351234******5678`) di semua tampilan kecuali saat input. Tidak perlu additional step — masking bersifat display-layer.

---

## 7. Visual Foundation

### 7.1 Color Palette

#### Primary & Neutral

| Token | Hex | Usage |
|---|---|---|
| `primary-600` | `#2563EB` | Primary CTA, links — Tailwind blue-600 |
| `primary-700` | `#1D4ED8` | Button hover state |
| `neutral-900` | `#111827` | Body text, headings |
| `neutral-600` | `#4B5563` | Secondary text, labels |
| `neutral-200` | `#E5E7EB` | Dividers, borders, backgrounds |
| `neutral-50` | `#F9FAFB` | Page backgrounds, card backgrounds |
| `white` | `#FFFFFF` | Card surfaces, modals |

#### Semantic Colors

| Token | Hex | Usage |
|---|---|---|
| `success-500` | `#10B981` | Sync success, aktif status |
| `warning-500` | `#F59E0B` | Incomplete data, needs review |
| `error-500` | `#EF4444` | Validation errors, conflict, blokir |
| `info-500` | `#3B82F6` | Information text, badges |

#### Tax Type Colors (Map pins + badges)

| Kode | Hex | Nama |
|---|---|---|
| `PBJT-MK` | `#F97316` | Makanan/Minuman |
| `PBJT-HT` | `#3B82F6` | Perhotelan |
| `PBJT-HB` | `#A855F7` | Hiburan |
| `PBJT-PK` | `#EAB308` | Parkir |
| `PBJT-LS` | `#EC4899` | Tenaga Listrik |
| `BPHTB`   | `#10B981` | Bea Perolehan Hak |
| `REKL`    | `#EF4444` | Reklame |
| `AIR-TH`  | `#06B6D4` | Air Tanah |
| `MBLB`    | `#84CC16` | Mineral Bukan Logam |
| `SBW`     | `#F59E0B` | Sarang Burung Walet |
| `OPS-PKB` | `#8B5CF6` | Opsen PKB |
| `OPS-BBNKB`| `#64748B` | Opsen BBNKB |

### 7.2 Typography

```
Font Family: Inter (Google Fonts) — system-ui fallback
Reason: Excellent readability on screens, has good number rendering (tax codes, NIK, NPWPD)
```

| Scale | Size (rem) | Weight | Line Height | Usage |
|---|---|---|---|---|
| `text-xs` | 0.75rem / 12px | 400 | 1.4 | Captions, helper text, timestamps |
| `text-sm` | 0.875rem / 14px | 400/500 | 1.5 | Secondary labels, table cells |
| `text-base` | 1rem / 16px | 400 | 1.5 | **BASE** — body text, form inputs (NFR-08 minimum) |
| `text-lg` | 1.125rem / 18px | 500 | 1.4 | Form labels, card titles |
| `text-xl` | 1.25rem / 20px | 600 | 1.3 | Section headings |
| `text-2xl` | 1.5rem / 24px | 700 | 1.2 | Page headings (mobile) |
| `text-3xl` | 1.875rem / 30px | 700 | 1.2 | Dashboard stat numbers |
| `display-number` | 2.25rem / 36px | 700/tabular | 1.0 | KPI metrics, NPWPD display |

**Critical Rules:**
- Minimum rendered text size: 16px (all form inputs, list items)
- Numbers (NPWPD, NIK, koordinat): use `font-variant-numeric: tabular-nums` — prevents layout shift
- Never use `text-xs` for interactive elements or critical data

### 7.3 Spacing System

Gunakan Tailwind default spacing (4px base unit):
- `p-1` = 4px, `p-2` = 8px, `p-3` = 12px, `p-4` = 16px, `p-6` = 24px, `p-8` = 32px
- Card padding mobile: `p-4` (16px)
- Form field gap: `gap-4` (16px)
- Section gap: `gap-6` (24px)

### 7.4 Elevation & Shadow

| Level | Tailwind | Usage |
|---|---|---|
| 0 | `shadow-none` | Flat elements, backgrounds |
| 1 | `shadow-sm` | Cards on white background |
| 2 | `shadow-md` | Floating action buttons, dropdowns |
| 3 | `shadow-lg` | Modals, bottom sheets |
| 4 | `shadow-2xl` | Full-screen overlays |

### 7.5 Border Radius

| Token | Size | Usage |
|---|---|---|
| `rounded` | 4px | Buttons, chips |
| `rounded-lg` | 8px | Cards, form inputs |
| `rounded-xl` | 12px | Bottom sheets, modals |
| `rounded-full` | 9999px | Status badges, avatar |

### 7.6 Icon Style

**Library:** Lucide React  
**Size convention:**
- In-text: `size-4` (16px)
- Action buttons: `size-5` (20px)  
- Standalone feature icons: `size-6` (24px)
- Empty state illustrations: `size-16` (64px) — custom SVG

**Key icons:**
- Map pin: `MapPin` → colored per jenis pajak
- GPS/location: `Navigation`, `LocateFixed`
- Sync: `RefreshCw`, `CloudUpload`, `CloudOff`
- WP: `User`, `Building2`
- Objek: `Store`, `Briefcase`
- Conflict: `AlertTriangle`, `GitMerge`
- Photo: `Camera`, `Image`
- Status: `CheckCircle`, `XCircle`, `Clock`, `AlertCircle`

---

## 8. Screen Architecture & Design Directions

### 8.1 Mobile App Navigation Structure (Petugas Lapangan)

```
Bottom Navigation (4 tabs):
├── Peta (MapPin icon)          ← DEFAULT home
│   ├── Map view dengan pin objek
│   ├── FAB: + Objek Baru
│   ├── Filter chips horizontal (jenis pajak)
│   └── Bottom sheet: detail objek (tap pin)
│
├── Daftar (List icon)          ← Offline-capable list view
│   ├── List WP dan Objek
│   ├── Search bar (NPWPD/NIK/nama)
│   ├── Filter: status, jenis pajak
│   └── Swipe left: sync status
│
├── Tambah (Plus icon)          ← Quick add (alternative to FAB)
│   ├── Step 1: Pilih jenis (WP Baru / Tambah Objek ke WP)
│   ├── Step 2: GPS Capture
│   ├── Step 3: Formulir (dinamis)
│   └── Step 4: Foto
│
└── Profil (User icon)
    ├── Info user & wilayah
    ├── Sync status detail
    └── Logout
```

**Header (fixed, tidak di-scroll):**
```
[Logo/Nama App]  [Sync Status Badge]  [Notif Bell]
```

### 8.2 Web Admin Navigation Structure

```
Sidebar (collapsible, 240px open / 64px collapsed):
├── Dashboard                   ← DEFAULT home
├── Wajib Pajak
│   ├── Semua WP
│   ├── Tambah WP
│   └── Import / Export
├── Objek Pajak
│   ├── Semua Objek
│   └── Laporan per Jenis
├── Peta & Visualisasi
│   ├── Peta Objek
│   └── Coverage Map
├── Sinkronisasi
│   └── Conflict Review
├── Administrasi              [ADMIN_BAPENDA+]
│   ├── Pengguna
│   └── Penugasan Wilayah
├── Integrasi DJP             [OPERATOR_INTEGRASI]
│   ├── Staging Upload
│   ├── Matching Review
│   └── Gap Analysis
└── Pengaturan                [SUPERADMIN]
```

**RBAC Nav Rules:**
- `PETUGAS_LAPANGAN`: hanya lihat Peta, Daftar, Tambah, Profil (mobile only)
- `ADMIN_BAPENDA`: semua modul kecuali Integrasi DJP
- `SUPERVISOR`: Dashboard, Peta, WP list read-only, Export
- `OPERATOR_INTEGRASI`: Dashboard, Integrasi DJP, WP read-only
- `SUPERADMIN`: semua modul + Pengaturan

### 8.3 Screen Inventory

#### Mobile Screens (Petugas Lapangan)

| Screen | Route | Priority |
|---|---|---|
| Login | `/login` | Sprint 1 |
| Peta (home) | `/` | Sprint 1 |
| WP Form — Registrasi Baru | `/wp/new` | Sprint 1 |
| WP Detail | `/wp/:id` | Sprint 2 |
| WP Search | `/wp/search` | Sprint 2 |
| Objek Form — GPS Capture | `/objek/new/gps` | Sprint 2 |
| Objek Form — Jenis Pajak Select | `/objek/new/type` | Sprint 2 |
| Objek Form — Data (dinamis) | `/objek/new/form` | Sprint 2 |
| Objek Form — Foto | `/objek/new/photo` | Sprint 2 |
| Objek Detail | `/objek/:id` | Sprint 3 |
| PBJT Detail Form | `/objek/:id/pbjt` | Sprint 3 |
| Sync Queue View | `/sync` | Sprint 5 |
| Profil | `/profile` | Sprint 1 |

#### Web Admin Screens

| Screen | Route | Priority |
|---|---|---|
| Login | `/login` | Sprint 1 |
| Dashboard | `/dashboard` | Sprint 4 |
| WP List | `/wp` | Sprint 2 |
| WP Detail + History | `/wp/:id` | Sprint 2 |
| Objek List | `/objek` | Sprint 3 |
| Coverage Map | `/map/coverage` | Sprint 4 |
| Objek Map | `/map/objek` | Sprint 4 |
| Pengguna | `/admin/users` | Sprint 1 |
| Penugasan Wilayah | `/admin/assignments` | Sprint 4 |
| Conflict Review | `/sync/conflicts` | Sprint 6 |
| DJP Staging | `/djp/staging` | Sprint 7 |
| DJP Matching | `/djp/matching` | Sprint 7 |

---

## 9. User Journey Flows

### 9.1 Journey: Registrasi WP Baru (Petugas Lapangan)

```mermaid
flowchart TD
    A[Tap FAB: + Objek Baru] --> B{WP sudah ada?}
    B -- Tidak --> C[Step 1: Isi Data WP]
    B -- Ya --> D[Search WP: NPWPD/NIK/Nama]
    D --> E[Pilih WP dari hasil]
    C --> F[Pilih Jenis WP: OP / Badan / IP]
    F --> G{Jenis WP}
    G -- OP --> H[Input: Nama, NIK*, Kontak, Alamat]
    G -- Badan --> I[Input: Nama, NPWP/NIB*, Jenis Usaha, Alamat]
    H --> J[Validasi realtime: NIK 16 digit]
    I --> J
    J --> K{Valid?}
    K -- Error --> L[Inline error di field, scroll ke error]
    L --> J
    K -- OK --> M[Simpan WP ke IndexedDB]
    M --> N[NPWPD digenerate saat sync]
    E --> O[Step 2: GPS Capture]
    N --> O
    O --> P[Tampilkan peta + koordinat GPS]
    P --> Q{Akurasi GPS?}
    Q -- >20m --> R[Warning: akurasi rendah, coba lagi?]
    R --> P
    Q -- OK --> S[Konfirmasi koordinat / geser pin manual]
    S --> T[Step 3: Pilih Jenis Pajak]
    T --> U[Step 4: Formulir Dinamis per Jenis]
    U --> V[Step 5: Upload Foto min 1]
    V --> W{Online?}
    W -- Ya --> X[POST ke API → Simpan DB]
    W -- Tidak --> Y[Simpan ke IndexedDB, status PENDING]
    X --> Z[Pin muncul di peta, toast: Berhasil disimpan]
    Y --> Z
```

### 9.2 Journey: GPS Capture Flow (Detail — Gap UX 1)

**GPS Capture Screen:**
```
┌─────────────────────────────────────┐
│  [← Kembali]   Lokasi Objek         │
├─────────────────────────────────────┤
│                                     │
│   [Peta mini — show current GPS]    │
│   [Blue dot + accuracy circle]      │
│                                     │
│   📍 -7.756332, 110.378234          │
│   ⬤ Akurasi: 8 meter  ✓           │
│                                     │
│ [Geser pin untuk koreksi manual]    │
│                                     │
│ ─────────────────────────────────── │
│   Atau masukkan koordinat manual:   │
│   Latitude  [           ]           │
│   Longitude [           ]           │
│ ─────────────────────────────────── │
│                                     │
│         [Gunakan Lokasi Ini]        │
└─────────────────────────────────────┘
```

**GPS State Machine:**
| State | UI |
|---|---|
| `ACQUIRING` | Spinner + "Mendeteksi lokasi…" |
| `LOW_ACCURACY` (>20m) | Warning card kuning "Akurasi rendah. Coba ke area terbuka." |
| `GOOD_ACCURACY` (≤20m) | Green checkmark, akurasi ditampilkan |
| `GPS_DENIED` | Error card + tombol "Buka Pengaturan Izin" + manual input |
| `MANUAL_OVERRIDE` | User moved pin → badge "Diubah manual" |

### 9.3 Journey: PBJT Dynamic Form (Detail — Gap UX 2)

PBJT memiliki 5 segmen (MK/HT/HB/PK/LS), masing-masing dengan field berbeda. Formulir ditentukan programmatically dari `jenis_pajak_kode`.

**Form Field Map per Segmen:**

```typescript
// Type signature for dynamic form engine
type PBJTFormSchema = {
  'PBJT-MK': { nama_usaha, alamat, kapasitas_kursi, jam_buka, jam_tutup, omzet_perbulan_estimasi };
  'PBJT-HT': { nama_hotel, kelas_hotel, jumlah_kamar, fasilitas_tambahan, rata_okupansi };
  'PBJT-HB': { jenis_hiburan, kapasitas_pengunjung, frekuensi_event, lokasi_venue };
  'PBJT-PK': { lokasi_parkir, kapasitas_kendaraan_roda2, kapasitas_kendaraan_roda4, jenis_parkir, tarif_perjam };
  'PBJT-LS': { no_pelanggan_pln, daya_terpasang_va, jenis_pelanggan, alamat_instalasi };
}
```

**Segmen Selector UI:**
```
┌─────────────────────────────────────┐
│  Jenis PBJT                         │
│  ┌──────┐ ┌──────┐ ┌──────┐        │
│  │🍽️ MK │ │🏨 HT │ │🎭 HB │ ...  │
│  └──────┘ └──────┘ └──────┘        │
│   ● aktif                           │
└─────────────────────────────────────┘
```
- Chips horizontal scrollable
- Color-coded per `warna_hex`
- Saat chip dipilih → form fields di bawah re-render sesuai skema

### 9.4 Journey: Sync & Offline Queue (Gap UX 4)

**Sync Status Header Badge:**
```
Online + Queue Kosong:  [☁️ Tersinkron]                  — green
Online + Ada Queue:     [⬆️ 3 data menunggu upload...]   — blue pulsating
Offline:                [📶 Offline — 5 data tersimpan]  — orange
Sync Error:             [⚠️ Gagal sync, tap untuk detail] — red
```

**Sync Queue Detail Screen:**
```
┌─────────────────────────────────────┐
│ [← Kembali]   Antrian Sinkronisasi  │
├─────────────────────────────────────┤
│  5 data menunggu upload             │
│  Terhubung ke Wi-Fi — Sync otomatis │
│  [Sync Sekarang]                    │
├─────────────────────────────────────┤
│ ✔ BERHASIL (12)                     │
│ ──────────────────────────────────  │
│ 🟠 MENUNGGU (5)                     │
│  • Restoran Budi — PBJT-MK — 10:23 │
│  • WP PT Maju     — Badan  — 10:41 │
│  • Restoran Mawar — PBJT-MK — 11:02│
│  • Objek Parkir 1 — PBJT-PK — 11:15│
│  • Hotel Indah    — PBJT-HT — 11:30│
│ ──────────────────────────────────  │
│ ❌ DITOLAK (1)                      │
│  • WP Tuan Andi — NIK duplikat     │
│  [Lihat Detail] [Perbaiki]          │
└─────────────────────────────────────┘
```

### 9.5 Journey: Conflict Review (Gap UX 3 — Admin)

Conflict muncul ketika `device_updated_at < server_updated_at` saat sync — LWW menang, tapi admin bisa review flagged conflicts.

**Conflict List Screen (Admin):**
```
┌──────────────────────────────────────────────┐
│  Konflik Data Sinkronisasi       [5 pending]  │
│  [Filter: Semua ▾] [Jenis: Semua ▾]          │
├──────────────────────────────────────────────┤
│  🔴 WP — Budi Santoso (NPWPD: 34.01.0021)   │
│  Diubah oleh: Budi (device) vs Sari (server) │
│  Waktu: 14:23 vs 14:31 • 22 Feb 2026         │
│  Pemenang: Server (Sari) — LWW applied       │
│  [Lihat Detail]  [Tandai Selesai]            │
├──────────────────────────────────────────────┤
│  🔴 Objek — Restoran Padang (OP-2026-0045)  │
│  ...                                          │
└──────────────────────────────────────────────┘
```

**Conflict Detail Screen — Diff View:**
```
┌─────────────────────────────────────────────────────┐
│  [← Kembali]  Detail Konflik                         │
│  WP: Budi Santoso — NPWPD: 34.01.0021               │
├────────────────────┬────────────────────────────────┤
│  📱 VERSI DEVICE   │  ☁️ VERSI SERVER (menang)      │
│  (Budi, 14:23)    │  (Sari, 14:31)                 │
├────────────────────┼────────────────────────────────┤
│  nama: Budi S.     │  nama: Budi Santoso       ✓   │
│  ❌ alamat:         │  ✓ alamat:                     │
│  Jl. Kaliurang 5  │  Jl. Kaliurang 15              │
│  kontak: 081234   │  kontak: 081234           ✓   │
│  ❌ status: AKTIF  │  ✓ status: NONAKTIF            │
├────────────────────┴────────────────────────────────┤
│  ⓘ Server version telah diterapkan (LWW)            │
│  Data device tersimpan di conflict log               │
│                                                      │
│  [Pulihkan Versi Device]     [Tandai Selesai]        │
└─────────────────────────────────────────────────────┘
```

**Diff color coding:**
- ✓ Match: `text-neutral-600` — no special treatment
- ❌ Conflict field on device: `bg-red-50 text-red-700 line-through`
- ✓ Winning field on server: `bg-green-50 text-green-700 font-medium`

---

## 10. Component Strategy

### 10.1 Standard Components (shadcn/ui — use as-is)

| Component | Usage |
|---|---|
| `Button` | All primary/secondary/destructive CTAs |
| `Input` | Text, number, email form fields |
| `Select` | Dropdown for status, jenis WP, etc. |
| `Checkbox` / `Switch` | Boolean fields |
| `Dialog` | Confirmation dialogs (delete, status change) |
| `Sheet` | Bottom sheet on mobile |
| `Toast` | Quick feedback notifications |
| `Badge` | Status chips (AKTIF, NONAKTIF, PENDING) |
| `Table` | Admin data tables |
| `Tabs` | WP detail: Data / Objek / Riwayat |
| `Card` | List items, dashboard stats |
| `Skeleton` | Loading states (not spinner blocks) |
| `Alert` | Inline warnings (GPS accuracy, sync error) |
| `Separator` | Section dividers |
| `Avatar` | User avatar in header |
| `Command` | Search WP (NPWPD/NIK/nama autocomplete) |
| `Popover` | Filter dropdowns |

### 10.2 Custom Components (Not in shadcn/ui)

#### `<MapView />` — React-Leaflet wrapper

```typescript
interface MapViewProps {
  center: [lat: number, lng: number];
  pins?: ObjekPajakPin[];
  wilayahBoundary?: GeoJSON.Feature;
  onPinTap?: (objek: ObjekPajakPin) => void;
  onMapTap?: (coords: LatLng) => void;
  clusterEnabled?: boolean;
  filterJenisPajak?: string[];
  showCoverageHeatmap?: boolean;
}
```

**Internal states:** `LOADING_TILES` → `LOADED` → `OFFLINE_TILES`

#### `<JenisPajakChip />` — Color-coded chip

```typescript
interface JenisPajakChipProps {
  kode: JenisPajakKode;
  label: string;
  size?: 'sm' | 'md' | 'lg';
  selected?: boolean;
  onClick?: () => void;
}
// Reads warna_hex from jenis_pajak_daerah — auto colors
```

#### `<SyncStatusBadge />` — Always-visible sync indicator

```typescript
interface SyncStatusBadgeProps {
  status: 'synced' | 'pending' | 'uploading' | 'offline' | 'error';
  pendingCount?: number;
  onClick?: () => void; // → navigates to sync queue detail
}
```

**Behavior:**
- `synced`: minimal — green icon only
- `pending`: blue + count badge, subtle pulse animation
- `uploading`: blue + progress ring animation
- `offline`: orange + count + static
- `error`: red + count + pulsating

#### `<GpsCapture />` — GPS capture with map preview

```typescript
interface GpsCaptureProps {
  onCapture: (coords: { lat: number; lng: number; accuracy: number }) => void;
  onManualInput: (coords: { lat: number; lng: number }) => void;
  minimumAccuracy?: number; // default: 20m
}
```

**Internal states:** `REQUESTING_PERMISSION` → `ACQUIRING` → `LOW_ACCURACY` → `GOOD` → `MANUAL_OVERRIDE`

#### `<DynamicPajakForm />` — Schema-driven form per jenis pajak

```typescript
interface DynamicPajakFormProps {
  jenisPajakKode: JenisPajakKode;
  initialValues?: Partial<ObjekPajakFormData>;
  onSubmit: (data: ObjekPajakFormData) => void;
  mode?: 'create' | 'edit';
  isOffline?: boolean;
}
```

- Form schema loaded from `FORM_SCHEMAS[kode]` — static map in frontend
- Zod schema generated per kode
- React Hook Form `useForm` with dynamic resolver
- Fields include proper `inputMode` per type (e.g., `numeric` for kapasitas, `decimal` for koordinat)

#### `<ConflictDiffView />` — Side-by-side conflict viewer

```typescript
interface ConflictDiffViewProps {
  deviceVersion: Record<string, unknown>;
  serverVersion: Record<string, unknown>;
  entityType: 'wp_daerah' | 'objek_pajak_daerah';
  onRestore?: () => void;
  onDismiss?: () => void;
}
```

#### `<OfflineRecordItem />` — List item with sync status

```typescript
interface OfflineRecordItemProps {
  record: WPDaerah | ObjekPajakDaerah;
  syncStatus: 'PENDING' | 'SYNCED' | 'REJECTED' | 'CONFLICT';
  onTap: () => void;
  onSwipeLeft?: () => void; // shows sync status detail
}
```

#### `<CoverageHeatmap />` — Admin coverage visualization

```typescript
interface CoverageHeatmapProps {
  wilayahLevel: 'kecamatan' | 'kelurahan';
  kodeInduk?: string; // filter by parent
  onAreaClick?: (kodeWilayah: string) => void;
}
// Coverage: total_objek / target_objek per wilayah
// Color: var(--color-coverage-*) tokens
```

#### `<WPStatusHistory />` — Timeline for riwayat status

```typescript
interface WPStatusHistoryProps {
  riwayat: RiwayatStatusWP[];
  maxItems?: number;
}
// Vertical timeline with timestamp, status badge, actor, notes
```

#### `<NikDisplay />` — Masked NIK display

```typescript
interface NikDisplayProps {
  maskedNik: string; // format: "351234******5678"
  showLabel?: boolean;
}
// Never accepts full NIK — always expects pre-masked string from API
```

### 10.3 Form Field Patterns per Domain

| Field | Input Type | Validation | Helper Text |
|---|---|---|---|
| NIK | `text`, inputMode=`numeric` | 16 digit, regex `/^\d{16}$/` | "16 digit angka, sesuai KTP" |
| NPWP | `text`, pattern formatted | 15 digit + hyphens | "Format: XX.XXX.XXX.X-XXX.XXX" |
| NIB | `text` | 13 digit angka | "Nomor Induk Berusaha dari OSS" |
| Koordinat | controlled from GPS/map | lat -90–90, lng -180–180 | "Diisi otomatis dari GPS" |
| Kapasitas | `number`, inputMode=`numeric` | > 0, integer | — |
| Omzet | `number`, inputMode=`decimal` | ≥ 0 | "Estimasi per bulan (Rp)" |
| Jam operasional | `time` input pair | buka < tutup | — |
| Foto | `file`, accept=`image/*`, capture=`environment` | min 1, max 5, max 5MB/file | "Foto tampak depan objek" |

---

## 11. UX Consistency Patterns

### 11.1 Button Hierarchy

| Type | Variant | Usage |
|---|---|---|
| Primary | `bg-primary-600 text-white` | Single primary action per screen |
| Secondary | `border border-neutral-300 text-neutral-700` | Alternative, back, cancel |
| Destructive | `bg-error-500 text-white` | Delete, blokir — requires confirmation dialog |
| Ghost | `text-primary-600 no-border` | Tertiary actions, links |
| Icon | `size-9 rounded-lg p-2` | Actions in table rows, header |
| FAB | `size-14 rounded-full shadow-lg bg-primary-600` | Floating primary action on map |

**Rules:**
- Satu layar = maksimal 1 primary button
- Destructive actions: selalu minta confirm dialog sebelum execute
- Loading state: button disabled + spinner icon + `...` suffix pada label
- Touch target minimum: `min-h-[44px] min-w-[44px]`

### 11.2 Feedback Patterns (Toast)

```
✓ Success:  [✔️ Berhasil disimpan]                     — green, auto-dismiss 3s
⚠ Warning:  [⚠️ Data tidak lengkap. Cek field merah.]  — orange, auto-dismiss 5s
✗ Error:    [❌ Gagal menyimpan. Periksa koneksi.]      — red, manual dismiss + retry
ℹ Info:     [ℹ️ Data disimpan offline. Sync otomatis saat online.] — blue, 4s
```

**Placement:** Bottom-center mobile, top-right desktop. Z-index above bottom nav.

### 11.3 Form Validation Patterns

- **Inline validation:** On blur (tidak saat typing — mengurangi noise)
- **Error placement:** Di bawah field, `text-sm text-error-500`
- **Error message format:** "[Apa yang salah]. [Apa yang harus dilakukan]."
  - ✅ "NIK tidak valid. NIK harus 16 digit angka."
  - ❌ "VALIDATION_ERROR: nik"
- **Required fields:** Asterisk `*` + label, bukan hanya asterisk
- **Submit gate:** Tombol submit tidak di-disable — biarkan user tap → form auto-scroll ke error pertama
- **Multi-step forms:** Progress bar di atas, step number, tombol "Simpan Draft" di setiap step

### 11.4 Status Badge Patterns

| Status | Style | Usage |
|---|---|---|
| `AKTIF` | `bg-success-100 text-success-700 rounded-full` | WP/Objek aktif |
| `NONAKTIF` | `bg-neutral-100 text-neutral-600 rounded-full` | WP/Objek nonaktif |
| `BLOKIR` | `bg-error-100 text-error-700 rounded-full` | WP diblokir |
| `SENGKETA` | `bg-warning-100 text-warning-700 rounded-full` | WP/Objek sengketa |
| `PENDING` | `bg-blue-100 text-blue-700 rounded-full` | Sync belum selesai |
| `CONFLICT` | `bg-error-100 text-error-700 rounded-full animate-pulse` | Needs review |
| `SYNCED` | `bg-success-100 text-success-700 rounded-full` | Berhasil sync |

### 11.5 Empty State Patterns

Setiap list view harus handle empty state dengan:
```
[Icon ilustrasi — 64px] 
[Heading: "Belum ada [entity]"]
[Subtext: konteks kenapa kosong + hint aksi]
[Optional CTA Button]
```

Contoh:
- WP List kosong: "Belum ada Wajib Pajak terdaftar di wilayah ini. Mulai pendataan dengan mengetuk + di peta."
- Search tidak ketemu: "Tidak ada hasil untuk '[query]'. Coba cari dengan NIK, NPWPD, atau nama lengkap."
- Conflict kosong: "Tidak ada konflik data yang perlu ditinjau. Semua data tersinkron dengan baik."

### 11.6 Loading State Patterns

| Context | Pattern |
|---|---|
| Full page load | Skeleton components (bukan spinner) |
| List fetch | 3 skeleton cards |
| Map loading | Leaflet default + tile loading spinner |
| Button action | Button disabled + spinner + label "..." |
| Sync in progress | `SyncStatusBadge` state: `uploading` |
| Photo upload | Progress bar per foto |

### 11.7 Navigation Patterns

**Mobile Back Navigation:**
- Selalu ada tombol `[←]` di header untuk screen yang bukan tab root
- Back button: destructive action? → confirmation dialog jika ada unsaved changes
- Unsaved changes guard: "Anda punya data yang belum disimpan. Ingin keluar?" → [Keluar] [Tetap di sini]

**Breadcrumbs (Web Admin only):**
```
Dashboard > Wajib Pajak > Budi Santoso > Riwayat Status
```

**Search Patterns:**
- Command-K style search (shadcn/ui `Command`) untuk global WP search di admin
- Inline search bar di list views
- Debounce: 300ms sebelum API call

### 11.8 Offline-Specific Patterns

| Scenario | UI Response |
|---|---|
| App launch offline | Muat data dari IndexedDB, tampilkan sync status badge OFFLINE |
| Tap sync saat offline | Toast: "Tidak ada koneksi internet. Data akan sync otomatis saat terhubung." |
| Network restored | Auto-sync dimulai, badge berubah ke UPLOADING |
| Map tiles offline | Tampilkan cached tiles + overlay "Peta mungkin tidak terkini" |
| Reference data stale | Warning jika ref data > 7 hari: "Data referensi mungkin tidak terkini. Sync untuk memperbarui." |
| Rejected record | Record di queue di-flag REJECTED dengan reason. User harus perbaiki + re-queue. |

---

## 12. Responsive Design & Accessibility

### 12.1 Breakpoint Strategy

```css
/* Tailwind v4 breakpoints */
sm:   640px  — Portrait tablet / large phone
md:   768px  — Landscape tablet
lg:   1024px — Desktop minimum
xl:   1280px — Desktop standard
2xl:  1536px — Large desktop
```

**Layout Adaptation:**

| Component | Mobile (<640px) | Tablet (640–1024px) | Desktop (>1024px) |
|---|---|---|---|
| Navigation | Bottom nav (4 tabs) | Bottom nav or sidebar | Left sidebar (240px) |
| Dashboard | Single column cards | 2-column grid | 3–4 column grid |
| Form | Full-width, stacked | Full-width, stacked | Max 600px centered |
| Table | Card list view | Compact table | Full table with all columns |
| Map | Fullscreen, bottom sheet | Split panel possible | Split panel (60/40) |
| Dialog | Full-screen sheet | Modal centered | Modal centered |
| Sidebar | Not shown | Not shown | Always visible (collapsible) |

### 12.2 Mobile-Specific Patterns

**Bottom Sheet (Sheet from shadcn/ui):**
- Digunakan untuk: objek detail saat tap pin di peta, filter options, confirmation dialogs
- Drag handle visible
- Close by swipe down or tap outside

**Safe Area Handling:**
```css
/* Handle notch/home indicator */
padding-bottom: env(safe-area-inset-bottom);
padding-top: env(safe-area-inset-top);
```

**Keyboard Behavior:**
- Saat keyboard terbuka di mobile, form tidak ter-scroll ke akhir halaman
- Input field yang active harus visible — position: sticky bottom nav

**Gesture Support:**
- Swipe left on list item: reveal sync status / quick actions
- Pull to refresh on lists (tidak pada form)
- Pinch to zoom on map (Leaflet default)
- Long press on pin: quick preview

### 12.3 Touch Target Rules (WCAG 2.5.5)

- Minimum touch target: **44×44px**
- Input fields: `min-h-[44px]`
- Buttons: `min-h-[44px] min-w-[44px]`
- List items: `min-h-[56px]` (comfortable density)
- Icon-only buttons: wrap in `44×44px` div
- Spacing between adjacent touchable targets: ≥ 8px

### 12.4 Accessibility Standards

**Target:** WCAG 2.1 Level AA

| Requirement | Implementation |
|---|---|
| Color contrast | Text on white: 4.5:1 minimum. Verified against all tax color tokens. |
| Focus visible | `focus-visible:ring-2 focus-visible:ring-primary-600` — tidak dihilangkan |
| Screen reader | Radix UI semantic roles (aria-label, aria-required, aria-invalid, aria-describedby) |
| Form labels | Setiap input punya `<label>` terasosiasi atau `aria-label` |
| Status announcements | Toast = `role="status"`, errors = `role="alert"` |
| Keyboard navigation | Semua interactive elements reachable via Tab key |
| Image alt text | Foto objek: `alt="Foto objek [nama_usaha] diambil [tanggal]"` |
| Reduced motion | `@media (prefers-reduced-motion)` — disable animations (sync badge pulse, skeleton) |
| Error messages | Linked via `aria-describedby` to input, not just visually below |

**Color Accessibility Notes:**
- `PBJT-PK yellow (#EAB308)` pada white background: contrast 2.1:1 — **hanya untuk large graphical elements (map pins)**, JANGAN untuk text
- Tax color chips pada white: gunakan `bg-[color]/15 text-[color-dark]` untuk teks readable
- Status badges: tested for color-blind (deuteranopia) — tambah icon/label, tidak hanya warna

### 12.5 Offline Accessibility

- App shell (HTML+CSS) load dari service worker — tidak butuh network untuk render UI
- Loading states selalu ada label text (tidak hanya spinner animation)
- "Offline mode" clearly communicated — badge selalu visible, tidak tersembunyi

### 12.6 Performance Targets (UX Impact)

| Interaction | Target |
|---|---|
| App shell paint (cached) | < 500ms |
| First contentful paint (fresh) | < 2s on 4G |
| Map tiles render (cached) | < 300ms |
| Form open (offline cached) | < 200ms |
| Search result delivery | < 500ms (includes debounce) |
| Photo upload progress visible | Immediate (progress bar) |
| GPS acquire good accuracy | < 5s in open area |

---

## 13. Implementation Priority Guide

### 13.1 Sprint 1–3: Core Mobile (Unblock Petugas Lapangan)

**Must deliver these screens first:**

| Screen | Sprint | Notes |
|---|---|---|
| Login | 1 | JWT, error states, remember me |
| Peta (shell) | 1 | Leaflet shell, wilayah boundary |
| Profil | 1 | Basic user info, role, wilayah, logout |
| WP Register Form | 2 | Dynamic OP/Badan/IP switch, NIK validation |
| WP Search | 2 | Command search, debounce |
| GPS Capture | 2 | Full state machine, manual override |
| Objek Jenis Select | 2 | 12 jenis chips |
| Objek Form — PBJT | 3 | Dynamic form engine, 5 segmen |
| Objek Foto | 3 | Camera capture, gallery, preview |
| Objek Detail | 3 | View + edit, status history |

### 13.2 Sprint 4–5: Map & Sync

| Feature | Sprint | Notes |
|---|---|---|
| Peta — pin render by jenis | 4 | React-Leaflet, warna_hex tokens |
| Peta — cluster | 4 | Leaflet.markercluster |
| Peta — filter chips | 4 | Horizontal scroll, multi-select |
| Dashboard Admin | 4 | Stat cards, charts (Recharts) |
| Coverage map | 4 | Color heatmap per kecamatan |
| IndexedDB offline capture | 5 | Dexie.js schema |
| Sync push | 5 | Queue pattern, retry logic |
| Sync pull | 5 | Delta download, ref data |
| Sync status badge | 5 | All states (synced/pending/offline/error) |
| Sync queue screen | 5 | List with status chips |

### 13.3 Sprint 6: Conflict & Admin

| Feature | Sprint | Notes |
|---|---|---|
| Conflict Review list (admin) | 6 | Filter, sort by date |
| Conflict diff view | 6 | Side-by-side, color diff |
| Restore device version | 6 | API: `apply_discarded_version` |
| Wilayah assignment | 6 | Admin assign kelurahan to petugas |
| Quality check dashboard | 6 | Flag incomplete records |

### 13.4 Sprint 7+: DJP Integration

| Feature | Sprint | Notes |
|---|---|---|
| DJP staging upload | 7 | CSV drag-drop UI |
| Matching review | 7 | Matched/probable/unmatched tabs |
| Gap analysis export | 7 | CSV/PDF export |

### 13.5 Component Development Order

```
1. Design tokens → tailwind.config.ts (1 day)
2. Base shadcn/ui install + theme (0.5 day)
3. JenisPajakChip (1 day — needed everywhere)
4. SyncStatusBadge (1 day)
5. GpsCapture (2 days — critical, complex)
6. DynamicPajakForm engine (3 days — PBJT 5 segmen)
7. MapView (2 days)
8. ConflictDiffView (2 days)
9. CoverageHeatmap (1 day)
10. OfflineRecordItem (0.5 day)
11. WPStatusHistory (0.5 day)
12. NikDisplay (0.5 day)
```

---

## Appendix A: Jenis Pajak Quick Reference

| Kode | Nama | Warna Hex | Tailwind Approx | Formulir |
|---|---|---|---|---|
| PBJT-MK | Makanan/Minuman | `#F97316` | orange-500 | nama_usaha, kapasitas, jam_op, omzet |
| PBJT-HT | Perhotelan | `#3B82F6` | blue-500 | nama_hotel, kelas, jumlah_kamar, rata_okupansi |
| PBJT-HB | Hiburan | `#A855F7` | purple-500 | jenis_hiburan, kapasitas, frekuensi |
| PBJT-PK | Parkir | `#EAB308` | yellow-500 | kapasitas, jenis_parkir, tarif |
| PBJT-LS | Tenaga Listrik | `#EC4899` | pink-500 | no_pelanggan, daya_va, jenis_pelanggan |
| BPHTB | Hak Tanah/Bangunan | `#10B981` | emerald-500 | penjual, pembeli, nilai_perolehan |
| REKL | Reklame | `#EF4444` | red-500 | titik_lokasi, jenis_media, ukuran |
| AIR-TH | Air Tanah | `#06B6D4` | cyan-500 | titik_sumur, volume_izin |
| MBLB | Mineral Non-Logam | `#84CC16` | lime-500 | lokasi_tambang, jenis_mineral, volume |
| SBW | Sarang Burung Walet | `#F59E0B` | amber-500 | lokasi_bangunan, kapasitas |
| OPS-PKB | Opsen PKB | `#8B5CF6` | violet-500 | data_kendaraan, pemilik |
| OPS-BBNKB | Opsen BBNKB | `#64748B` | slate-500 | data_kendaraan, transaksi |

---

## Appendix B: Screen Wireframe Annotations

### B.1 Login Screen

```
┌─────────────────────────────────────┐
│                                     │
│   [Logo Bapenda placeholder]        │
│   pendataan-wp                      │
│   Sistem Pendataan Pajak Daerah     │
│                                     │
│   Email                             │
│   [                              ]  │
│                                     │
│   Password                          │
│   [                            👁]  │
│                                     │
│        [    Masuk           ]        │
│                                     │
│   Lupa password? Hubungi admin      │
│                                     │
│   v1.0.0 • © 2026 Tiga Sama        │
└─────────────────────────────────────┘
```
- No "Register" link — akun dibuat oleh admin
- Error shown inline di bawah password field: "Email atau password salah."
- Loading: button → `[⟳ Masuk...]`

### B.2 Peta (Mobile Home)

```
┌─────────────────────────────────────┐
│ pendataan-wp  [⬆3 menunggu]  [🔔]  │  ← sticky header
├─────────────────────────────────────┤
│ [MK🍽] [HT🏨] [HB🎭] [PK🚗] [+]  │  ← filter chips, horizontal scroll
├─────────────────────────────────────┤
│                                     │
│         [ PETA LEAFLET ]            │
│  [pin orange PBJT-MK × 3]          │
│  [pin blue  PBJT-HT × 1]           │
│  [boundary polygon]                 │
│                                     │
│                           [ + ]     │  ← FAB, bottom-right, primary-600
└────────────────────────────────────┤
│  📍Peta  📋Daftar  ➕Tambah  👤Profil │  ← bottom nav
└─────────────────────────────────────┘
```

### B.3 Bottom Sheet: Objek Detail (tap pin)

```
┌─────────────────────────────────────┐
│            ——— (drag handle)         │
│  🟠 PBJT-MK   AKTIF ●               │
│  Restoran Padang Maju                │
│  Jl. Kaliurang No. 45, Depok        │
│                                     │
│  WP: Budi Santoso • NPWPD: 34.01.0021│
│  Foto: [🖼][🖼][🖼]              +2  │
│  Koordinat: -7.756, 110.378         │
│  Didata: 22 Feb 2026 • Budi (sync ✓) │
│                                     │
│  [Lihat Detail]   [Edit]            │
└─────────────────────────────────────┘
```

---

*Document generated: 2026-02-28 | Sally — UX Designer*  
*All 14 workflow steps completed in accelerated single-pass mode*  
*Based on PRD (12 steps), Architecture (8 steps + ADRs), Epics (7 epics, 31 stories)*
