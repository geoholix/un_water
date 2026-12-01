# AquaTwin — Development Plan

Status per 1 Des 2026. Ringkas: app web kode (ArcGIS Maps SDK for JavaScript 5.2 dari CDN + Calcite) yang disajikan `server.mjs` di `http://localhost:8090`. Pola sama dengan repo `economicimpact`.

## Keputusan

| Topik | Keputusan |
| --- | --- |
| Stack | HTML + ES module, SDK 5.2 via `https://js.arcgis.com/5.2/`, tanpa bundler. `server.mjs` (Node 18+, tanpa dependensi) menyajikan `app/` dan token aplikasi portal Enterprise. |
| Port | 8090 (redirect URI OAuth tiger sudah diset ke `http://localhost:8090`). |
| Portal | tiger.maps.arcgis.com (ArcGIS Online, OAuth user) untuk AI Assistant + data leak/consumption. gis.esriindonesia.co.id/portal (ArcGIS Enterprise) untuk Utility Network. |
| AI Assistant | Komponen `arcgis-assistant` (beta, SDK 5.x) memakai AI Assistants ArcGIS Online, dengan agent bawaan (navigation, data exploration, help) + custom agent `SkillAgent` untuk trace dan schematic. Contoh: https://developers.arcgis.com/javascript/latest/sample-code/ai-assistant/ . Pola custom agent ada di `economicimpact/app/kg-agent.js`. |
| What-if | Trace live ke Utility Network (named trace configuration), bukan hasil simpanan. Hasil simpanan hanya cadangan. |
| UI | Mockup AquaTwin (3 layar) + warna Esri Indonesia (`#0079c2`, gradasi `#34ac46`→`#0079c2`, sudut kotak). |
| Git | Commit atas nama Khairul Amri, pesan tanpa trailer/atribusi alat. |
| Service sumber | Service UN dan tiger yang ada dipakai apa adanya (tanpa ubah schema/data). Data turunan (risk score, hot spot, fixture) dihitung di app atau dipublish sebagai service baru **di tiger** (ArcGIS Online), di-join lewat `asset_globalid` / `asset_id`. |

## Aturan kerja

1. Satu sesi = satu tugas dari tabel di bawah.
2. Tugas selesai bila kriteria terpenuhi, kode di-commit, dan `docs/HANDOFF.md` di-update.
3. Setiap tugas punya jalur manual, jadi demo tidak bergantung pada AI.

## Fase dan tugas

Status: ✅ selesai · 🔄 sedang · ⏳ belum.

### F0 — Setup dan koneksi
| ID | Tugas | Kriteria selesai | Status |
| --- | --- | --- | --- |
| F0.1 | Kerangka app: `server.mjs`, `auth.js` (tiger + GIS), `index.html` shell Calcite, `config.js` | `npm start` → peta UN tampil di localhost:8090 | ✅ (login user GIS) |
| CFG | App configurable: ganti Utility Network cukup lewat `un.serviceUrl` di `config.js` | Trace, dampak, schematic jalan dari URL service tanpa web map | ✅ |
| F0.2 | Dump schema semua layer UN dan tiger ke `docs/DATA.md` (script Node/Python) | Field, tipe, domain, jumlah record tercatat | ✅ (`docs/SCHEMA.md`) |
| UN.0 | Akses dan lisensi: user demo (bukan portaladmin), user type extension untuk diagram, topologi tervalidasi | Trace jalan di Map Viewer untuk user demo; Dirty Areas kosong di area demo | ⏳ |
| UN.1 | Load web map UN + objek UtilityNetwork + daftar trace configuration | Panel menampilkan 3 konfigurasi | ✅ |

### F1 — Data analitik (ArcGIS Pro / notebook)
| ID | Tugas | Kriteria selesai | Status |
| --- | --- | --- | --- |
| F1.1 | Risk Score (likelihood × consequence) | Setiap segmen punya skor 1–25 | ⏳ |
| F1.2 | View pipe passport (Condition Snapshot + Time to Event) | Satu query → semua field passport | ⏳ |
| F1.3 | Emerging Hot Spot dari Leak Event | Layer hot spot terpublish | ⏳ |
| F1.4 | Outlier konsumsi dekat kebocoran (200 m, 6 bulan) | Dua kelompok: dugaan bocor, cek meter | ⏳ |
| F1.5 | 3 segmen demo + hasil trace tersimpan (cadangan) | JSON hasil trace di `app/data/fixtures/` | ⏳ |

