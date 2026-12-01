// AquaTwin — Digital Twin (F3.2): SceneView bawah tanah. Pipa Utility Network (Enterprise) digambar sebagai tabung 3D
// di bawah ground, diwarnai risiko dari Pipe Failure Prediction (tiger, join asset_globalid = globalid Water Line).
// Ground bisa dibuat transparan dan kamera boleh turun ke bawah ground. Bila Utility Network tidak terjangkau (VM mati),
// pipa diambil dari layer Pipe Failure Prediction tiger saja (69 segmen berprediksi).
const CONFIG = window.APP_CONFIG;
const T = CONFIG.tiger;
const $ = (id) => document.getElementById(id);

const [esriConfig, ArcGISMap, FeatureLayer, Point, Camera, Viewpoint, reactiveUtils] = await $arcgis.import([
  "@arcgis/core/config.js",
  "@arcgis/core/Map.js",
  "@arcgis/core/layers/FeatureLayer.js",
  "@arcgis/core/geometry/Point.js",
  "@arcgis/core/Camera.js",
  "@arcgis/core/Viewpoint.js",
  "@arcgis/core/core/reactiveUtils.js",
]);
esriConfig.portalUrl = CONFIG.portalUrl;

const { getTheme, onThemeChange } = await import("./theme.js");
import { loaderText as pageLoaderText, pageReady, isActive, whenActive } from "./pages.js";
const loaderText = (text) => pageLoaderText("twin", text);
const { normalizeServiceUrl, resolveServiceUrl, resolvePortalUrl } = await import("./un-source.js");
const { sceneBasemapSource } = await import("./view3d.js");

const status = (kind, text) => {
  const n = $("twin-status");
  n.kind = kind;
  n.querySelector("[slot=message]").textContent = text;
};

// --- Konstanta ---
// Warna risiko sama dengan Command Center (DESIGN.md)
const RISK = {
  1: { label: "Sangat tinggi", horizon: "< 1 tahun", color: "#6b1978" },
  2: { label: "Tinggi", horizon: "1–3 tahun", color: "#da4d1e" },
  3: { label: "Sedang", horizon: "3–5 tahun", color: "#edd317" },
  4: { label: "Rendah", horizon: "> 5 tahun", color: "#83a338" },
};
const NO_RISK = "#9aa4ad";
const DEPTH_MAIN = -2; // m di bawah ground
const DEPTH_SERVICE = -1.2;
const guid = (g) => (g ? String(g).replace(/[{}]/g, "").toLowerCase() : null);

// Simbol 3D (ukuran dalam meter; dibesarkan agar terlihat dari ketinggian kota)
const tube = (color, width) => ({
  type: "line-3d",
  symbolLayers: [{ type: "path", profile: "circle", width, height: width, material: { color }, cap: "round", join: "round" }],
});
const object3d = (primitive, color, size, height = size) => ({
  type: "point-3d",
  symbolLayers: [{ type: "object", resource: { primitive }, material: { color }, width: size, depth: size, height, anchor: primitive === "cylinder" ? "bottom" : "center" }],
});
// Ketinggian relatif ground, z fitur diabaikan (data UN 2D)
const below = (offset) => ({ mode: "relative-to-ground", offset, featureExpressionInfo: { expression: "0" } });

// --- Login: tiger (risiko, kebocoran) + portal pemilik service UN ---
// un.serviceUrl opsional: bila kosong, URL service dibaca dari web map un.webMapId setelah login
const configuredUrl = CONFIG.un?.serviceUrl ? normalizeServiceUrl(CONFIG.un.serviceUrl) : null;
let serviceUrl = configuredUrl;
const { initAuth } = await import("./auth.js");
let auth = { tigerSignedIn: false, gis: false };
loaderText("Menghubungkan ke portal…");
try {
  const gisPortalUrl = CONFIG.un?.portalUrl?.replace(/\/+$/, "") ?? (configuredUrl ? await resolvePortalUrl(configuredUrl).catch(() => null) : null);
  const authOpts = { gisServiceUrls: configuredUrl ? [configuredUrl] : [], gisUserLogin: true, gisPortalUrl, requireTigerSignIn: true };
  // Dimuat di latar: tanpa redirect login sampai tab Digital Twin dibuka
  auth = await initAuth({ ...authOpts, interactive: isActive("twin") });
  if (!auth.tigerSignedIn || !auth.gis) {
    await whenActive("twin");
    auth = await initAuth(authOpts);
  }
  if (auth.gis && !serviceUrl) serviceUrl = await resolveServiceUrl({ webMapId: CONFIG.un?.webMapId, portalUrl: gisPortalUrl ?? auth.gisPortalUrl });
} catch (err) {
  console.warn("[twin] login", err);
}
if (!serviceUrl) auth.gis = false; // tanpa URL service → pipa dari tiger saja
loaderText("Memuat pipa dan risiko…");
$("twin-auth-label").textContent = `Tiger: ${auth.tigerSignedIn ? "login" : "belum login"} · GIS: ${auth.gis ? "login" : "tidak tersedia"}`;

