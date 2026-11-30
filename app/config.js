// Konfigurasi AquaTwin
//
// Ganti Utility Network: cukup ubah `un.serviceUrl` ke FeatureServer Utility Network yang baru.
// Semua yang lain diturunkan otomatis dari service:
//   - layer Utility Network   → controllerDatasetLayers.utilityNetworkLayerId
//   - trace configuration     → UtilityNetwork.queryNamedTraceConfigurations()
//   - layer peta              → semua layer di FeatureServer
//   - UtilityNetworkServer, NetworkDiagramServer → URL service yang sama
//   - portal untuk login      → <server>/rest/info → owningSystemUrl
// Login: client ID OAuth (GIS_CLIENT_ID di .env) harus terdaftar di portal tersebut dengan redirect URL app.
window.APP_CONFIG = {
  // Portal default (AI Assistant & data tiger)
  portalUrl: "https://tiger.maps.arcgis.com",

  un: {
    // WAJIB — FeatureServer Utility Network (tanpa nomor layer)
    serviceUrl: "https://gis.esriindonesia.co.id/server/rest/services/UN_GeoInnovation2026_WaterNetwork/FeatureServer",

    // Opsional — web map di portal service. Bila diisi, layer & simbologi diambil dari web map;
    // bila null, layer dibuat langsung dari service di atas basemap.
    webMapId: null, // contoh: "feda138855b74b5cbe70bee7773cb0a1" (UN_GeoInnovation2026 Water Network Trace)
    basemap: "gray-vector", // mode terang
    basemapDark: "dark-gray-vector", // mode gelap
    hiddenLayers: ["Dirty Areas"], // judul layer yang disembunyikan saat dimuat dari service

    // Pemetaan nama di jaringan Anda (dipakai blok "Dampak isolasi"). Nama tidak peka huruf besar/kecil.
    isolation: {
      isolatingTraceConfig: "Isolating Valve", // trace → valve yang harus ditutup
      impactTraceConfig: "Valve Isolation Impact", // trace → fitur di dalam area terisolasi
      valveAssetGroups: ["System Valve"],
      customerAssetGroups: ["Service Connection"],
    },

    // Schematic (Network Diagram)
    diagram: {
      defaultTemplate: "ExpandContainers",
      // Warna edge per asset group; asset group lain mendapat warna otomatis
      edgeColors: { "Water Main": "#34ac46", Service: "#f5821f" },
    },
  },

  // Data analitik di ArcGIS Online (tiger)
  tiger: {
    leakWebMapId: "280d26bd0bf04fd4bf8fcda4e61e4fb9",
    // Command Center (F3.1): layer analitik kebocoran & konsumsi
    leak: {
      serviceUrl: "https://services8.arcgis.com/mpSDBlkEzjS62WgX/arcgis/rest/services/Water_Main_Leak_and_Failure_Map_WFL1/FeatureServer",
      leakEvent: 1, // LeakEvent (titik)
      conditionSnapshot: 3, // PipeConditionSnapshot (tabel: material, panjang, asset_type)
      failurePrediction: 5, // PipeFailurePrediction (garis: pred_time_years, risk_horizon)
    },
    consumptionClustersUrl: "https://services8.arcgis.com/mpSDBlkEzjS62WgX/arcgis/rest/services/Water_Consumption_Analytics_Map_WFL1/FeatureServer/0",
    consumptionWebMapId: "3b265bf09f8b4d869f43070122c06814",
    // Konsumsi pelanggan (opsional; null = KPI konsumsi tidak ditampilkan).
    // joinField berisi GlobalID Water Device UN (lowercase, tanpa kurung kurawal).
    consumption: {
      layerUrl: "https://services8.arcgis.com/mpSDBlkEzjS62WgX/arcgis/rest/services/Water_Consumption_Analytics_Map_WFL1/FeatureServer/3",
      joinField: "meter_globalid",
      valueField: "total_m3",
    },
  },
};
