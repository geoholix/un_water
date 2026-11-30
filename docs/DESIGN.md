# AquaTwin — Desain Aplikasi

AquaTwin menjawab pertanyaan harian utilitas air: pipa mana yang gagal berikutnya, siapa yang terdampak, dan apa yang diperbaiki lebih dulu. Data leak memberi *likelihood*; data konsumsi memberi *consequence*; Utility Network memberi konektivitas (trace dan schematic).

Mockup 3 layar: https://claude.ai/artifact/M6tXENavzwpiZfREXEVVec (Command Center, Digital Twin, Analytics). Halaman Network (UN) ditambahkan sesudahnya.

## Halaman

| Halaman | Pertanyaan | Komponen utama |
| --- | --- | --- |
| Command Center | Bagaimana kondisi jaringan sekarang? | KPI, grafik, peta risiko, top 20 segmen |
| Network | Apa yang terhubung, valve mana yang ditutup? | Peta UN 2D, panel trace, schematic diagram |
| Digital Twin | Di mana di bawah tanah? | SceneView bawah tanah, pipe passport, time slider, what-if 3D |
| Analytics | Mengapa gagal, apa yang diperbaiki dulu? | Risk matrix, survival, emerging hot spot, anomali konsumsi, capital plan |
| Ask AquaTwin (panel kanan, semua halaman) | Tanya jaringan dengan bahasa natural | `arcgis-assistant` + custom agent |

## Arsitektur

```
Browser (app/)
  index.html (Calcite shell)
   ├─ arcgis-map / arcgis-scene ── web map UN (portal GIS) + layer tiger
   ├─ panel trace ──────────────── UtilityNetwork (SDK) → UtilityNetworkServer/trace
   ├─ panel schematic ──────────── NetworkDiagramServer/createDiagramFromTraceLocations
   └─ arcgis-assistant ─────────── AI Assistants ArcGIS Online (tiger)
         ├─ navigation / data exploration / help agent
         └─ custom SkillAgent: trace_network, create_schematic
server.mjs (localhost:8090)
   ├─ file statis app/
   ├─ /api/auth-config  (client ID publik)
   └─ /api/gis-token    (token aplikasi portal GIS; secret hanya di .env)
ArcGIS Pro / notebook → Risk Score, hot spot, survival → dipublish ke layer
```

## Interaksi kunci

- **Trace:** klik pipa/device → titik awal; tambah barrier; pilih Isolating Valve / Connected / Valve Isolation Impact; hasil disorot di peta dan dikelompokkan per asset group.
- **Schematic:** dari lokasi trace yang sama → diagram sementara di panel; klik elemen diagram menyorot fitur di peta.
- **What-if:** Valve Isolation Impact → jumlah valve, pelanggan terdampak, konsumsi tahunan (join ke Annual Water Consumption Profile).
- **Pipe passport:** kondisi, umur, material, prediksi waktu ke kegagalan, riwayat kebocoran.

## Contoh prompt Ask AquaTwin

- "Transmission main mana yang paling mungkin gagal dalam 12 bulan?"
- "Jika pipa ini pecah, berapa pelanggan kehilangan air dan berapa kebutuhan hariannya?"
- "Tampilkan outlier konsumsi dalam 200 m dari kebocoran 6 bulan terakhir."
- "Buat schematic diagram dari hasil trace ini."

Aturan: angka di jawaban hanya dari hasil query/trace; agent tidak mengedit data; work order berupa draft yang dikonfirmasi user.

## Gaya

Warna Esri Indonesia di atas Calcite: brand `#0079c2` (hover `#00619b`, press `#004575`), aksen hijau `#34ac46`, garis gradasi hijau→biru di bawah header, sudut kotak. Warna data: lime `#83a338` rendah, kuning `#edd317` sedang, oranye `#da4d1e` tinggi, ungu `#6b1978` sangat tinggi.
