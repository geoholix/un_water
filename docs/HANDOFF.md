# Handoff — update terakhir: 1 Des 2026

## Selesai
- Kerangka app (F0.1, kode): `server.mjs`, `app/auth.js` (tiger user OAuth + auth portal GIS), `app/config.js`, `app/index.html` (Calcite shell, header 4 halaman, panel trace, panel assistant), `app/app.js` (load web map UN dari portal GIS, `UtilityNetwork.load()`, daftar named trace configuration), `app/style.css` — commit `4f2c181`
- Port server 8090 — commit `e3272ae`
- **F0.1 / UN.1 diuji di browser (1 Des) — jalan.** Login user portal GIS → peta UN tampil, notice hijau "Terhubung. 3 trace configuration tersedia." (Valve Isolation Impact, Isolating Valve — isolation; Connected — connected). Footer "Tiger: belum login · GIS: user". Commit `1d5d779`.
- **UN.2 panel trace — jalan (diuji di browser 1 Des).** `app/trace.js`: mode klik Titik awal/Barrier (`un.createTraceLocation`, `percentAlong` dari titik klik pada pipa), pilih named trace configuration, `un.trace()`, ringkasan per layer → asset group (jumlah fitur unik per GlobalID), sorot fitur hasil di peta, zoom ke hasil, hapus. Popup peta dimatikan (`popup-disabled`), `view.padding.left` = lebar panel. Hasil terakhir di `window.app.lastTrace` (untuk agent F5.2). Commit `42c1803`.
  - Uji pada Water Line OID 246 (Isolation Zone 4 West): Isolating Valve → 1 System Valve; Valve Isolation Impact → 97 fitur (18 Service Connection, 3 System Valve, 39 Water Line); Connected (Water Line OID 214) → 1135 elemen.
- **UN.3 dampak isolasi — jalan di app (diuji di browser 1 Des).** `app/impact.js`, blok "Dampak isolasi" di panel trace (muncul untuk trace bertipe isolation). Valve ditutup = System Valve dari trace *Isolating Valve*; pelanggan = Service Connection dari trace *Valve Isolation Impact* (lokasi sama; trace yang belum dijalankan user dijalankan otomatis). Konsumsi 2026 dari tiger `ConsumptionProfilePoint_2026` (statistik sum/count per `meter_globalid`). KPI 4 kotak, daftar valve & pelanggan (klik → zoom), simbol merah (valve) & oranye (pelanggan) di peta. Hasil di `window.app.lastImpact`. Tombol "Login Tiger" bila belum login. Commit `003c1c6`.
  - Uji Water Line OID 246: 1 valve (Systm-Vlv-1446, OID 191), 18 pelanggan, 6.031 m³ (502,6 m³/bulan), semua pelanggan punya data 12 bulan. Hasil sama dari kedua konfigurasi. Cek silang: Srvc-Cnnctn-8299 = 752,332 m³ (query langsung tiger).
- **UN.4 schematic — jalan (diuji di browser 1 Des).** `app/schematic.js`, blok "Schematic" (template + layout + tombol "Buat schematic") di panel trace, diagram di panel bawah (`calcite-shell-panel` slot `panel-bottom`). REST NetworkDiagramServer lewat `esriRequest`: `createDiagramFromFeatures` (GlobalID hasil trace, default template ExpandContainers) → `diagrams/<nama>/applyLayout` (Smart Tree default, Force Directed, Compression, atau posisi geografis) → ditampilkan dengan `MapImageLayer` ke `diagrams/<nama>/map` di MapView kedua (simbologi diagram dari server, sama dengan Pro; zoom/geser bawaan). Ganti layout di dropdown = applyLayout ulang pada diagram yang sama. `queryDiagramContent` (assocGlobalID) di `window.app.lastDiagram` untuk UN.5. Diagram sementara dihapus (`deleteDiagram`) saat diganti/ditutup.
  - Uji Water Line OID 225, Valve Isolation Impact: 112 fitur → 67 junction, 66 edge; Smart Tree dan Force Directed tampil seperti di Pro. Trace ini tanpa container (assembly), jadi kotak container belum teruji.
