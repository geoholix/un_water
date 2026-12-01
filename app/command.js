// AquaTwin — Command Center (F3.1): KPI, grafik, peta risiko dan top 20 dari layanan analitik tiger (ArcGIS Online).
// Sumber: Water_Main_Leak_and_Failure_Map_WFL1 (LeakEvent, PipeConditionSnapshot, PipeFailurePrediction)
//         Water_Consumption_Analytics_Map_WFL1 (klaster/outlier, profil bulanan 2026). Field: docs/SCHEMA.md.
// Risiko = risk_horizon Pipe Failure Prediction (Risk Score F1.1 belum ada).
const CONFIG = window.APP_CONFIG;
const T = CONFIG.tiger;
const $ = (id) => document.getElementById(id);

const [esriConfig, ArcGISMap, FeatureLayer] = await $arcgis.import([
  "@arcgis/core/config.js",
  "@arcgis/core/Map.js",
  "@arcgis/core/layers/FeatureLayer.js",
]);
esriConfig.portalUrl = CONFIG.portalUrl;

const { getTheme, onThemeChange } = await import("./theme.js");
import { loaderText, pageReady, isActive, whenActive } from "./pages.js";

// --- Format & konstanta ---
const fmt = (n, d = 0) => (n == null || Number.isNaN(n) ? "–" : n.toLocaleString("id-ID", { minimumFractionDigits: d, maximumFractionDigits: d }));
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const monthKey = (ms) => {
  const d = new Date(ms);
  return d.getUTCFullYear() * 12 + d.getUTCMonth();
};
const monthLabel = (k) => `${MONTHS[k % 12]} ${Math.floor(k / 12)}`;
const guid = (g) => (g ? String(g).replace(/[{}]/g, "").toLowerCase() : null);
// Warna risiko (DESIGN.md): lime rendah, kuning sedang, oranye tinggi, ungu sangat tinggi
const RISK = {
  1: { label: "Sangat tinggi", short: "SANGAT TINGGI", color: "#6b1978", text: "#ffffff", horizon: "< 1 tahun" },
  2: { label: "Tinggi", short: "TINGGI", color: "#da4d1e", text: "#ffffff", horizon: "1–3 tahun" },
  3: { label: "Sedang", short: "SEDANG", color: "#edd317", text: "#000000", horizon: "3–5 tahun" },
  4: { label: "Rendah", short: "RENDAH", color: "#83a338", text: "#000000", horizon: "> 5 tahun" },
};
const MAIN_TYPE = { 1: "Transmisi", 2: "Distribusi" };
// material_code = kode domain Water_Main_Material UN (docs/SCHEMA.md); kode lain ditampilkan apa adanya
const MATERIAL = { 0: "Unknown", 81: "AC", 83: "Cast Iron", 84: "Copper", 88: "Ductile Iron", 89: "Galvanized", 92: "PE", 94: "PVC", 95: "Steel", 98: "PCCP", 102: "HDPE", 105: "RCP" };
const CO_TYPE = { HH: "High-High (klaster tinggi)", LL: "Low-Low (klaster rendah)", HL: "High-Low (outlier tinggi)", LH: "Low-High (outlier rendah)", NS: "Tidak signifikan" };

const notice = (text) => {
  const n = $("cc-notice");
  n.hidden = !text;
  n.open = !!text;
  n.querySelector("[slot=message]").textContent = text ?? "";
};

// --- Login tiger (layanan analitik privat). Dimuat di latar: tanpa redirect login sampai tab ini dibuka ---
loaderText("command", "Menghubungkan ke Tiger…");
const { initAuth } = await import("./auth.js");
let auth = await initAuth({ skipGis: true, requireTigerSignIn: true, interactive: isActive("command") });
if (!auth.tigerSignedIn) {
  await whenActive("command");
  auth = await initAuth({ skipGis: true, requireTigerSignIn: true });
}
$("cc-auth-label").textContent = `Tiger: ${auth.tigerSignedIn ? "login" : "belum login"}`;
loaderText("command", "Memuat data jaringan…");

