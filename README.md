# AquaTwin — Water Network Intelligence (GeoInnovation 2026)

Web app ArcGIS Maps SDK for JavaScript 5.2 + Calcite: Utility Network trace, schematic diagram, digital twin, dan AI Assistant ArcGIS Online.

## Menjalankan

```bash
cp .env.example .env   # isi client ID / secret
npm start              # http://localhost:8090
```

Redirect URI `http://localhost:8090` harus terdaftar di aplikasi OAuth tiger (ArcGIS Online) dan, bila login user dipakai, di portal Enterprise.

## Mengganti Utility Network

Cukup ubah `un.serviceUrl` di `app/config.js` ke FeatureServer Utility Network yang baru:

```js
un: {
  serviceUrl: "https://<server>/server/rest/services/<NamaService>/FeatureServer",
  webMapId: null,   // opsional: web map di portal yang sama (layer & simbologi dari web map)
  ...
}
```

Diturunkan otomatis dari service: layer Utility Network (`controllerDatasetLayers`), semua layer peta,
named trace configuration, `UtilityNetworkServer`, `NetworkDiagramServer`, dan portal untuk login
(`<server>/rest/info` → `owningSystemUrl`).

Sesuaikan juga bila data berbeda (semua opsional, ada nilai default):

| Kunci di `config.js` | Isi |
| --- | --- |
| `un.isolation.isolatingTraceConfig` / `impactTraceConfig` | Nama named trace configuration untuk valve yang ditutup / area terisolasi |
| `un.isolation.valveAssetGroups` / `customerAssetGroups` | Nama asset group valve dan pelanggan |
| `un.diagram.defaultTemplate`, `un.diagram.edgeColors` | Template diagram default, warna garis per asset group |
| `un.hiddenLayers`, `un.basemap` | Layer yang disembunyikan, basemap (mode tanpa web map) |
| `tiger.consumption` | Layer konsumsi + field join (`null` = KPI konsumsi tidak ditampilkan) |

Bila service ada di portal lain: daftarkan aplikasi OAuth di portal itu (redirect `http://localhost:8090/`)
dan isi `GIS_CLIENT_ID` di `.env`. Service harus federated ke portal tersebut.

## Struktur

- `server.mjs` — server statis + token aplikasi portal Enterprise (secret hanya di server)
- `app/` — halaman, `config.js` (URL service & pemetaan nama), `un-source.js` (memuat UN dari URL service),
  `auth.js` (login dua portal), `trace.js`, `impact.js`, `schematic.js`
- `docs/` — rencana dan handoff