- **UN.5 (arah diagram → peta) — jalan (diuji di browser 1 Des).** `queryDiagramContent` (geometri + atribut) → dua FeatureLayer klien di MapView diagram: edge tebal di bawah gambar server (hijau Water Main, oranye Service) dan junction (hampir transparan, label `Asset ID`, tombol label di header panel). Klik titik/garis diagram → sorot cyan di diagram + cari fitur di peta utama (`un.getLayerIdBySourceId(assocSourceID)` + `globalid`) → sorot cyan + zoom, notice "Dipilih: Systm-Vlv-1453 · System Valve · Water Device OID 202". `mapView.padding.bottom` mengikuti tinggi panel diagram (ResizeObserver). `window.app.schematic` tersedia untuk uji/agent.
- **UN.5 arah peta → diagram — jalan (diuji di browser 1 Des).** Segmented control klik peta punya mode ketiga **Pilih** (trace.js mengabaikan klik di mode ini). Klik fitur di peta → hitTest layer UN → `globalid` dicocokkan ke indeks GlobalID elemen diagram (utamakan fitur yang ada di diagram bila layer bertumpuk) → sorot cyan di peta + semua elemen diagram fitur itu (satu pipa bisa beberapa edge), diagram digeser ke elemen tsb. Fitur di luar hasil trace: notice "… tidak ada di schematic". Uji: Srvc-Cnnctn-8301, Wtr-Mn-4259 (Water Line OID 246, semua segmen), Srvc-Cnnctn-8274 (di luar trace).
- **CFG — app configurable dari URL service (diuji di browser 1 Des).** `config.js` → `un.serviceUrl` (wajib) + `un.webMapId` (opsional). `app/un-source.js`: `normalizeServiceUrl`, `resolvePortalUrl` (`rest/info` → `owningSystemUrl`, dipakai `initAuth({ gisPortalUrl })`), `loadNetwork` (mode service: `Layer.fromArcGISServerUrl` + `new UtilityNetwork({ layerUrl })` + `queryNamedTraceConfigurations()`; mode web map seperti sebelumnya), `queryNetworkExtent` (zoom awal). `impact.js` tanpa nama layer (query per network source), nama trace config & asset group dari `un.isolation`; `tiger.consumption` opsional. `schematic.js`: template & warna edge dari `un.diagram`, asset group lain warna otomatis. Default config sekarang **mode service** (`webMapId: null`).
  - Uji mode service: Water Line OID 246 → Valve Isolation Impact 97 fitur, 1 valve Systm-Vlv-1446, 18 pelanggan, diagram 58/57 — sama dengan mode web map. Mode web map (`feda1388…`) juga dimuat.
- **Layar loading (1 Des).** `#app-loader` (HTML + CSS inline di `<head>` `index.html`) menutupi `calcite-shell` (`body:not(.app-ready)`) sampai komponen Calcite terdefinisi, peta siap dan layer jaringan selesai digambar (maks. 15 dtk); teks langkah: portal → Utility Network → peta → menggambar jaringan. Error → loader hilang dan pesan tampil di panel; cadangan 45 dtk.
- **F5.1/F5.2 Ask AquaTwin — jalan (diuji di browser 1 Des, login Tiger).** Panel kanan `arcgis-assistant` (`app/assistant.js`) + custom agent `aquatwin-network` (`app/un-agent.js`, SkillAgent, `alwaysUseAgentId`). Tool: `cari_fitur` (asset ID → zoom + sorot), `jalankan_trace` (asset ID titik awal/barrier + nama trace config; isolasi → valve ditutup, pelanggan, konsumsi dari `lastImpact`), `buat_schematic` (layout). Tool memakai API baru `trace.js` (`addLocation`, `setConfig`, `clear`, `run`) sehingga hasil tampil di panel & peta yang sama. Padding kanan peta mengikuti panel asisten.
  - Uji: "Jika pipa Wtr-Mn-4259 pecah, siapa yang kehilangan air?" → Valve Isolation Impact, valve Systm-Vlv-1453, 10 pelanggan, 3.156 m³; "Valve mana yang harus ditutup…" → Systm-Vlv-1453; "Buat schematic…" → 32 junction / 31 edge.