// --- Layer ---
const leakUrl = (id) => `${T.leak.serviceUrl.replace(/\/$/, "")}/${id}`;
const predictionLayer = new FeatureLayer({
  url: leakUrl(T.leak.failurePrediction),
  title: "Prediksi kegagalan pipa",
  outFields: ["*"],
  renderer: {
    type: "unique-value",
    field: "risk_horizon",
    legendOptions: { title: "Risiko (horizon prediksi gagal)" },
    uniqueValueInfos: Object.entries(RISK).map(([v, r]) => ({
      value: Number(v),
      label: `${r.label} (${r.horizon})`,
      symbol: { type: "simple-line", color: r.color, width: 3.5, cap: "round" },
    })),
    defaultSymbol: { type: "simple-line", color: "#8a8a8a", width: 2 },
    defaultLabel: "Tanpa prediksi",
  },
});
const leakLayer = new FeatureLayer({
  url: leakUrl(T.leak.leakEvent),
  title: "Kejadian kebocoran",
  outFields: ["*"],
  renderer: { type: "simple", label: "Leak Event", symbol: { type: "simple-marker", size: 9, color: "#ffffff", outline: { color: "#da4d1e", width: 2.5 } } },
});
const outlierLayer = new FeatureLayer({
  url: T.consumptionClustersUrl,
  title: "Outlier konsumsi",
  outFields: ["*"],
  definitionExpression: "COType IN ('HL', 'LH')",
  renderer: { type: "simple", label: "Outlier konsumsi (HL / LH)", symbol: { type: "simple-marker", style: "square", size: 8, color: "#c7eaff", outline: { color: "#004575", width: 1 } } },
});

const basemapFor = (t) => (t === "dark" ? CONFIG.un?.basemapDark ?? "dark-gray-vector" : CONFIG.un?.basemap ?? "gray-vector");
const map = new ArcGISMap({ basemap: basemapFor(getTheme()), layers: [predictionLayer, outlierLayer, leakLayer] });
onThemeChange((t) => (map.basemap = basemapFor(t)));
const mapEl = $("cc-map");
mapEl.map = map;
// Zoom awal ke semua pipa berprediksi (paralel dengan query data, agar peta tidak tampil sebagai peta dunia)
Promise.all([mapEl.viewOnReady(), predictionLayer.queryExtent()])
  .then(([, r]) => r.extent && mapEl.view.goTo(r.extent.expand(1.15), { animate: false }))
  .catch(() => {});

// --- Query data ---
const all = async (layer, opts = {}) => {
  const q = layer.createQuery();
  Object.assign(q, { where: "1=1", outFields: ["*"], returnGeometry: false }, opts);
  return (await layer.queryFeatures(q)).features.map((f) => ({ ...f.attributes, geometry: f.geometry }));
};
const latestBy = (rows, key, dateField) => {
  const m = new Map();
  for (const r of rows) {
    const k = guid(r[key]);
    if (!k) continue;
    const prev = m.get(k);
    if (!prev || (r[dateField] ?? 0) > (prev[dateField] ?? 0)) m.set(k, r);
  }
  return m;
};

