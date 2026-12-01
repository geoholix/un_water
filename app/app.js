// AquaTwin — halaman Network: peta Utility Network (ArcGIS Enterprise) + trace + schematic + AI Assistant
// Sumber Utility Network dikonfigurasi di config.js (un.webMapId atau un.serviceUrl); lihat app/un-source.js.
const CONFIG = window.APP_CONFIG;

// --- Layar loading: diatur shell.js (satu layar loading untuk semua halaman) ---
import { loaderText as pageLoaderText, pageReady, isActive, whenActive } from "./pages.js";
const loaderText = (text) => pageLoaderText("network", text);
const showApp = () => pageReady("network");

const [esriConfig] = await $arcgis.import(["@arcgis/core/config.js"]);
esriConfig.portalUrl = CONFIG.portalUrl;

const $ = (id) => document.getElementById(id);
const setStatus = (kind, text) => {
  const n = $("un-status");
  n.kind = kind;
  n.querySelector("[slot=message]").textContent = text;
};

// Tema light/dark: tombol di header (kelas awal sudah dipasang skrip inline di index.html)
const { getTheme, onThemeChange } = await import("./theme.js");
const basemapFor = (theme) => (theme === "dark" ? CONFIG.un?.basemapDark ?? "dark-gray-vector" : CONFIG.un?.basemap ?? "gray-vector");

const { normalizeServiceUrl, resolveServiceUrl, resolvePortalUrl, loadNetwork, queryNetworkExtent } = await import("./un-source.js");
const mapEl = $("un-map");

