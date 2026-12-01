// Network 2D/3D: arcgis-scene di atas arcgis-map, memakai Map yang SAMA (layer UN + hasil trace, dampak isolasi,
// sorotan schematic ikut tampil di 3D). Basemap bersama → disimpan per mode: basemap khusus 3D (Google Photorealistic)
// tidak bisa digambar MapView, jadi saat kembali ke 2D basemap 2D terakhir dipulihkan.
// Google Photorealistic 3D: basemap portal item ArcGIS Online, dibuka lewat portal tiger. Syarat: user login ke org
// yang punya Google Map Tiles API key di pengaturan organisasi (tidak ada key Google di browser).
// Sample SDK 5.2: basemap-google-photorealistic-3d, views-switch-2d-3d.
const [Basemap, LocalBasemapsSource, reactiveUtils] = await $arcgis.import([
  "@arcgis/core/Basemap.js",
  "@arcgis/core/widgets/BasemapGallery/support/LocalBasemapsSource.js",
  "@arcgis/core/core/reactiveUtils.js",
]);

const GOOGLE_3D = "a9a6b04a8d1a46999ca7eae087388d54"; // Google Photorealistic 3D
const GOOGLE_3D_HYBRID = "545355a020ad4ac9b0f4526d04a2de1a"; // + label jalan/tempat

const googleBasemap = (id, portalUrl) => new Basemap({ portalItem: { id, portal: { url: portalUrl } } });

/** Sumber galeri basemap 3D: basemap tema, citra satelit, Google Photorealistic 3D (+ Hybrid). Dipakai juga Digital Twin. */
export function sceneBasemapSource(portalUrl, basemapId) {
  return new LocalBasemapsSource({
    basemaps: [Basemap.fromId(basemapId), Basemap.fromId("satellite"), googleBasemap(GOOGLE_3D, portalUrl), googleBasemap(GOOGLE_3D_HYBRID, portalUrl)],
  });
}
export const isGoogleBasemap = (b) => [GOOGLE_3D, GOOGLE_3D_HYBRID].includes(b?.portalItem?.id);

/**
 * @param {object} opts
 * @param {(id: string) => HTMLElement} opts.$
 * @param {HTMLElement} opts.mapEl arcgis-map
 * @param {HTMLElement} opts.sceneEl arcgis-scene (hidden)
 * @param {object} opts.webmap Map bersama
 * @param {string} opts.portalUrl portal tiger (org dengan Google Map Tiles API key)
 * @param {() => string} opts.basemap2D basemap default 2D (ikut tema)
 * @param {(text: string) => void} [opts.onCoords]
 */
export function setupViewSwitch({ $, mapEl, sceneEl, webmap, portalUrl, basemap2D, onCoords }) {
  const control = $("view-mode");
  const alertEl = $("view-alert");
  let mode = "2d";
  let last2D = webmap.basemap;
  let last3D = null;
  let sceneReady = null;

  const is3DOnly = isGoogleBasemap;

  function showError(text) {
    alertEl.querySelector("[slot=message]").textContent = text;
    alertEl.open = true;
  }

  // Basemap pilihan user disimpan per mode
  reactiveUtils.watch(
    () => webmap.basemap,
    (b) => {
      if (mode === "2d") last2D = b;
      else last3D = b;
    },
  );

  async function initScene(viewpoint) {
    if (!webmap.ground?.layers?.length) webmap.ground = "world-elevation";
    // Viewpoint awal dipasang sebelum map → SceneView langsung dibuat di lokasi peta 2D (tanpa tampilan globe dulu)
    if (viewpoint) sceneEl.viewpoint = viewpoint.clone();
    sceneEl.map = webmap;
    await sceneEl.viewOnReady();
    const view = sceneEl.view;
    view.on("pointer-move", (evt) => {
      const pt = view.toMap({ x: evt.x, y: evt.y });
      if (pt && onCoords) onCoords(`Lon ${pt.longitude?.toFixed(5)}, Lat ${pt.latitude?.toFixed(5)}`);
    });
    view.on("layerview-create-error", ({ layer, error }) => {
      console.warn("[3d]", layer?.title, error);
      if (is3DOnly(webmap.basemap) && webmap.basemap.baseLayers.includes(layer)) {
        showError(`Google Photorealistic 3D gagal dimuat: ${error?.message ?? error}. Pastikan login Tiger dan organisasi punya Google Map Tiles API key.`);
      }
    });
    // Galeri basemap 3D: basemap 2D saat ini, citra satelit, dan Google Photorealistic
    const gallery = sceneEl.querySelector("arcgis-basemap-gallery");
    if (gallery) gallery.source = sceneBasemapSource(portalUrl, basemap2D());
    return view;
  }

  async function setMode(next) {
    if (next === mode) return;
    const from = mode === "2d" ? mapEl.view : sceneEl.view;
    const viewpoint = from?.viewpoint?.clone();
    const padding = mapEl.view?.padding;
    mode = next;
    if (next === "3d") {
      // Scene disiapkan tak terlihat di bawah peta 2D; baru ditukar setelah kamera di lokasi yang sama
      sceneEl.style.visibility = "hidden";
      sceneEl.hidden = false;
      sceneReady ??= initScene(viewpoint).catch((err) => {
        sceneReady = null;
        throw err;
      });
      let view;
      try {
        view = await sceneReady;
      } catch (err) {
        showError(`Tampilan 3D gagal dimuat: ${err.message}`);
        mode = "2d";
        sceneEl.hidden = true;
        sceneEl.style.visibility = "";
        control.querySelector('[value="2d"]').checked = true;
        return;
      }
      if (last3D) webmap.basemap = last3D;
      if (padding) view.padding = { top: padding.top, right: padding.right, bottom: padding.bottom, left: padding.left };
      if (viewpoint) {
        // Langsung (tanpa animasi) ke lokasi & skala yang sama, kamera sedikit miring
        await view.goTo({ target: viewpoint.targetGeometry, scale: viewpoint.scale, tilt: 55, heading: 0 }, { animate: false }).catch(() => {});
      }
      sceneEl.style.visibility = "";
      mapEl.hidden = true;
    } else {
      if (is3DOnly(webmap.basemap)) webmap.basemap = last2D && !is3DOnly(last2D) ? last2D : basemap2D();
      mapEl.hidden = false;
      sceneEl.hidden = true;
      if (viewpoint) {
        viewpoint.rotation = 0;
        mapEl.view.viewpoint = viewpoint;
      }
    }
  }

  control.addEventListener("calciteSegmentedControlChange", () => setMode(control.value));

  return {
    get mode() {
      return mode;
    },
    setMode,
    /** View yang sedang tampil (MapView atau SceneView) */
    get activeView() {
      return mode === "3d" ? sceneEl.view : mapEl.view;
    },
  };
}