try {
  const snapshotLayer = new FeatureLayer({ url: leakUrl(T.leak.conditionSnapshot) });
  const consumptionLayer = T.consumption?.layerUrl ? new FeatureLayer({ url: T.consumption.layerUrl }) : null;
  const wgs = { wkid: 4326 };
  const [predRows, snapRows, leakRows, clusterRows, useRows] = await Promise.all([
    all(predictionLayer),
    all(snapshotLayer),
    all(leakLayer, { returnGeometry: true, outSpatialReference: wgs }),
    all(new FeatureLayer({ url: T.consumptionClustersUrl }), { outFields: ["OBJECTID", "COType", "avg_total_m3"], returnGeometry: true, outSpatialReference: wgs }),
    consumptionLayer
      ? all(consumptionLayer, {
          outFields: [],
          groupByFieldsForStatistics: [T.consumption.joinField],
          outStatistics: [{ statisticType: "sum", onStatisticField: T.consumption.valueField, outStatisticFieldName: "total" }],
        })
      : [],
  ]);

  // Snapshot kondisi terbaru per pipa (GlobalID Water Line) → jenis, material, panjang
  const snap = latestBy(snapRows, "asset_globalid", "analysis_date");
  const preds = [...latestBy(predRows, "asset_globalid", "analysis_date").values()].map((p) => {
    const s = snap.get(guid(p.asset_globalid)) ?? {};
    return { ...p, snap: s, mainType: s.asset_type ?? null, lengthKm: (s.length_m ?? s.shape_length_m ?? 0) / 1000 };
  });

  // --- KPI 1 + grafik tahunan. Leak Event tersebar 2017–2026 (± 3/tahun) → per tahun, bukan per bulan ---
  const leakMonths = leakRows.filter((l) => l.event_date != null).map((l) => ({ ...l, mk: monthKey(l.event_date), yr: new Date(l.event_date).getUTCFullYear() }));
  const lastMonth = leakMonths.length ? Math.max(...leakMonths.map((l) => l.mk)) : monthKey(Date.now());
  const years = leakMonths.map((l) => l.yr);
  const lastYear = years.length ? Math.max(...years) : new Date().getUTCFullYear();
  const firstYear = years.length ? Math.min(...years) : lastYear;
  const perYear = (y) => leakMonths.filter((l) => l.yr === y).length;
  const last5 = leakMonths.filter((l) => l.yr > lastYear - 5).length;
  const prev5 = leakMonths.filter((l) => l.yr <= lastYear - 5 && l.yr > lastYear - 10).length;
  $("kpi-leak-label").textContent = `KEBOCORAN · ${lastYear - 4}–${lastYear}`;
  $("kpi-leak").textContent = fmt(last5);
  $("kpi-leak-sub").textContent = prev5
    ? `${last5 === prev5 ? "sama dengan" : `${last5 > prev5 ? "+" : ""}${fmt(((last5 - prev5) / prev5) * 100)}% vs`} 5 tahun sebelumnya · ${lastYear}: ${perYear(lastYear)}`
    : `${fmt(leakRows.length)} kejadian di Leak Event`;
  $("cc-period").textContent = `Data kebocoran ${firstYear}–${lastYear} (kejadian terakhir ${monthLabel(lastMonth)}) · ${fmt(leakRows.length)} kejadian · ${fmt(preds.length)} pipa dengan prediksi kegagalan.`;

  // --- KPI 2 & 3: prediksi kegagalan (horizon 1–3 = gagal < 5 tahun) ---
  const sumKm = (rows) => rows.reduce((a, p) => a + p.lengthKm, 0);
  const high = preds.filter((p) => p.risk_horizon >= 1 && p.risk_horizon <= 3);
  $("kpi-risk").textContent = `${fmt(sumKm(high), 2)} km`;
  $("kpi-risk-sub").textContent = `${fmt(high.length)} segmen · Transmisi ${fmt(sumKm(high.filter((p) => p.mainType === 1)), 2)} km · Distribusi ${fmt(sumKm(high.filter((p) => p.mainType === 2)), 2)} km`;
  const soonest = preds.filter((p) => p.pred_time_years != null).sort((a, b) => a.pred_time_years - b.pred_time_years)[0];
  const within12 = preds.filter((p) => p.pred_time_years != null && p.pred_time_years <= 1);
  $("kpi-12m").textContent = soonest ? `${fmt(soonest.pred_time_years, 1)} tahun` : "–";
  $("kpi-12m-sub").textContent = soonest
    ? `${soonest.asset_id ?? soonest.snap.asset_id ?? ""} · ${fmt(within12.length)} segmen gagal ≤ 12 bulan`
    : "Pipe Failure Prediction";

  // --- KPI 4: outlier konsumsi + jarak ke kebocoran 6 bulan terakhir ---
  const outliers = clusterRows.filter((c) => c.COType === "HL" || c.COType === "LH");
  const recentLeaks = leakMonths.filter((l) => l.mk > lastMonth - 6 && l.geometry);
  const haversine = (a, b) => {
    const R = 6371000, rad = Math.PI / 180;
    const dLat = (b.latitude - a.latitude) * rad, dLon = (b.longitude - a.longitude) * rad;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.latitude * rad) * Math.cos(b.latitude * rad) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  };
  const nearLeak = outliers.filter((o) => o.geometry && recentLeaks.some((l) => haversine(o.geometry, l.geometry) <= 200));
  $("kpi-outlier").textContent = fmt(outliers.length);
  $("kpi-outlier-sub").textContent = `${fmt(nearLeak.length)} dalam 200 m dari kebocoran 6 bulan terakhir (s.d. ${monthLabel(lastMonth)})`;

  // --- KPI 5: konsumsi tahunan rata-rata per sambungan (ConsumptionProfilePoint_2026) ---
  if (useRows.length) {
    const totals = useRows.map((r) => r.total ?? 0);
    $("kpi-use").textContent = `${fmt(totals.reduce((a, b) => a + b, 0) / totals.length)} m³`;
    $("kpi-use-sub").textContent = `per sambungan per tahun · ${fmt(totals.length)} sambungan`;
  }

  // --- Grafik 1: kebocoran per tahun (klik tahun → filter titik kebocoran di peta) ---
  const yearList = Array.from({ length: lastYear - firstYear + 1 }, (_, i) => firstYear + i);
  const counts = yearList.map(perYear);
  const maxCount = Math.max(1, ...counts);
  const yearChart = $("chart-month");
  let activeYear = null;
  const setYearFilter = (y) => {
    activeYear = activeYear === y ? null : y;
    const ids = activeYear == null ? null : leakMonths.filter((l) => l.yr === activeYear).map((l) => l.OBJECTID);
    leakLayer.definitionExpression = ids ? (ids.length ? `OBJECTID IN (${ids.join(",")})` : "1=0") : null;
    for (const b of yearChart.children) b.classList.toggle("active", Number(b.dataset.k) === activeYear);
    $("map-filter").hidden = activeYear == null;
    if (activeYear != null) $("map-filter").querySelector("span").textContent = `Kebocoran ${activeYear}: ${ids.length}`;
  };
  yearList.forEach((y, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "cc-bar";
    b.dataset.k = y;
    b.setAttribute("role", "listitem");
    b.title = `${y}: ${counts[i]} kebocoran`;
    b.setAttribute("aria-label", b.title);
    b.innerHTML = `<em>${counts[i] || ""}</em><span style="height:${(counts[i] / maxCount) * 80}%"></span>`;
    b.addEventListener("click", () => setYearFilter(y));
    yearChart.appendChild(b);
  });
  $("chart-month-axis").innerHTML = yearList.map((y) => `<span>${y}</span>`).join("");
  $("clear-month").addEventListener("click", () => setYearFilter(activeYear));
  $("chart-month-sub").textContent = `Puncak ${yearList[counts.indexOf(maxCount)]} (${maxCount}). Klik tahun untuk memfilter titik kebocoran di peta.`;

  // --- Grafik horizontal (nilai sebagai teks, warna satu seri) ---
  const hbars = (el, rows, digits = 0) => {
    const max = Math.max(1e-9, ...rows.map((r) => r.value));
    el.innerHTML = "";
    for (const r of rows) {
      const row = document.createElement("div");
      row.className = "cc-hbar";
      row.title = r.title ?? `${r.label}: ${fmt(r.value, digits)}`;
      row.innerHTML = `<span class="cc-hbar-label"></span><span class="cc-hbar-track"><span style="width:${(r.value / max) * 100}%;background:${r.color ?? "#0079c2"}"></span></span><span class="cc-hbar-value">${fmt(r.value, digits)}</span>`;
      row.querySelector(".cc-hbar-label").textContent = r.label;
      el.appendChild(row);
    }
  };

  // Grafik 2: kebocoran per km pipa per jenis (semua kejadian; jaringan hanya ± 3 km)
  const snapAll = [...snap.values()];
  const rateRows = [1, 2].map((t) => {
    const km = snapAll.filter((s) => s.asset_type === t).reduce((a, s) => a + (s.length_m ?? s.shape_length_m ?? 0) / 1000, 0);
    const n = leakRows.filter((l) => snap.get(guid(l.asset_globalid))?.asset_type === t).length;
    return { label: MAIN_TYPE[t], value: km ? n / km : 0, title: `${MAIN_TYPE[t]}: ${n} kebocoran di ${fmt(km, 2)} km` };
  });
  hbars($("chart-rate"), rateRows, 1);

  // Grafik 3: klaster & outlier konsumsi
  const coCount = (code) => clusterRows.filter((c) => (c.COType || "NS") === code || (code === "NS" && !["HH", "LL", "HL", "LH", "NN"].includes(c.COType))).length;
  hbars(
    $("chart-cluster"),
    ["HH", "LL", "HL", "LH", "NS"].map((c) => ({ label: CO_TYPE[c], value: coCount(c), color: c === "HL" || c === "LH" ? "#004575" : "#0079c2" }))
  );

  // --- Top 20 segmen + filter jenis pipa ---
  const tbody = $("top-table").querySelector("tbody");
  // Jumlah kejadian Leak Event per pipa (semua tahun)
  const leaksByPipe = new Map();
  for (const l of leakRows) {
    const k = guid(l.asset_globalid);
    if (k) leaksByPipe.set(k, (leaksByPipe.get(k) ?? 0) + 1);
  }
  const view = await mapEl.viewOnReady().then(() => mapEl.view);
  let highlight = null;
  const zoomTo = async (oid) => {
    const r = await predictionLayer.queryFeatures({ objectIds: [oid], returnGeometry: true, outSpatialReference: view.spatialReference });
    const f = r.features[0];
    if (!f) return;
    const lv = await view.whenLayerView(predictionLayer);
    highlight?.remove();
    highlight = lv.highlight(f);
    await view.goTo({ target: f.geometry, zoom: Math.max(view.zoom, 17) }).catch(() => {});
  };
  const timeText = (y) => (y == null ? "–" : y < 2 ? `${fmt(y * 12)} bulan` : `${fmt(y, 1)} tahun`);
  const renderTable = (type) => {
    const rows = preds
      .filter((p) => type === "all" || p.mainType === Number(type))
      .sort((a, b) => (a.pred_time_years ?? 1e9) - (b.pred_time_years ?? 1e9) || (b.pred_rank_pct ?? 0) - (a.pred_rank_pct ?? 0))
      .slice(0, 20);
    tbody.innerHTML = "";
    for (const p of rows) {
      const r = RISK[p.risk_horizon];
      const tr = document.createElement("tr");
      tr.tabIndex = 0;
      const cells = [
        p.asset_id ?? p.snap.asset_id ?? `OID ${p.OBJECTID}`,
        MAIN_TYPE[p.mainType] ?? "–",
        MATERIAL[p.snap.material_code] ?? p.snap.material_code ?? "–",
        fmt(p.snap.diameter_mm),
        fmt(p.lengthKm * 1000, 1),
        null,
        timeText(p.pred_time_years),
        fmt(leaksByPipe.get(guid(p.asset_globalid)) ?? 0),
      ];
      cells.forEach((c, i) => {
        const td = document.createElement("td");
        if (i === 5) {
          const badge = document.createElement("span");
          badge.className = "cc-badge";
          badge.style.background = r?.color ?? "#8a8a8a";
          badge.style.color = r?.text ?? "#fff";
          badge.textContent = r?.short ?? "–";
          td.appendChild(badge);
        } else td.textContent = c;
        tr.appendChild(td);
      });
      const go = () => {
        for (const x of tbody.children) x.classList.toggle("selected", x === tr);
        zoomTo(p.OBJECTID);
      };
      tr.addEventListener("click", go);
      tr.addEventListener("keydown", (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), go()));
      tbody.appendChild(tr);
    }
    if (!rows.length) tbody.innerHTML = `<tr><td colspan="8">Tidak ada segmen.</td></tr>`;
  };
  const applyType = (type) => {
    const ids = type === "all" ? null : preds.filter((p) => p.mainType === Number(type)).map((p) => p.OBJECTID);
    predictionLayer.definitionExpression = ids ? (ids.length ? `OBJECTID IN (${ids.join(",")})` : "1=0") : null;
    renderTable(type);
  };
  $("main-type").addEventListener("calciteSegmentedControlChange", (e) => applyType(e.target.value));
  applyType("all");

  // Popup dari field layer
  for (const l of [predictionLayer, leakLayer, outlierLayer]) l.when(() => (l.popupTemplate = l.createPopupTemplate())).catch(() => {});

  window.cc = { mapEl, map, preds, snap, leakRows, clusterRows, layers: { predictionLayer, leakLayer, outlierLayer } };
} catch (err) {
  console.error("[command]", err);
  notice(`Data Command Center gagal dimuat: ${err.message}`);
}
pageReady("command");
