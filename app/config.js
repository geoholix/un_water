// Konfigurasi AquaTwin — Utility Network GeoInnovation 2026
window.APP_CONFIG = {
  // Portal default (AI Assistant & data tiger)
  portalUrl: "https://tiger.maps.arcgis.com",

  // Utility Network di ArcGIS Enterprise Esri Indonesia
  gis: {
    portalUrl: "https://gis.esriindonesia.co.id/portal",
    unWebMapId: "feda138855b74b5cbe70bee7773cb0a1", // UN_GeoInnovation2026 Water Network Trace
    unServiceItemId: "8beab85d436141b6abcf650bac81358f",
    unFeatureServer: "https://gis.esriindonesia.co.id/server/rest/services/UN_GeoInnovation2026_WaterNetwork/FeatureServer",
    unServer: "https://gis.esriindonesia.co.id/server/rest/services/UN_GeoInnovation2026_WaterNetwork/UtilityNetworkServer",
    diagramServer: "https://gis.esriindonesia.co.id/server/rest/services/UN_GeoInnovation2026_WaterNetwork/NetworkDiagramServer",
  },

  // Data analitik di ArcGIS Online (tiger)
  tiger: {
    leakWebMapId: "280d26bd0bf04fd4bf8fcda4e61e4fb9",
    consumptionWebMapId: "3b265bf09f8b4d869f43070122c06814",
    // Profil konsumsi bulanan per meter 2026 (meter_globalid = globalid Water Device UN)
    consumptionLayerUrl: "https://services8.arcgis.com/mpSDBlkEzjS62WgX/arcgis/rest/services/Water_Consumption_Analytics_Map_WFL1/FeatureServer/3",
  },
};
