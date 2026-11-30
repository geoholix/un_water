# AquaTwin — Water Network Intelligence (GeoInnovation 2026)

Web app ArcGIS Maps SDK for JavaScript 5.2 + Calcite: Utility Network trace, schematic diagram, digital twin, dan AI Assistant ArcGIS Online.

## Menjalankan

```bash
cp .env.example .env   # isi client ID / secret
npm start              # http://localhost:5173
```

Redirect URI `http://localhost:5173` harus terdaftar di aplikasi OAuth tiger (ArcGIS Online) dan, bila login user dipakai, di portal Enterprise.

## Struktur

- `server.mjs` — server statis + token aplikasi portal Enterprise (secret hanya di server)
- `app/` — halaman, `config.js` (item & URL service), `auth.js` (login dua portal), `layers.js`
- `docs/` — rencana dan handoff
