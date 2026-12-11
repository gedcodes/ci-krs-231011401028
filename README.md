# Praktik Pertemuan 14 — Aplikasi KRS dengan Pipeline CI

![CI](https://github.com/gedcodes/ci-krs-231011401028/actions/workflows/ci.yml/badge.svg)

API sederhana untuk latihan integration, regression, smoke, dan API testing (pertemuan 10),
ditambah halaman web KRS untuk latihan otomasi UI dengan Playwright (pertemuan 11).
Server memakai modul bawaan Node.js (tanpa Express); pipeline memakai Node.js 24.

## Pertemuan 14 — continuous testing

Workflow `.github/workflows/ci.yml` berjalan setiap push dan pull request ke `main`:

| Job | Isi | Artefak |
|-----|-----|---------|
| `unit-api` | Jest: 20 test (integrasi, API, rekap, regresi keamanan) | — |
| `regresi-api` | Newman: koleksi Postman terhadap server yang berjalan | `laporan-newman` |
| `e2e` | Playwright: UAT-01 sampai UAT-05 | `laporan-playwright` |
| `perf-smoke` | k6 smoke 30 detik dengan threshold p95 | `ringkasan-k6` |

`regresi-api`, `e2e`, dan `perf-smoke` memakai `needs: unit-api`: ketiganya berjalan paralel
hanya bila `unit-api` lulus, dan dilewati (skipped) bila gagal.

Disusun dari praktik pertemuan 11, dengan perbaikan pertemuan 12:

- `/rekap` dibuat cepat: satu putaran, tanpa menyalin data (sekitar 10 ms untuk 50.000 mahasiswa)
- Header keamanan (nosniff, X-Frame-Options, CSP), body > 1 MB ditolak 413
- `/reset` tidak tersedia bila `NODE_ENV=production`
- Bug `latihan-debug/hitungIpk.js` diperbaiki (dibagi total SKS)
- Koleksi Postman: variabel `data` di skrip test diganti `krs` (bentrok dengan variabel bawaan sandbox Newman)
- Test baru `test/keamanan.test.js` mengunci perbaikan keamanan di atas

Temuan A01 (tanpa autentikasi) masih terbuka karena di luar cakupan latihan.

## Menjalankan

    npm install
    npm start                 # API di http://localhost:3000

Buka http://localhost:3000 di browser untuk melihat daftar endpoint dan data awal.
Halaman web KRS ada di http://localhost:3000/app.

Jika port 3000 sudah dipakai aplikasi lain:

    $env:PORT=3001; npm start      # Windows PowerShell
    set PORT=3001 && npm start     # Windows CMD
    PORT=3001 npm start            # macOS / Linux

lalu ubah variabel baseUrl di Postman menjadi http://localhost:3001.

## Endpoint

| Method | Path                  | Keterangan                                  |
|--------|-----------------------|---------------------------------------------|
| GET    | /                     | Daftar endpoint dan data awal               |
| GET    | /app                  | Halaman web KRS                             |
| GET    | /mahasiswa            | Daftar mahasiswa                            |
| GET    | /mata-kuliah          | Daftar mata kuliah beserta SKS              |
| GET    | /rekap                | Rekap peminat MK dari 50.000 mahasiswa      |
| GET    | /health               | Cek layanan hidup (smoke test)              |
| GET    | /krs/:nim             | Daftar mata kuliah dan total SKS            |
| POST   | /krs                  | Body {"nim","kodeMk"}; maksimal 24 SKS      |
| DELETE | /krs/:nim/:kodeMk     | Hapus mata kuliah dari KRS                  |
| POST   | /reset                | Kembalikan data ke kondisi awal (latihan)   |

Data awal: NIM 221011400001 (Andi, 0 SKS) dan 221011400002 (Siti, 21 SKS).

## Pengujian

    npm test                  # semua test Jest (integrasi + API)
    npm run test:integrasi    # bottom-up (service+repo) dan top-down (HTTP+stub)
    npm run test:api          # API test seluruh lapisan

Postman: impor postman/krs-api.postman_collection.json, jalankan server, lalu
Run collection. Atau lewat terminal (server harus berjalan di terminal lain):

    npm run smoke             # hanya folder "1. Smoke test"
    npm run regression        # seluruh koleksi

## Otomasi UI dengan Playwright (pertemuan 11)

Sekali saja setelah npm install, unduh browser Chromium untuk Playwright (sekitar 150 MB):

    npx playwright install chromium

Menjalankan skrip UAT (Playwright menyalakan server sendiri bila belum berjalan):

    npm run test:e2e          # 5 skenario UAT, tanpa jendela browser
    npm run test:e2e:headed   # sama, tetapi browser terlihat
    npm run test:e2e:ui       # mode UI: pilih test, lihat tiap langkah
    npm run laporan           # buka laporan HTML hasil terakhir
    npm run codegen           # rekam klik di browser menjadi kode test

File penting:

- e2e/krs-uat.spec.js  : skrip UAT-01 sampai UAT-05
- e2e/pages/KrsPage.js : Page Object halaman KRS (semua locator di satu tempat)
- playwright.config.js : baseURL, server otomatis, trace dan screenshot saat gagal

## Pertemuan 12 — performance, security, recovery, debugging

Tools tambahan: k6 (https://grafana.com/docs/k6/latest/set-up/install-k6/),
OWASP ZAP (https://www.zaproxy.org/download/) atau Docker.

Performance test (server berjalan di terminal lain):

    npm run perf:smoke        # 30 detik, cek skrip
    npm run perf:load         # beban normal: 50 mahasiswa + 10 staf BAAK, ±2 menit
    npm run perf:stress       # naik sampai 600 mahasiswa
    npm run perf:spike        # lonjakan mendadak 500 mahasiswa
    npm run profil:rekap      # ukur waktu fungsi rekapPeminat
    node --cpu-prof perf/profil-rekap.js   # profil CPU (.cpuprofile)

Endpoint /rekap pada pertemuan 12 sengaja dibuat lambat; di versi ini sudah
diperbaiki (lihat src/rekap.js).

Security:

    npm run cek:keamanan      # pemeriksaan dasar, dipetakan ke OWASP Top 10:2025
    npm audit                 # kerentanan dependensi (A03)

Recovery:

    npm run uji:recovery          # mode memori: data hilang setelah server mati (GAGAL)
    npm run uji:recovery:simpan   # mode file: data tetap ada (LULUS)
    npm run start:simpan          # menjalankan server dengan data tersimpan di data/krs.json

Debugging:

    npm run latihan:debug     # bug di latihan-debug/hitungIpk.js sudah diperbaiki