try {
  // un.serviceUrl opsional: bila kosong, URL service dibaca dari web map setelah login
  const configuredUrl = CONFIG.un?.serviceUrl ? normalizeServiceUrl(CONFIG.un.serviceUrl) : null;

  // --- Login: tiger (user) + login OAuth user di portal pemilik service UN / web map ---
  // Token aplikasi GIS ditolak portal ("Invalid Referer", lihat docs/HANDOFF.md) → login user.
  loaderText("Menghubungkan ke portal…");
  const gisPortalUrl = CONFIG.un?.portalUrl?.replace(/\/+$/, "") ?? (configuredUrl ? await resolvePortalUrl(configuredUrl) : null);
  const { initAuth } = await import("./auth.js");
  // Dimuat di latar (tab lain aktif): jangan redirect login; tunggu sampai tab Network dibuka
  const authOpts = { gisServiceUrls: configuredUrl ? [configuredUrl] : [], gisUserLogin: true, gisPortalUrl };
  let auth = await initAuth({ ...authOpts, interactive: isActive("network") });
  if (!auth.gis) {
    await whenActive("network");
    auth = await initAuth(authOpts);
  }
  $("auth-label").textContent = `Tiger: ${auth.tigerSignedIn ? "login" : "belum login"} · GIS: ${auth.gis ? auth.gisMode : "gagal"}`;

  // --- Utility Network dari service (atau web map opsional) ---
  loaderText("Memuat Utility Network…");
  const portalUrl = gisPortalUrl ?? auth.gisPortalUrl;
  const serviceUrl = await resolveServiceUrl({ serviceUrl: configuredUrl, webMapId: CONFIG.un.webMapId, portalUrl });
  const net = await loadNetwork({
    serviceUrl,
    webMapId: CONFIG.un.webMapId,
    portalUrl,
    basemap: basemapFor(getTheme()),
    hiddenLayers: CONFIG.un.hiddenLayers,
  });
  const { map: webmap, un, configs } = net;
  $("trace-panel").querySelector("calcite-panel").description = net.title;

  loaderText("Menyiapkan peta…");
  mapEl.map = webmap;
  // Mode service: basemap ikut tema, selama basemap masih salah satu default tema (light/dark).
  // Basemap yang dipilih user lewat galeri tidak ditimpa. Mode web map: basemap dari web map tidak diubah.
  if (!CONFIG.un.webMapId) {
    const themeBasemaps = new Set([basemapFor("light"), basemapFor("dark")]);
    onThemeChange((t) => {
      if (!webmap.basemap || themeBasemaps.has(webmap.basemap.id)) webmap.basemap = basemapFor(t);
    });
  }
  // Mode gelap: simbologi jaringan (garis hitam) tenggelam di basemap gelap → glow terang di layer UN
  const NETWORK_GLOW = "drop-shadow(0px, 0px, 1.5px, #ffffff) drop-shadow(0px, 0px, 3px, #4fa8e0)";
  const applyNetworkGlow = (t) =>
    webmap.allLayers.forEach((l) => {
      if ((l.type === "feature" || l.type === "subtype-group") && un.isUtilityLayer(l)) l.effect = t === "dark" ? NETWORK_GLOW : null;
    });
  applyNetworkGlow(getTheme());
  onThemeChange(applyNetworkGlow);
  await mapEl.viewOnReady();
  // Shell memakai content-behind → geser pusat peta agar jaringan tidak tertutup panel trace
  // Panel baru punya lebar saat tab Network aktif (dimuat di latar → lebar 0) → ulangi saat tab dibuka
  const applyLeftPadding = () => {
    const w = $("trace-panel").offsetWidth;
    if (!w) return;
    const { top, right, bottom } = mapEl.view.padding; // padding adalah Accessor: salin properti satu per satu
    mapEl.view.padding = { top, right, bottom, left: w };
  };
  applyLeftPadding();
  window.addEventListener("aquatwin:page", (e) => e.detail === "network" && requestAnimationFrame(applyLeftPadding));
  if (!CONFIG.un.webMapId) {
    const extent = await queryNetworkExtent(webmap, un, mapEl.view.spatialReference);
    if (extent) await mapEl.view.goTo(extent.expand(1.1), { animate: false }).catch(() => {});
  }
  // Tunggu layer jaringan selesai digambar agar peta tidak tampil kosong (maks. 15 detik)
  loaderText("Menggambar jaringan…");
  const [reactiveUtils] = await $arcgis.import(["@arcgis/core/core/reactiveUtils.js"]);
  await Promise.race([reactiveUtils.whenOnce(() => !mapEl.view.updating), new Promise((r) => setTimeout(r, 15_000))]);
  showApp();
  mapEl.view.on("pointer-move", (evt) => {
    const pt = mapEl.view.toMap({ x: evt.x, y: evt.y });
    if (pt) $("coords").textContent = `Lon ${pt.longitude?.toFixed(5)}, Lat ${pt.latitude?.toFixed(5)}`;
  });
  // Tampilan 2D/3D + basemap Google Photorealistic 3D (view3d.js)
  const { setupViewSwitch } = await import("./view3d.js");
  const viewSwitch = setupViewSwitch({
    $,
    mapEl,
    sceneEl: $("un-scene"),
    webmap,
    portalUrl: CONFIG.portalUrl,
    basemap2D: () => basemapFor(getTheme()),
    onCoords: (text) => ($("coords").textContent = text),
  });

  // --- Named trace configuration ---
  const list = $("trace-configs");
  for (const c of configs) {
    const item = document.createElement("calcite-list-item");
    item.label = c.title;
    item.description = c.traceType ?? "";
    item.value = c.globalId;
    list.appendChild(item);
  }
  setStatus(configs.length ? "success" : "warning", `Terhubung ke ${net.title}. ${configs.length} trace configuration tersedia.`);
  window.app = { mapEl, webmap, un, configs, net, viewSwitch };

  // F0.2 — dump schema (console: `await app.dumpSchema()`) → docs/SCHEMA.md lewat server lokal
  window.app.dumpSchema = async () => {
    const [esriRequest] = await $arcgis.import(["@arcgis/core/request.js"]);
    const { buildSchemaMarkdown, DEFAULT_SERVICES } = await import("./tools/schema-dump.js");
    const services = DEFAULT_SERVICES.map((s, i) => (i === 0 ? { ...s, url: net.serviceUrl } : s));
    const request = async (url, query) => (await esriRequest(url, { query: { f: "json", ...query }, responseType: "json" })).data;
    const md = await buildSchemaMarkdown({ request, services, log: console.log });
    const r = await fetch("/api/dev/schema", { method: "POST", headers: { "Content-Type": "text/markdown", "X-AquaTwin-Dev": "1" }, body: md });
    return { ...(await r.json()), layers: (md.match(/^### /gm) || []).length };
  };

  // UN.2 — panel trace
  const { setupTrace } = await import("./trace.js");
  const { setupImpact } = await import("./impact.js");
  const [IdentityManager] = await $arcgis.import(["@arcgis/core/identity/IdentityManager.js"]);
  const tiger = {
    portalUrl: CONFIG.portalUrl,
    consumption: CONFIG.tiger?.consumption ?? null,
    signedIn: () => !!IdentityManager.findCredential(`${CONFIG.portalUrl}/sharing`),
  };
  let impact, schematic;
  // Promise: agent menunggu dampak isolasi selesai sebelum menjawab
  const onResult = (t) => Promise.all([impact?.update(t), schematic?.update(t)]);
  window.app.trace = setupTrace({ mapEl, webmap, un, configs, $, setStatus, onResult });
  // UN.3 — dampak isolasi (valve ditutup, pelanggan terdampak, konsumsi tiger)
  impact = setupImpact({ mapEl, webmap, un, configs, $, trace: window.app.trace, tiger, options: CONFIG.un.isolation ?? {} });
  // UN.4 — schematic diagram dari trace terakhir (NetworkDiagramServer REST)
  const { setupSchematic } = await import("./schematic.js");
  schematic = setupSchematic({ mapEl, webmap, un, $, trace: window.app.trace, diagramServer: net.diagramServerUrl, options: CONFIG.un.diagram ?? {} });
  window.app.schematic = schematic;
} catch (err) {
  console.error("[un]", err);
  setStatus("danger", `Utility Network gagal dimuat: ${err.message}`);
  showApp(); // tampilkan pesan error di panel
}

// --- F5.1 Panel AI Assistant (Ask AquaTwin) — setelah initAuth agar OAuth tiger sudah terdaftar ---
// Custom agent AquaTwin Network (F5.2): butuh Utility Network yang sudah dimuat
const { setupAssistant } = await import("./assistant.js");
let agent = null, agentId = null, followUps = null;
if (window.app?.trace) {
  try {
    const mod = await import("./un-agent.js");
    agent = await mod.buildAgent(window.app, { isolation: CONFIG.un?.isolation });
    agentId = mod.AGENT_ID;
    followUps = () => mod.followUpPrompts(window.app.agentContext);
  } catch (err) {
    console.error("[assistant] agent gagal dibuat", err);
  }
}
const assistant = setupAssistant({ $, tigerPortalUrl: CONFIG.portalUrl, agent, agentId, mapEl, followUps });
if (window.app) window.app.assistant = assistant;
