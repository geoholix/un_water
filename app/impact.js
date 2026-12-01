// UN.3 — Dampak isolasi: valve yang ditutup, pelanggan terdampak, konsumsi (join data tiger).
// Nama asset group dan trace configuration dari config.js (un.isolation), contoh data GeoInnovation:
//  - Valve ditutup  = System Valve dari named trace "Isolating Valve" (valve batas area isolasi).
//  - Pelanggan      = Service Connection dari named trace "Valve Isolation Impact" (fitur di dalam area isolasi).
//  - Konsumsi       = tiger.consumption (opsional) — joinField = globalid fitur UN (lowercase, tanpa kurung kurawal).
// Kedua trace memakai lokasi yang sama; trace yang sudah dijalankan user dipakai ulang.
// Fitur di-query lewat network source elemen trace (un.getLayerIdBySourceId), bukan nama layer.
import { isQueryLayer } from "./un-source.js";
const [Graphic, GraphicsLayer, FeatureLayer, IdentityManager] = await $arcgis.import([
  "@arcgis/core/Graphic.js",
  "@arcgis/core/layers/GraphicsLayer.js",
  "@arcgis/core/layers/FeatureLayer.js",
  "@arcgis/core/identity/IdentityManager.js",
]);

const DEFAULTS = {
  isolatingTraceConfig: "Isolating Valve",
  impactTraceConfig: "Valve Isolation Impact",
  valveAssetGroups: ["System Valve"],
  customerAssetGroups: ["Service Connection"],
};

const SYMBOLS = {
  valve: { type: "simple-marker", style: "square", size: 15, color: [214, 40, 40], outline: { color: "white", width: 2 } },
  customer: { type: "simple-marker", style: "circle", size: 10, color: [245, 130, 32], outline: { color: "white", width: 1 } },
};

const fmt = (n, d = 0) => (n ?? 0).toLocaleString("id-ID", { maximumFractionDigits: d, minimumFractionDigits: d });
const tigerGuid = (g) => g.replace(/[{}]/g, "").toLowerCase();
const inList = (values) => values.map((v) => `'${v}'`).join(",");
const lower = (v) => String(v ?? "").toLowerCase();
const attr = (f, name) => {
  const key = Object.keys(f.attributes ?? {}).find((k) => k.toLowerCase() === name);
  return key ? f.attributes[key] : undefined;
};