// --- Risiko per pipa (prediksi terbaru per asset_globalid) ---
const leakUrl = (id) => `${T.leak.serviceUrl.replace(/\/$/, "")}/${id}`;
const predictionLayer = new FeatureLayer({ url: leakUrl(T.leak.failurePrediction), title: "Prediksi kegagalan pipa", outFields: ["*"] });
const riskByGid = new Map();
try {
  const { features } = await predictionLayer.queryFeatures({ where: "1=1", outFields: ["asset_globalid", "risk_horizon", "analysis_date"], returnGeometry: false });
  const latest = new Map();
  for (const { attributes: a } of features) {
    const k = guid(a.asset_globalid);
    if (k && a.risk_horizon && (!latest.has(k) || (a.analysis_date ?? 0) > (latest.get(k).analysis_date ?? 0))) latest.set(k, a);
  }
  for (const [k, a] of latest) riskByGid.set(k, a.risk_horizon);
} catch (err) {
  console.warn("[twin] prediksi", err);
}

/** Renderer tabung per risiko. Arcade mencari risiko per GlobalID (kamus disisipkan; ±70 entri). */
function riskRenderer(width, { field = null } = {}) {
  const dict = [...riskByGid].map(([k, v]) => `"${k}": ${v}`).join(", ");
  return {
    type: "unique-value",
    ...(field
      ? { field }
      : {
          valueExpression: `var r = { ${dict} }; var k = Lower(Replace(Replace($feature.globalid, "{", ""), "}", "")); return IIf(HasKey(r, k), Text(r[k]), "0");`,
          valueExpressionTitle: "Risiko",
        }),
    uniqueValueInfos: Object.entries(RISK).map(([v, r]) => ({ value: field ? Number(v) : v, label: `${r.label} (${r.horizon})`, symbol: tube(r.color, width) })),
    defaultSymbol: tube(NO_RISK, width * 0.8),
    defaultLabel: "Tanpa prediksi",
  };
}

const riskExpr = `var r = ${JSON.stringify(Object.fromEntries(Object.entries(RISK).map(([k, v]) => [k, `${v.label} (${v.horizon})`])))};`;

