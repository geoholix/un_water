// Konfigurasi AquaTwin
//
// Ganti Utility Network: cukup ubah `un.webMapId` ke web map (di portal Enterprise) yang berisi Utility Network.
// Semua yang lain diturunkan otomatis:
//   - FeatureServer UN        → utilityNetworks[].url di web map (atau `un.serviceUrl` bila diisi)
//   - layer & simbologi peta  → dari web map
//   - trace configuration     → yang di-share ke web map, atau UtilityNetwork.queryNamedTraceConfigurations()
//   - UtilityNetworkServer, NetworkDiagramServer → URL service yang sama
// Login: client ID OAuth (GIS_CLIENT_ID di .env) harus terdaftar di `un.portalUrl` dengan redirect URL app.
window.APP_CONFIG = {
  // Portal default (AI Assistant & data tiger)
  portalUrl: "https://tiger.maps.arcgis.com",

  un: {
    // Portal Enterprise pemilik web map (default: GIS_PORTAL_URL di .env)
    portalUrl: "https://gis.esriindonesia.co.id/portal",
    // Web map berisi Utility Network. Layer, simbologi, basemap & extent diambil dari web map.
    webMapId: "86a80e16eccd40beb399526e57440804",

    // Opsional — FeatureServer Utility Network (tanpa nomor layer). null = dibaca dari web map.
    // Tanpa web map (webMapId: null), layer dibuat langsung dari service ini di atas basemap.
    serviceUrl: null,
    // serviceUrl: "https://gis.esriindonesia.co.id/server/rest/services/Water_Utility_Network/FeatureServer",
    // serviceUrl: "https://gis.esriindonesia.co.id/server/rest/services/UN_GeoInnovation2026_WaterNetwork/FeatureServer",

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