export function setupImpact({ mapEl, webmap, un, configs, $, trace, tiger, options = {} }) {
  const opt = { ...DEFAULTS, ...options };
  const valveGroups = new Set(opt.valveAssetGroups.map(lower));
  const customerGroups = new Set(opt.customerAssetGroups.map(lower));
  const view = mapEl.view;
  const impactLayer = new GraphicsLayer({ title: "Dampak isolasi", listMode: "hide" });
  webmap.add(impactLayer);

  const byTitle = (name) => configs.find((c) => lower(c.title) === lower(name));
  const cfgIsolating = byTitle(opt.isolatingTraceConfig);
  const cfgImpact = byTitle(opt.impactTraceConfig);
  if (!cfgIsolating || !cfgImpact) console.info("[impact] trace configuration tidak lengkap; pakai hasil trace user saja", { cfgIsolating, cfgImpact });
  const consumption = tiger.consumption?.layerUrl ? new FeatureLayer({ url: tiger.consumption.layerUrl }) : null;
  const joinField = tiger.consumption?.joinField ?? "meter_globalid";
  const valueField = tiger.consumption?.valueField ?? "total_m3";

  const block = $("impact-block");
  let runId = 0;

  const isIsolation = (cfg) => cfg && (cfg.traceType === "isolation" || cfg === cfgIsolating || cfg === cfgImpact);

  /** Elemen unik dari hasil trace yang asset group-nya ada di daftar. */
  const pick = (result, groups) => {
    const seen = new Map();
    for (const e of result?.elements ?? []) {
      if (groups.has(lower(trace.describe(e).assetGroup)) && !seen.has(e.globalId)) seen.set(e.globalId, e);
    }
    return [...seen.values()];
  };

  async function runNamed(cfg, locations) {
    return un.trace({ namedTraceConfigurationGlobalId: cfg.globalId, traceLocations: locations, outSpatialReference: view.spatialReference });
  }

  /** Fitur untuk elemen trace, di-query per network source → layer UN di peta (tanpa nama layer). */
  async function queryElements(elements) {
    const bySource = new Map();
    for (const e of elements) bySource.set(e.networkSourceId, [...(bySource.get(e.networkSourceId) ?? []), e]);
    const results = await Promise.all(
      [...bySource].map(async ([sourceId, els]) => {
        const layerId = un.getLayerIdBySourceId(sourceId);
        const layer = webmap.allLayers.find((l) => isQueryLayer(l) && l.layerId === layerId && un.isUtilityLayer(l));
        if (!layer) return [];
        const gidField = layer.globalIdField || "globalid";
        const groupOf = new Map(els.map((e) => [e.globalId.toUpperCase(), trace.describe(e).assetGroup]));
        const ids = els.map((e) => e.globalId);
        const out = [];
        for (let i = 0; i < ids.length; i += 500) {
          const fs = await layer.queryFeatures({
            where: `${gidField} IN (${inList(ids.slice(i, i + 500))})`,
            outFields: ["*"],
            returnGeometry: true,
            outSpatialReference: view.spatialReference,
          });
          out.push(...fs.features.map((f) => ({ f, assetGroup: groupOf.get(String(attr(f, gidField.toLowerCase()) ?? "").toUpperCase()) })));
        }
        return out;
      }),
    );
    return results.flat().map(({ f, assetGroup }) => ({
      feature: f,
      globalId: attr(f, "globalid"),
      objectId: attr(f, "objectid"),
      assetId: attr(f, "assetid") ?? null,
      assetGroup: assetGroup ?? "",
    }));
  }

  /** Konsumsi per pelanggan: jumlah nilai dan jumlah baris (bulan). */
  async function queryConsumption(globalIds) {
    if (!globalIds.length || !consumption) return new Map();
    const fs = await consumption.queryFeatures({
      where: `${joinField} IN (${inList(globalIds.map(tigerGuid))})`,
      groupByFieldsForStatistics: [joinField],
      outStatistics: [
        { statisticType: "sum", onStatisticField: valueField, outStatisticFieldName: "sum_m3" },
        { statisticType: "count", onStatisticField: valueField, outStatisticFieldName: "n_month" },
      ],
    });
    return new Map(fs.features.map((f) => [tigerGuid(String(attr(f, joinField.toLowerCase()) ?? "")), f.attributes]));
  }

  async function update(t) {
    const id = ++runId;
    impactLayer.removeAll();
    if (!t || !isIsolation(t.config)) {
      block.hidden = true;
      return;
    }
    block.hidden = false;
    block.loading = true;
    setNotice(null);
    try {
      const locations = t.traceLocations;
      const [isoResult, impactResult] = await Promise.all([
        t.config === cfgIsolating || !cfgIsolating ? t.result : runNamed(cfgIsolating, locations),
        t.config === cfgImpact || !cfgImpact ? t.result : runNamed(cfgImpact, locations),
      ]);
      const valveEls = pick(isoResult, valveGroups);
      const customerEls = pick(impactResult, customerGroups);

      const [valves, customers, cons] = await Promise.all([
        queryElements(valveEls),
        queryElements(customerEls),
        consumption && tiger.signedIn()
          ? queryConsumption(customerEls.map((e) => e.globalId)).catch((err) => (console.warn("[impact] konsumsi tiger", err), null))
          : null,
      ]);
      if (id !== runId) return;

      const rows = customers.map((c) => {
        const k = cons?.get(tigerGuid(String(c.globalId ?? "")));
        return { ...c, sum: k?.sum_m3 ?? null, months: k?.n_month ?? 0 };
      });
      const total = rows.reduce((s, r) => s + (r.sum ?? 0), 0);
      const months = Math.max(0, ...rows.map((r) => r.months));
      const matched = rows.filter((r) => r.sum != null).length;

      impactLayer.addMany([
        ...customers.map((c) => new Graphic({ geometry: c.feature.geometry, symbol: SYMBOLS.customer, attributes: c.feature.attributes })),
        ...valves.map((v) => new Graphic({ geometry: v.feature.geometry, symbol: SYMBOLS.valve, attributes: v.feature.attributes })),
      ]);

      const impact = {
        config: t.config.title,
        valves: valves.map((v) => ({ globalId: v.globalId, assetId: v.assetId, assetGroup: v.assetGroup, objectId: v.objectId })),
        customers: rows.map((r) => ({ globalId: r.globalId, assetId: r.assetId, assetGroup: r.assetGroup, consumption2026_m3: r.sum, months: r.months })),
        totalConsumption_m3: cons ? total : null,
        months,
      };
      if (window.app) window.app.lastImpact = impact;
      render({ valves, rows, total, months, matched, consLoaded: !!cons });
    } catch (err) {
      console.error("[impact]", err);
      if (id === runId) setNotice("danger", `Dampak isolasi gagal: ${err.message}`);
    } finally {
      if (id === runId) block.loading = false;
    }
  }

  function setNotice(kind, text) {
    const n = $("impact-notice");
    n.open = !!kind;
    if (!kind) return;
    n.kind = kind;
    n.querySelector("[slot=message]").textContent = text;
  }

  function zoomItem(item, feature) {
    item.addEventListener("click", () => view.goTo({ target: feature.geometry, zoom: Math.max(view.zoom, 19) }).catch(() => {}));
  }

  function render({ valves, rows, total, months, matched, consLoaded }) {
    $("kpi-valves").textContent = fmt(valves.length);
    $("kpi-customers").textContent = fmt(rows.length);
    $("kpi-consumption").textContent = consLoaded ? fmt(total) : "–";
    $("kpi-monthly").textContent = consLoaded && months ? fmt(total / months, 1) : "–";

    if (!consumption) setNotice(null);
    else if (!consLoaded) setNotice("info", "Login Tiger untuk menampilkan konsumsi pelanggan (data ArcGIS Online).");
    else if (matched < rows.length) setNotice("warning", `${rows.length - matched} pelanggan tidak punya data konsumsi 2026.`);
    $("tiger-login").hidden = !consumption || consLoaded || tiger.signedIn();

    const vList = $("impact-valves");
    vList.replaceChildren();
    for (const v of valves) {
      const item = document.createElement("calcite-list-item");
      item.label = v.assetId ?? `OID ${v.objectId}`;
      item.description = `${v.assetGroup} · OID ${v.objectId}`;
      zoomItem(item, v.feature);
      vList.appendChild(item);
    }

    const cList = $("impact-customers");
    cList.replaceChildren();
    const sorted = [...rows].sort((a, b) => (b.sum ?? -1) - (a.sum ?? -1));
    for (const r of sorted) {
      const item = document.createElement("calcite-list-item");
      item.label = r.assetId ?? `OID ${r.objectId}`;
      item.description = r.sum != null ? `${fmt(r.sum, 1)} m³ (${r.months} bulan 2026)` : consLoaded ? "tanpa data konsumsi" : "";
      zoomItem(item, r.feature);
      cList.appendChild(item);
    }
  }

  $("tiger-login").addEventListener("click", () => {
    // Redirect OAuth (halaman dimuat ulang; jalankan trace lagi sesudah login)
    IdentityManager.getCredential(`${tiger.portalUrl}/sharing`);
  });

  return { update };
}