// --- Layer ---
const layers = [];
let pipeLayer = null;
let usingUN = false;
if (auth.gis) {
  const unLayer = (id, props) => new FeatureLayer({ url: `${serviceUrl}/${id}`, outFields: ["*"], ...props });
  const mains = unLayer(3, {
    title: "Pipa (Water Main)",
    definitionExpression: "assetgroup = 1",
    elevationInfo: below(DEPTH_MAIN),
    renderer: riskRenderer(1.2),
    popupTemplate: {
      title: "{assetid}",
      expressionInfos: [
        {
          name: "risk",
          title: "Risiko",
          expression: `${riskExpr} var g = { ${[...riskByGid].map(([k, v]) => `"${k}": "${v}"`).join(", ")} }; var k = Lower(Replace(Replace($feature.globalid, "{", ""), "}", "")); IIf(HasKey(g, k), r[g[k]], "Tanpa prediksi")`,
        },
      ],
      content: [{ type: "fields", fieldInfos: [{ fieldName: "expression/risk" }, { fieldName: "diameter" }, { fieldName: "material" }, { fieldName: "installdate" }, { fieldName: "Shape__Length", label: "Panjang (ft)", format: { places: 0, digitSeparator: true } }] }],
    },
  });
  const services = unLayer(3, {
    title: "Pipa layanan (Service)",
    definitionExpression: "assetgroup = 2",
    elevationInfo: below(DEPTH_SERVICE),
    renderer: { type: "simple", symbol: tube("#b8c2cc", 0.45) },
    popupTemplate: { title: "{assetid}", content: [{ type: "fields", fieldInfos: [{ fieldName: "diameter" }, { fieldName: "material" }] }] },
  });
  const devices = unLayer(0, {
    title: "Device (valve, hidran, sambungan)",
    definitionExpression: "assetgroup IN (1, 2, 3, 6, 7, 12)",
    renderer: {
      type: "unique-value",
      field: "assetgroup",
      uniqueValueInfos: [
        { value: 1, label: "Flow valve", symbol: object3d("cylinder", "#0079c2", 0.9, 0.9) },
        { value: 2, label: "System valve", symbol: object3d("cylinder", "#0079c2", 0.9, 0.9) },
        { value: 3, label: "Pressure valve", symbol: object3d("cylinder", "#0079c2", 0.9, 0.9) },
        { value: 6, label: "Service valve", symbol: object3d("cylinder", "#4fa8e0", 0.6, 0.6) },
        { value: 7, label: "Hidran", symbol: object3d("cylinder", "#e0302b", 0.6, 1.2) },
        { value: 12, label: "Sambungan pelanggan", symbol: object3d("sphere", "#f5821f", 0.7) },
      ],
    },
    // Hidran berdiri di permukaan; valve di kedalaman pipa induk; sambungan di kedalaman pipa layanan
    elevationInfo: {
      mode: "relative-to-ground",
      featureExpressionInfo: { expression: `When($feature.assetgroup == 7, 0, $feature.assetgroup == 12, ${DEPTH_SERVICE}, $feature.assetgroup == 6, ${DEPTH_SERVICE}, ${DEPTH_MAIN - 0.45})` },
    },
    popupTemplate: { title: "{assetid}", content: [{ type: "fields", fieldInfos: [{ fieldName: "assetgroup" }, { fieldName: "assettype" }] }] },
  });
  try {
    await mains.load();
    layers.push(services, mains, devices);
    pipeLayer = mains;
    usingUN = true;
  } catch (err) {
    console.warn("[twin] layer UN gagal", err);
  }
}
if (!usingUN) {
  // Cadangan: pipa berprediksi dari tiger
  predictionLayer.set({ elevationInfo: below(DEPTH_MAIN), renderer: riskRenderer(1.2, { field: "risk_horizon" }), popupTemplate: { title: "{asset_id}", content: [{ type: "fields", fieldInfos: [{ fieldName: "risk_horizon" }, { fieldName: "pred_time_years" }, { fieldName: "pred_failure_date" }] }] } });
  layers.push(predictionLayer);
  pipeLayer = predictionLayer;
}
const leakLayer = new FeatureLayer({
  url: leakUrl(T.leak.leakEvent),
  title: "Kejadian kebocoran",
  outFields: ["*"],
  elevationInfo: below(DEPTH_MAIN),
  renderer: {
    type: "simple",
    symbol: {
      type: "point-3d",
      symbolLayers: [{ type: "object", resource: { primitive: "sphere" }, material: { color: [218, 77, 30, 0.55] }, width: 3, depth: 3, height: 3 }],
    },
  },
  popupTemplate: { title: "{event_id} · {asset_id}", content: [{ type: "fields", fieldInfos: [{ fieldName: "event_date" }, { fieldName: "failure_mode" }, { fieldName: "severity" }, { fieldName: "estimated_loss_m3" }] }] },
});
layers.push(leakLayer);

// --- Legenda risiko (jumlah pipa berprediksi per kelas) ---
const counts = {};
for (const v of riskByGid.values()) counts[v] = (counts[v] ?? 0) + 1;
$("risk-legend").innerHTML = [
  ...Object.entries(RISK).map(([v, r]) => `<li><span class="twin-swatch" style="background:${r.color}"></span>${r.label} (${r.horizon})<span class="count">${counts[v] ?? 0}</span></li>`),
  `<li><span class="twin-swatch" style="background:${NO_RISK}"></span>Tanpa prediksi</li>`,
].join("");

