# Handoff — update terakhir: 1 Des 2026

## Selesai
- Kerangka app (F0.1, kode): `server.mjs`, `app/auth.js` (tiger user OAuth + token aplikasi GIS), `app/config.js`, `app/index.html` (Calcite shell, header 4 halaman, panel trace, panel assistant), `app/app.js` (load web map UN dari portal GIS, `UtilityNetwork.load()`, daftar named trace configuration), `app/style.css` — commit `4f2c181`
- Port server 8090 — commit `e3272ae`
- Repo GitHub: https://github.com/geoholix/un_water (`main` = `4f2c181`; `e3272ae` belum di-push)
- Dokumen: `docs/PLAN.md`, `docs/DESIGN.md`, `docs/DATA.md`, `docs/DEMO.md`

## Sedang dikerjakan
- F0.1 / UN.1 — **belum diuji di browser.** Langkah: `npm start`, buka http://localhost:8090, login tiger, cek panel "Koneksi" dan daftar trace configuration. Catat error console di bawah.

## Berikutnya
- UN.2 — panel trace (titik awal/barrier dari klik peta, jalankan trace, hasil per asset group)
- F0.2 — dump schema ke `docs/DATA.md`

## Masalah / keputusan
- `.env` memakai spasi sebelum `=` (`GIS_CLIENT_ID =...`); parser di `server.mjs` menerimanya.
- Token aplikasi GIS hanya untuk localhost. Bila trace/diagram menolak token aplikasi → `initAuth({ gisUserLogin: true })` dan daftarkan redirect URI di app OAuth portal GIS.
- `esriConfig.portalUrl` = tiger (dibutuhkan AI Assistant); web map UN dimuat dengan `Portal({ url: GIS })` eksplisit.
- Di `.git` ada `stale-HEAD-lock` dan `stale-maintenance-lock` (sisa lock yang di-rename) — aman dihapus.

## Cara cek cepat
- `npm start` → http://localhost:8090 → peta UN + notice hijau "Terhubung. 3 trace configuration tersedia."