- Repo GitHub: https://github.com/geoholix/un_water (`main` sudah di-push)
- Dokumen: `docs/PLAN.md`, `docs/DESIGN.md`, `docs/DATA.md`, `docs/DEMO.md`

## Sedang dikerjakan
- (kosong)

## Berikutnya
- UN.3 (manual, tanpa AI): cocokkan angka Water Line OID 246 dengan trace di ArcGIS Pro (1 valve, 18 Service Connection) → lalu tandai ✅ di PLAN.
- UN.4 (opsional): uji trace yang memuat assembly (container); RelativeMainlineDiagramLayout butuh layoutParams (tanpa params: "Invalid function arguments").
- F0.2 — dump schema ke `docs/DATA.md`.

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
- Isolating Valve memberi 1 valve, Valve Isolation Impact memberi 3 System Valve untuk pipa yang sama: Impact juga memuat valve di dalam area terisolasi, jadi "valve ditutup" diambil dari Isolating Valve.
- **Join UN ↔ tiger:** `meter_globalid` (tiger, GUID lowercase tanpa `{}`) = `globalid` Water Device UN; `asset_id` = `assetid`. 144 Service Connection (asset group 12) = 144 meter × 12 bulan (1728 baris). Login Tiger lewat redirect memuat ulang halaman (trace hilang) — login dulu sebelum demo.
- Login GIS saat uji memakai portaladmin; demo sebaiknya memakai user non-admin (UN.0).

- **`createDiagramFromTraceLocations` tidak menjalankan trace**: dengan template Basic hanya memuat fitur titik awal (2 junction, 1 edge). Diagram dibuat dari GlobalID hasil trace (`createDiagramFromFeatures`); trace locations hanya cadangan. URL diagram: `.../UN_GeoInnovation2026_WaterNetwork/NetworkDiagramServer` (tanpa `MapServer`). `deleteDiagram` juga berlaku untuk diagram sementara. Link referensi `schematic-diagrams` / `generate-diagram` adalah ekstensi lama ArcGIS Schematics (`MapServer/exts/SchematicServer`, era ArcMap) — tidak ada di layanan UN; padanannya di UN = NetworkDiagramServer + applyLayout.
- Klik peta kadang mengenai layer **Water Network** (garis subnetwork) di atas pipa → "network feature does not have an associated network element". Perlu filter hitTest ke layer jaringan (UN.2, belum diperbaiki).

- `view.padding` di SDK adalah Accessor: `{...view.padding}` menghasilkan objek kosong (padding kiri hilang) — salin `top/right/left` secara eksplisit.

- `Layer.fromArcGISServerUrl({ properties: { title } })` menerapkan `title` ke semua sublayer — set `group.title` sesudahnya.
- Mode service: urutan trace configuration mengikuti server (Connected pertama); simbologi dari service, bukan web map.

- **Agent bawaan arcgis-assistant (navigation/data exploration/help) tidak dipakai di halaman Network:** dengan `reference-element` ke peta jaringan muncul "WebMap portal item is missing" (mode service) atau "Embeddings not found for this web map" (web map Enterprise `feda1388…`); pengecekan embeddings berlaku untuk seluruh asisten, juga bila hanya navigation agent. Portal GIS 12.1 (AI components untuk Enterprise mulai 12.2). Data exploration bawaan bisa dipasang nanti di Command Center memakai web map tiger + embeddings (generate oleh owner).
- Agent memakai titik awal di tengah pipa (`percentAlong` 0,5); hasil bisa beda dari klik manual bila pipa melewati valve (Wtr-Mn-4259 / OID 246: agent → Systm-Vlv-1453, 10 pelanggan; klik di segmen lain → Systm-Vlv-1446, 18 pelanggan).

## Cara cek cepat
- `npm start` → http://localhost:8090 → login portal GIS → peta UN + notice hijau "Terhubung. 3 trace configuration tersedia."
- Trace: pilih Valve Isolation Impact → klik pipa (titik hijau) → Jalankan trace → hasil biru di peta + daftar per asset group.
- Schematic: setelah trace → pilih layout → "Buat schematic" → panel bawah berisi diagram (simbologi server).
- Dampak: dengan Tiger login, blok "Dampak isolasi" menampilkan valve ditutup (merah), pelanggan (oranye) dan konsumsi 2026.
