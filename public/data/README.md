# Database CSV Fasilitas

`facilities.csv` adalah database utama yang digunakan oleh halaman peta (`/`), analisis persebaran (`/sebaran`), informasi data (`/tentang-data`), serta menu pengelolaan Admin (`/api/facilities`).

## Skema Kolom CSV

Setiap baris mewakili satu fasilitas publik dengan 12 kolom standar (RFC-4180):

`id,name,category,subcategory,address,district,latitude,longitude,source,sourceUrl,lastVerified,verificationStatus`

- **Kategori yang diterima (`category`)**: `health`, `transport`, `public-space`
- **Wilayah yang diterima (`district`)**: `Sleman`, `Bantul`, `Kulon Progo`, `Gunungkidul`, `Kota Yogyakarta`
- **Status verifikasi (`verificationStatus`)**: `verified` (wajib menyertakan `lastVerified` format `YYYY-MM-DD`) atau `unverified`
- **Koordinat**: desimal WGS84 (`latitude` -90..90, `longitude` -180..180)
