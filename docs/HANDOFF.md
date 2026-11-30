# Handoff — update terakhir: 1 Des 2026

## Selesai
- Kerangka app (F0.1, kode): `server.mjs`, `app/auth.js` (tiger user OAuth + token aplikasi GIS), `app/config.js`, `app/index.html` (Calcite shell, header 4 halaman, panel trace, panel assistant), `app/app.js` (load web map UN dari portal GIS, `UtilityNetwork.load()`, daftar named trace configuration), `app/style.css` — commit `4f2c181`
- Port server 8090 — commit `e3272ae`
- Repo GitHub: https://github.com/geoholix/un_water (`main` = `4f2c181`; `e3272ae` belum di-push)
- Dokumen: `docs/PLAN.md`, `docs/DESIGN.md`, `docs/DATA.md`, `docs/DEMO.md`

## Sedang dikerjakan
- F0.1 / UN.1 — **diuji di browser 1 Des: terblokir token GIS.** App tampil (shell, header, panel), footer "Tiger belum login · GIS app", tetapi web map UN tidak termuat dan muncul dialog login IdentityManager untuk item `feda1388…`.
  - Penyebab: token aplikasi dari `/api/gis-token` (client_credentials) **ditolak portal GIS: `498 Invalid token — Error validating token: Invalid Referer`**, baik dari halaman (Referer `http://localhost:8090/`) maupun tanpa Referer. Berlaku untuk `portals/self`, item web map, item service, dan FeatureServer. SDK lalu mengulang tanpa token → item 403 → prompt login.
  - Dugaan kuat: app OAuth di portal GIS membatasi *allowed referrer URLs / redirect URIs* ke port lama `http://localhost:5173` (port diganti ke 8090 di `e3272ae`).
  - Tindakan (manual, di portal GIS oleh pemilik app): buka item aplikasi `GIS_CLIENT_ID` → Settings → Registered info → tambah `http://localhost:8090` (dan `http://127.0.0.1:8090`) ke allowed referrers/redirect URIs. Lalu uji ulang: cek `portals/self` dengan token → tidak 498, lalu notice "Terhubung. N trace configuration tersedia."
  - Bila setelah itu item masih 403: token aplikasi tidak punya akses ke item privat → share web map + service ke grup yang bisa diakses app, atau pakai `initAuth({ gisUserLogin: true })`.
  - Uji ulang 1 Des (setiap kali dengan server di-restart agar token baru): (a) referrer `localhost:8090` ditambahkan di app portal → tetap 498; (b) daftar referrer dikosongkan → tetap 498; (c) server mengirim header `Referer: http://localhost:8090` saat meminta token → tetap 498 (perubahan dibatalkan). Jadi penyebabnya **bukan** daftar referrer app.
  - Langkah berikutnya yang disarankan: beralih ke login user GIS — `initAuth({ gisUserLogin: true })` di `app/app.js`, daftarkan redirect URI `http://localhost:8090` di app OAuth portal GIS. Alternatif: buat token aplikasi lewat `generateToken` (username/password akun layanan) dengan `client=referer&referer=http://localhost:8090`.
  - **Diterapkan (`1d5d779`): `initAuth({ gisUserLogin: true })`** — pola fallback economicimpact. App kini redirect ke `…/portal/sharing/oauth2/authorize` → **"Invalid redirect_uri"**. Perlu: daftarkan `http://localhost:8090/` (dengan garis miring akhir, sesuai yang dikirim SDK) dan `http://localhost:8090` di Redirect URLs app `GIS_CLIENT_ID`, lalu login dan cek notice "Terhubung. N trace configuration tersedia."
  - Catatan: `gis.esriindonesia.co.id` resolve ke `192.168.56.101` (VM VirtualBox host-only) — portal GIS berjalan di VM lokal.
  - Tiger OAuth belum diuji (perlu login manual oleh pemilik akun).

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
