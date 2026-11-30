# Data

**Schema lengkap** (field, tipe, domain, subtype/asset group, jumlah record): [`docs/SCHEMA.md`](SCHEMA.md) — dibuat otomatis (F0.2). Buat ulang: `npm start` → login GIS + Tiger → console browser `await app.dumpSchema()` (ditulis lewat `POST /api/dev/schema`, hanya localhost), atau `GIS_TOKEN=… TIGER_TOKEN=… node scripts/dump-schema.mjs`. Token aplikasi (client_credentials) tidak bisa membaca layanan privat ini.

Jumlah record (1 Des 2026): UN — Water Device 360, Water Junction 169, Water Line 394, Water Network 11, Structure Boundary 10; Water Assembly, Structure Junction/Line, Dirty Areas dan tabel object = 0. Tiger — LeakEvent 26, PipeFailurePrediction 69, PipeConditionSnapshot 92, EstimateTimeToEvent 92, ConsumptionProfileAverage 144, ConsumptionProfilePoint_2026 1728.

## Utility Network — ArcGIS Enterprise Esri Indonesia (dicek 30 Nov 2026)

- Web map: [UN_GeoInnovation2026 Water Network Trace](https://gis.esriindonesia.co.id/portal/home/item.html?id=feda138855b74b5cbe70bee7773cb0a1) (`feda138855b74b5cbe70bee7773cb0a1`)
- Feature service: https://gis.esriindonesia.co.id/server/rest/services/UN_GeoInnovation2026_WaterNetwork/FeatureServer (item `8beab85d436141b6abcf650bac81358f`)
- Map service item: `83c4a878e3bb4be0befd7bb1579d4591`
- Spatial reference: 102671 / 3435 (NAD83 Illinois East, feet). Branch versioned. MaxRecordCount 2000.

| ID | Layer / tabel |
| --- | --- |
| 0 | Water Device |
| 1 | Water Assembly |
| 2 | Water Junction |
| 3 | Water Line |
| 4 | Water Network |
| 5 | Structure Junction |
| 6 | Structure Line |
| 7 | Structure Boundary |
| 8 | Network Utility Network |
| 9 | Dirty Areas |
| 12 | Structure Junction Object (tabel) |
| 13 | Structure Edge Object (tabel) |
| 14 | Water Junction Object (tabel) |
| 15 | Water Edge Object (tabel) |

**UtilityNetworkServer** (`.../MapServer/UtilityNetworkServer`): trace, async trace, path trace, aggregated geometry, associations, validateNetworkTopology, exportSubnetwork.

**Named trace configurations:**

| Nama | GlobalID |
| --- | --- |
| Isolating Valve | {EA082139-2B5B-4660-AC76-979B41FFA058} |
| Connected | {2DFF980E-837D-4744-9086-C13EBFC71E58} |
| Valve Isolation Impact | {66FE3870-EBA7-48EE-8D12-CB38D3212AED} |

- Konfigurasi app: `app/config.js` → `un.serviceUrl` (lihat README "Mengganti Utility Network").

**NetworkDiagramServer** (`.../NetworkDiagramServer`): template Basic (default), ExpandContainers, CollapseContainers. Operasi: createDiagramFromTraceLocations (11.5+), createDiagramFromFeatures, createDiagramFromCircuitName, findDiagramNames, findDiagramInfos, deleteDiagram. Diagram ditampilkan lewat `diagrams/<nama>/dynamicLayers`.

## ArcGIS Online — tiger.maps.arcgis.com

| Web map | Item | Layer / tabel |
| --- | --- | --- |
| Water Main Leak and Failure Map | `280d26bd0bf04fd4bf8fcda4e61e4fb9` | Leak Event, Water Device, Pipe Failure Prediction, Water Line, Structure Boundary; tabel Estimate Time to Event, Pipe Condition Snapshot |
| Water Consumption Analytics Map | `3b265bf09f8b4d869f43070122c06814` | Annual Water Consumption Clusters and Outliers, Annual Water Consumption Profile, grup Water Utility Network (Water Device, Water Line, Structure Boundary) |

Feature service:
- https://services8.arcgis.com/mpSDBlkEzjS62WgX/arcgis/rest/services/Water_Main_Leak_and_Failure_Map_WFL1/FeatureServer
- https://services8.arcgis.com/mpSDBlkEzjS62WgX/arcgis/rest/services/Water_Consumption_Analytics_Map_WFL1/FeatureServer

Keduanya privat.

**Konsumsi (Water_Consumption_Analytics_Map_WFL1):** layer 0 `ConsumptionProfileAverage_2026_Annual_ClustersOutliers` (144 titik; `SOURCE_ID`, `avg_total_m3`, `COType`, LMi*), layer 3 `ConsumptionProfilePoint_2026` (1728 = 144 meter × 12 bulan; `meter_globalid`, `asset_id`, `dma_id`, `period_id` `YYYY-MM`, `total_m3`, `daily_avg_m3`, `night_avg_m3`, `anomaly_score`, …). SR 3857.

**Join ke Utility Network:** `meter_globalid` = `globalid` Water Device (Service Connection, asset group 12), format lowercase tanpa `{}`; `asset_id` = `assetid` (mis. `Srvc-Cnnctn-8164`). Dipakai UN.3 (`app/impact.js`).

Layer leak (Water_Main_Leak_and_Failure_Map_WFL1): 1 `LeakEvent`, 5 `PipeFailurePrediction`; tabel 3 `PipeConditionSnapshot`, 4 `PipeConditionSnapshot_EstimateTimeToEvent`. Field: lihat `SCHEMA.md`.
