# Jelajah DIY

Jelajah DIY adalah aplikasi web *Location-Based Service* (LBS) untuk menjelajahi fasilitas publik di **Daerah Istimewa Yogyakarta (DIY)**. Seluruh data fasilitas disimpan secara ringan dalam satu berkas CSV (`public/data/facilities.csv`) dan dapat dikelola langsung melalui menu **Admin** pada antarmuka peta tanpa memerlukan database eksternal.

## Fitur Utama

- **Peta Interaktif Mapbox**: Menampilkan titik fasilitas publik DIY berwarna menurut kategori (`Kesehatan`, `Transportasi`, `Ruang publik`) lengkap dengan popup dan kontrol navigasi.
- **Database Berbasis CSV (`public/data/facilities.csv`)**: Berisi 52 fasilitas nyata terverifikasi di seluruh 5 kabupaten/kota DIY (`Kota Yogyakarta`, `Sleman`, `Bantul`, `Kulon Progo`, `Gunungkidul`) dengan parser RFC-4180 yang aman terhadap koma pada alamat.
- **Mode Admin & CRUD Fasilitas**: Pengelola dapat masuk dari panel samping peta untuk menambah, mengedit, dan menghapus fasilitas langsung ke berkas CSV melalui Route Handler `/api/facilities` dengan sesi cookie `HttpOnly` bertanda tangan HMAC.
- **Pencarian, Filter, & Pengurutan Jarak**: Pencarian nama fasilitas, filter kategori dan wilayah, penentuan titik awal via GPS atau klik manual di peta, serta pengurutan jarak garis lurus Haversine.
- **Rute Perjalanan Mapbox Directions**: Mendukung moda berkendara, berjalan kaki, dan bersepeda lengkap dengan garis rute pada peta, jarak tempuh jalan, dan estimasi durasi.
- **Analisis Persebaran (`/sebaran`) & Tentang Data (`/tentang-data`)**: Grafik donat komposisi kategori, diagram batang per wilayah, serta ringkasan kualitas & status verifikasi baris CSV secara dinamis.

## Struktur Folder Utama

```text
public/
  data/
    facilities.csv            # database utama fasilitas publik DIY
    README.md                 # dokumentasi skema CSV
src/
  app/
    api/
      admin/session/route.ts  # autentikasi sesi admin (cookie HttpOnly)
      facilities/route.ts     # baca/tambah/ubah/hapus baris CSV
    sebaran/page.tsx          # halaman statistik persebaran
    tentang-data/page.tsx     # halaman transparansi & skema CSV
    globals.css
    layout.tsx
    page.tsx                  # halaman utama peta
  components/
    FacilityAdminAccess.tsx
    FacilityAdminForm.tsx
    FacilityDetailPanel.tsx
    MapView.tsx
    data-information.tsx
    distribution-dashboard.tsx
    jelajah-workspace.tsx
    search-sidebar.tsx
    site-header.tsx
  hooks/
    useAdminSession.ts
    useUserLocation.ts
  lib/
    server/
      adminAuth.ts            # verifikasi kredensial & token HMAC
      csvStore.ts             # operasi baca/tulis CSV berurutan (mutex)
    distance.ts               # rumus Haversine & format jarak
    facilities.ts             # parser, validator, & serializer CSV
    facilityPresentation.ts   # konfigurasi terpusat warna & label kategori
    facilityRepository.ts     # klien HTTP ke /api/facilities
    facilityStatistics.ts     # filter & agregasi statistik
    mapboxDirections.ts       # klien Mapbox Directions API
  types/
    facility.ts               # tipe, konstanta, & type-guard tunggal
tests/
  facility-logic.test.mjs     # pengujian otomatis berbasis node:test
```

## Konfigurasi & Menjalankan Lokal

1. Salin `.env.example` ke `.env.local`, lalu isi public token Mapbox:

```dotenv
NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN=pk.GANTI_DENGAN_PUBLIC_TOKEN_MAPBOX
ADMIN_EMAIL=admin@jelajah-diy.id
ADMIN_PASSWORD=admin123
ADMIN_SESSION_SECRET=ubah-dengan-secret-acak
```

> Seluruh kredensial rahasia (`NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, dan `ADMIN_SESSION_SECRET`) dibaca hanya dari `.env.local` yang diabaikan oleh `.gitignore` sehingga tidak ikut ter-*commit* ke repositori.

2. Jalankan server pengembangan:

```bash
npm install
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000).

## Pengujian & Pemeriksaan Kualitas

```bash
npm test
npx tsc --noEmit
npm run lint
npm run build
```