// --- Scene ---
loaderText("Menyiapkan scene 3D…");
const basemapFor = (t) => (t === "dark" ? CONFIG.un?.basemapDark ?? "dark-gray-vector" : CONFIG.un?.basemap ?? "gray-vector");
const map = new ArcGISMap({ basemap: basemapFor(getTheme()), ground: "world-elevation", layers });
const themeBasemaps = new Set([basemapFor("light"), basemapFor("dark")]);
onThemeChange((t) => {
  if (themeBasemaps.has(map.basemap?.id)) map.basemap = basemapFor(t);
});

const sceneEl = $("twin-scene");
// Lokasi awal dari extent pipa → SceneView dibuat langsung di jaringan (tanpa tampilan globe dulu)
let home = null;
try {
  const r = await pipeLayer.queryExtent({ where: "1=1", outSpatialReference: { wkid: 4326 } });
  if (r.extent) home = r.extent.expand(1.2);
} catch (err) {
  console.warn("[twin] extent", err);
}
if (home) sceneEl.viewpoint = new Viewpoint({ targetGeometry: home });
sceneEl.map = map;
await sceneEl.viewOnReady();
const view = sceneEl.view;
const goHome = (animate = true) => (home ? view.goTo({ target: home, tilt: 60, heading: 0 }, { animate }).catch(() => {}) : Promise.resolve());
await goHome(false);
const gallery = sceneEl.querySelector("arcgis-basemap-gallery");
if (gallery) gallery.source = sceneBasemapSource(CONFIG.portalUrl, basemapFor(getTheme()));

// Ground: transparan + navigasi bawah tanah
const slider = $("ground-transparency");
const applyGround = () => (map.ground.opacity = 1 - Number(slider.value) / 100);
applyGround();
slider.addEventListener("calciteSliderInput", applyGround);
const navSwitch = $("underground-nav");
const applyNav = () => (map.ground.navigationConstraint = { type: navSwitch.checked ? "none" : "stay-above" });
applyNav();
navSwitch.addEventListener("calciteSwitchChange", applyNav);

// Masuk ke bawah tanah: kamera 10 m di bawah ground, 60 m di belakang pusat layar, sedikit menengadah ke pipa
$("go-under").addEventListener("click", async () => {
  navSwitch.checked = true;
  applyNav();
  if (Number(slider.value) < 50) {
    slider.value = 60;
    applyGround();
  }
  const c = view.center;
  if (!c) return;
  let z = 0;
  try {
    z = (await map.ground.queryElevation(new Point({ longitude: c.longitude, latitude: c.latitude }))).geometry.z ?? 0;
  } catch {}
  const heading = view.camera.heading;
  const rad = (heading * Math.PI) / 180;
  const back = 60;
  const position = new Point({
    longitude: c.longitude - (Math.sin(rad) * back) / (111_320 * Math.cos((c.latitude * Math.PI) / 180)),
    latitude: c.latitude - (Math.cos(rad) * back) / 111_320,
    z: z - 10,
    spatialReference: { wkid: 4326 },
  });
  view.goTo(new Camera({ position, heading, tilt: 96 }), { duration: 1500 }).catch(() => {});
});
$("go-over").addEventListener("click", () => goHome());

view.on("pointer-move", (evt) => {
  const pt = view.toMap({ x: evt.x, y: evt.y });
  if (pt) $("twin-coords").textContent = `Lon ${pt.longitude?.toFixed(5)}, Lat ${pt.latitude?.toFixed(5)}`;
});

// Panel kiri menutupi scene (shell content-behind) → geser pusat scene; panel baru punya lebar saat tab aktif
const applyPadding = () => {
  const w = $("twin-panel").offsetWidth;
  if (w) view.padding = { top: 0, right: 0, bottom: 0, left: w };
};
applyPadding();
window.addEventListener("aquatwin:page", (e) => e.detail === "twin" && requestAnimationFrame(applyPadding));

loaderText("Menggambar jaringan…");
await Promise.race([reactiveUtils.whenOnce(() => !view.updating), new Promise((r) => setTimeout(r, 15_000))]);
pageReady("twin");
const nPred = riskByGid.size;
if (usingUN) {
  status("success", `Pipa Utility Network di bawah ground. ${nPred} pipa punya prediksi risiko (tiger).`);
} else {
  status("warning", `Utility Network tidak terjangkau — menampilkan ${nPred} pipa berprediksi dari tiger saja.`);
}
if (!auth.tigerSignedIn) status("warning", "Belum login Tiger: warna risiko dan kebocoran tidak tersedia.");

window.twin = { view, map, riskByGid };
