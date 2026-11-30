// Pembuatan layer dari definisi di config.js (boilerplate economicimpact).
// Dipakai halaman-halaman app agar simbologi, popup dan visibilitas layer konsisten.
const [Layer, FeatureLayer, MapImageLayer, ImageryLayer, ImageryTileLayer, VectorTileLayer, GeoJSONLayer, CSVLayer, SceneLayer] =
  await $arcgis.import([
    "@arcgis/core/layers/Layer.js",
    "@arcgis/core/layers/FeatureLayer.js",
    "@arcgis/core/layers/MapImageLayer.js",
    "@arcgis/core/layers/ImageryLayer.js",
    "@arcgis/core/layers/ImageryTileLayer.js",
    "@arcgis/core/layers/VectorTileLayer.js",
    "@arcgis/core/layers/GeoJSONLayer.js",
    "@arcgis/core/layers/CSVLayer.js",
    "@arcgis/core/layers/SceneLayer.js",
  ]);

const LAYER_CLASSES = {
  feature: FeatureLayer,
  "map-image": MapImageLayer,
  imagery: ImageryLayer,
  "imagery-tile": ImageryTileLayer,
  "vector-tile": VectorTileLayer,
  geojson: GeoJSONLayer,
  csv: CSVLayer,
  scene: SceneLayer,
};

export async function createLayer(def) {
  const { type, portalItemId, url, ...rest } = def;
  // Label disembunyikan secara default agar peta tidak penuh; set labelsVisible: true per layer di config.js untuk menampilkannya
  const props = { labelsVisible: false, ...rest };
  try {
    if (portalItemId) {
      const layer = await Layer.fromPortalItem({ portalItem: { id: portalItemId } });
      Object.assign(layer, props);
      return layer;
    }
    const LayerClass = LAYER_CLASSES[type];
    if (!LayerClass) throw new Error(`Tipe layer tidak dikenal: ${type}`);
    return new LayerClass({ url, ...props });
  } catch (err) {
    console.warn(`Layer "${def.title ?? url ?? portalItemId}" gagal dimuat:`, err);
    return null;
  }
}

export const createLayers = async (defs) => (await Promise.all(defs.map(createLayer))).filter(Boolean);