### F2 — Halaman Network (Utility Network)
| ID | Tugas | Kriteria selesai | Status |
| --- | --- | --- | --- |
| UN.2 | Panel trace: titik awal & barrier (klik peta), pilih konfigurasi, jalankan, hasil per asset group + sorot di peta | Isolating Valve dan Connected jalan dari app | ✅ (42c1803) |
| UN.3 | Valve Isolation Impact → valve ditutup, pelanggan terdampak, konsumsi (join tiger) | Angka sama dengan trace di Pro | 🔄 jalan di app (003c1c6); belum dicocokkan dengan Pro |
| UN.4 | Schematic: `createDiagramFromTraceLocations` (template Basic/ExpandContainers) → tampil di panel | Diagram hasil trace tampil | ✅ (`createDiagramFromFeatures` + `applyLayout`, tampil via MapImageLayer) |
| UN.5 | Sinkron diagram ↔ peta | Klik elemen diagram menyorot fitur di peta | ✅ dua arah (mode Pilih di peta) |

### F3 — Command Center dan Digital Twin
| ID | Tugas | Kriteria selesai | Status |
| --- | --- | --- | --- |
| F3.1 | Command Center: KPI, grafik, peta risiko, top 20 | 5 KPI dan 3 grafik dari data asli | ✅ `command.html` (risiko = `risk_horizon` sampai F1.1 ada) |
| F3.2 | Digital Twin: SceneView bawah tanah, pipa 3D per risiko, opasitas ground | Pipa terlihat di bawah ground | ✅ tab Digital Twin (`twin.js`) |
| F3.3 | Pipe passport + time slider | Klik pipa → passport | ⏳ |
| F3.4 | What-if 3D memakai hasil UN.3 | Valve dan pelanggan terdampak tampil di scene | ⏳ |

### F4 — Analytics
| ID | Tugas | Kriteria selesai | Status |
| --- | --- | --- | --- |
| F4.1 | Risk matrix, survival, hot spot, anomali | Klik sel matrix memfilter peta | ⏳ |
| F4.2 | Capital plan + slider anggaran | Slider mengubah daftar & total | ⏳ |

### F5 — AI Assistant dan demo
| ID | Tugas | Kriteria selesai | Status |
| --- | --- | --- | --- |
| F5.1 | `arcgis-assistant` + agent navigation/data exploration/help; web map siap (metadata + embeddings) | Pertanyaan data dijawab dari layer | 🔄 panel + custom agent jalan; agent bawaan butuh web map + embeddings (pindah ke Command Center / web map tiger) |
| F5.2 | Custom agent `trace_network` dan `create_schematic` (SkillAgent) | "Jika pipa ini pecah, siapa yang kehilangan air?" dijawab dari trace live | ✅ `aquatwin-network`: cari_fitur, jalankan_trace, buat_schematic |
| F5.3 | Mode cadangan tanpa AI (fixture) | Demo jalan bila AI Assistants tidak tersedia | ⏳ |
| F5.4 | Gladi 3x + video cadangan, lengkapi `docs/DEMO.md` | Demo 6 menit lancar | ⏳ |

## Risiko

- **Lisensi diagram:** operasi Network Diagram butuh user type extension Advanced Editing.
- **Lokasi data:** UN memakai spatial reference 3435 (NAD83 Illinois East, ft). Pastikan data tiger berada di jaringan yang sama dan bisa di-join; jika tidak, halaman Network berdiri sendiri.
- **Token aplikasi vs user:** token aplikasi GIS hanya untuk localhost. Bila trace/diagram menolak token aplikasi, pakai `initAuth({ gisUserLogin: true })` (redirect URI harus terdaftar di app GIS).
- **AI Assistant:** butuh AI Assistants aktif di org tiger, user login, dan web map dengan embeddings untuk data exploration agent.
- **Topologi kotor:** validasi sebelum gladi.
