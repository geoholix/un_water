# Handoff — update terakhir: 1 Des 2026

## Selesai
- Kerangka app (F0.1, kode): `server.mjs`, `app/auth.js` (tiger user OAuth + auth portal GIS), `app/config.js`, `app/index.html` (Calcite shell, header 4 halaman, panel trace, panel assistant), `app/app.js` (load web map UN dari portal GIS, `UtilityNetwork.load()`, daftar named trace configuration), `app/style.css` — commit `4f2c181`
- Port server 8090 — commit `e3272ae`
- **F0.1 / UN.1 diuji di browser (1 Des) — jalan.** Login user portal GIS → peta UN tampil, notice hijau "Terhubung. 3 trace configuration tersedia." (Valve Isolation Impact, Isolating Valve — isolation; Connected — connected). Footer "Tiger: belum login · GIS: user". Commit `1d5d779`.
- Repo GitHub: https://github.com/geoholix/un_water (`main` lokal beberapa commit di depan `origin`, belum di-push)
- Dokumen: `docs/PLAN.md`, `docs/DESIGN.md`, `docs/DATA.md`, `docs/DEMO.md`

## Sedang dikerjakan
- (kosong)

## Berikutnya
- UN.2 — panel trace (titik awal/barrier dari klik peta, jalankan trace, hasil per asset group)
- F0.2 — dump schema ke `docs/DATA.md`
- Uji login Tiger (OAuth user) saat menyentuh AI Assistant / data analitik.

## Masalah / keputusan
- **Portal GIS memakai login OAuth user** (`initAuth({ gisUserLogin: true })`), bukan token aplikasi. Token aplikasi `client_credentials` dari `server.mjs` selalu ditolak portal: `498 Invalid token — Invalid Referer` — dari halaman localhost, tanpa Referer, dengan daftar referrer app diisi `localhost:8090` maupun dikosongkan, dan dengan header Referer saat meminta token (dibatalkan; jangan kirim Referer buatan). Penyebab pasti belum diketahui (kemungkinan konfigurasi portal/Web Adaptor di VM). Endpoint `/api/gis-token` masih ada tetapi tidak dipakai.
- Redirect URLs app `GIS_CLIENT_ID` di portal GIS: `http://localhost:8090/` dan `http://localhost:8090` (SDK mengirim versi dengan garis miring akhir).
- `gis.esriindonesia.co.id` resolve ke `192.168.56.101` (VM VirtualBox host-only) — portal GIS berjalan di VM lokal; VM harus menyala saat demo.
- Layer Associations memakai big-integer (`objectid`, `errorcode`) — SDK memberi peringatan "experimental", tidak memblokir.
- `.env` memakai spasi sebelum `=` (`GIS_CLIENT_ID =...`); parser di `server.mjs` menerimanya.
- `esriConfig.portalUrl` = tiger (dibutuhkan AI Assistant); web map UN dimuat dengan `Portal({ url: GIS })` eksplisit.
- Di `.git` ada `stale-HEAD-lock` dan `stale-maintenance-lock` (sisa lock yang di-rename) — aman dihapus.

## Cara cek cepat
- `npm start` → http://localhost:8090 → login portal GIS → peta UN + notice hijau "Terhubung. 3 trace configuration tersedia."
