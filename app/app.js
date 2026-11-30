// AquaTwin — halaman Network: peta Utility Network (ArcGIS Enterprise) + trace + schematic + AI Assistant
const CONFIG = window.APP_CONFIG;

const [esriConfig, WebMap, Portal] = await $arcgis.import([
  "@arcgis/core/config.js",
  "@arcgis/core/WebMap.js",
  "@arcgis/core/portal/Portal.js",
]);
esriConfig.portalUrl = CONFIG.portalUrl;

const $ = (id) => document.getElementById(id);
const setStatus = (kind, text) => {
  const n = $("un-status");
  n.kind = kind;
  n.querySelector("[slot=message]").textContent = text;
};

// --- Login: tiger (user) + login OAuth user portal GIS ---
// Token aplikasi GIS ditolak portal ("Invalid Referer", lihat docs/HANDOFF.md) → login user, seperti fallback economicimpact.
const { initAuth } = await import("./auth.js");
const auth = await initAuth({ gisServiceUrls: [CONFIG.gis.unFeatureServer], gisUserLogin: true });
$("auth-label").textContent = `Tiger: ${auth.tigerSignedIn ? "login" : "belum login"} · GIS: ${auth.gis ? auth.gisMode : "gagal"}`;

// --- Web map UN dari portal Enterprise ---
const mapEl = $("un-map");
const gisPortal = new Portal({ url: CONFIG.gis.portalUrl });
const webmap = new WebMap({ portalItem: { id: CONFIG.gis.unWebMapId, portal: gisPortal } });
mapEl.map = webmap;
await mapEl.viewOnReady();
// Shell memakai content-behind → geser pusat peta agar jaringan tidak tertutup panel trace
mapEl.view.padding = { ...mapEl.view.padding, left: $("trace-panel").offsetWidth };

mapEl.view.on("pointer-move", (evt) => {
  const pt = mapEl.view.toMap({ x: evt.x, y: evt.y });
  if (pt) $("coords").textContent = `Lon ${pt.longitude?.toFixed(5)}, Lat ${pt.latitude?.toFixed(5)}`;
});

// --- Utility Network: muat dan tampilkan named trace configuration ---
try {
  await webmap.load();
  const un = webmap.utilityNetworks?.at(0);
  if (!un) throw new Error("Web map tidak berisi Utility Network (cek item & sharing trace configuration).");
  await un.load();
  const configs = un.sharedNamedTraceConfigurations ?? [];
  const list = $("trace-configs");
  for (const c of configs) {
    const item = document.createElement("calcite-list-item");
    item.label = c.title;
    item.description = c.traceType ?? "";
    item.value = c.globalId;
    list.appendChild(item);
  }
  setStatus("success", `Terhubung. ${configs.length} trace configuration tersedia.`);
  window.app = { mapEl, webmap, un, configs };
  // UN.2 — panel trace
  const { setupTrace } = await import("./trace.js");
  const { setupImpact } = await import("./impact.js");
  const [IdentityManager] = await $arcgis.import(["@arcgis/core/identity/IdentityManager.js"]);
  const tiger = {
    portalUrl: CONFIG.portalUrl,
    consumptionLayerUrl: CONFIG.tiger.consumptionLayerUrl,
    signedIn: () => !!IdentityManager.findCredential(`${CONFIG.portalUrl}/sharing`),
  };
  let impact, schematic;
  const onResult = (t) => {
    impact?.update(t);
    schematic?.update(t);
  };
  window.app.trace = setupTrace({ mapEl, webmap, un, configs, $, setStatus, onResult });
  // UN.3 — dampak isolasi (valve ditutup, pelanggan terdampak, konsumsi tiger)
  impact = setupImpact({ mapEl, webmap, un, configs, $, trace: window.app.trace, tiger });
  // UN.4 — schematic diagram dari trace terakhir (NetworkDiagramServer REST)
  const { setupSchematic } = await import("./schematic.js");
  schematic = setupSchematic({ mapEl, webmap, un, $, trace: window.app.trace, diagramServer: CONFIG.gis.diagramServer });
  window.app.schematic = schematic;
} catch (err) {
  console.error("[un]", err);
  setStatus("danger", `Utility Network gagal dimuat: ${err.message}`);
}

// --- Panel AI Assistant (isi di tahap 4) ---
$("toggle-assistant").addEventListener("click", () => {
  const p = $("assistant-panel");
  p.collapsed = !p.collapsed;
});
