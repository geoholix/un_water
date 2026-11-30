# Handoff — update terakhir: 1 Des 2026

## Selesai
- Kerangka app (F0.1, kode): `server.mjs`, `app/auth.js` (tiger user OAuth + auth portal GIS), `app/config.js`, `app/index.html` (Calcite shell, header 4 halaman, panel trace, panel assistant), `app/app.js` (load web map UN dari portal GIS, `UtilityNetwork.load()`, daftar named trace configuration), `app/style.css` — commit `4f2c181`
- Port server 8090 — commit `e3272ae`
- **F0.1 / UN.1 diuji di browser (1 Des) — jalan.** Login user portal GIS → peta UN tampil, notice hijau "Terhubung. 3 trace configuration tersedia." (Valve Isolation Impact, Isolating Valve — isolation; Connected — connected). Footer "Tiger: belum login · GIS: user". Commit `1d5d779`.
- **UN.2 panel trace — jalan (diuji di browser 1 Des).** `app/trace.js`: mode klik Titik awal/Barrier (`un.createTraceLocation`, `percentAlong` dari titik klik pada pipa), pilih named trace configuration, `un.trace()`, ringkasan per layer → asset group (jumlah fitur unik per GlobalID), sorot fitur hasil di peta, zoom ke hasil, hapus. Popup peta dimatikan (`popup-disabled`), `view.padding.left` = lebar panel. Hasil terakhir di `window.app.lastTrace` (untuk agent F5.2). Commit `42c1803`.
  - Uji pada Water Line OID 246 (Isolation Zone 4 West): Isolating Valve → 1 System Valve; Valve Isolation Impact → 97 fitur (18 Service Connection, 3 System Valve, 39 Water Line); Connected (Water Line OID 214) → 1135 elemen.
- Repo GitHub: https://github.com/geoholix/un_water (`main` lokal beberapa commit di depan `origin`, belum di-push)
- Dokumen: `docs/PLAN.md`, `docs/DESIGN.md`, `docs/DATA.md`, `docs/DEMO.md`

## Sedang dikerjakan
- (kosong)

## Berikutnya
- UN.3 — Valve Isolation Impact: valve ditutup, pelanggan terdampak (Service Connection), join konsumsi tiger; cocokkan angka dengan trace di Pro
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

- **Named trace configuration mengabaikan `resultTypes` dari klien** (respons `resultTypes: []`, `aggregatedGeometry` kosong) → sorotan peta memakai `un.getObjectIdsFromElements()` + `queryFeatures` per layer.
- **Isolating Valve gagal "No valid subnetwork controllers found"** pada pipa dengan `isolationsubnetworkname = Unknown` (mis. Water Line OID 214) — data/topologi (UN.0), bukan bug app. Pilih segmen demo yang punya isolation zone.
- Isolating Valve memberi 1 valve, sedangkan Valve Isolation Impact memberi 3 System Valve untuk pipa yang sama — cek di Pro saat UN.3.
- Login GIS saat uji memakai portaladmin; demo sebaiknya memakai user non-admin (UN.0).

## Cara cek cepat
- `npm start` → http://localhost:8090 → login portal GIS → peta UN + notice hijau "Terhubung. 3 trace configuration tersedia."
- Trace: pilih Valve Isolation Impact → klik pipa (titik hijau) → Jalankan trace → hasil biru di peta + daftar per asset group.
