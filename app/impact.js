// UN.3 — Dampak isolasi: valve yang ditutup, pelanggan terdampak, konsumsi (join data tiger).
//  - Valve ditutup  = System Valve dari named trace "Isolating Valve" (valve batas area isolasi).
//  - Pelanggan      = Service Connection dari named trace "Valve Isolation Impact" (fitur di dalam area isolasi).
//  - Konsumsi       = ConsumptionProfilePoint_2026 (tiger) — meter_globalid = globalid Water Device UN (lowercase, tanpa kurung kurawal).
// Kedua trace memakai lokasi yang sama; trace yang sudah dijalankan user dipakai ulang.
const [Graphic, GraphicsLayer, FeatureLayer, IdentityManager] = await $arcgis.import([
  "@arcgis/core/Graphic.js",
  "@arcgis/core/layers/GraphicsLayer.js",
  "@arcgis/core/layers/FeatureLayer.js",
  "@arcgis/core/identity/IdentityManager.js",
]);

const VALVE_GROUP = "System Valve";
const CUSTOMER_GROUP = "Service Connection";

const SYMBOLS = {
  valve: { type: "simple-marker", style: "square", size: 15, color: [214, 40, 40], outline: { color: "white", width: 2 } },
  customer: { type: "simple-marker", style: "circle", size: 10, color: [245, 130, 32], outline: { color: "white", width: 1 } },
};

const fmt = (n, d = 0) => (n ?? 0).toLocaleString("id-ID", { maximumFractionDigits: d, minimumFractionDigits: d });
const tigerGuid = (g) => g.replace(/[{}]/g, "").toLowerCase();
const inList = (values) => values.map((v) => `'${v}'`).join(",");

export function setupImpact({ mapEl, webmap, un, configs, $, trace, tiger }) {
  const view = mapEl.view;
  const impactLayer = new GraphicsLayer({ title: "Dampak isolasi", listMode: "hide" });
  webmap.add(impactLayer);

  const cfgIsolating = configs.find((c) => /isolating valve/i.test(c.title));
  const cfgImpact = configs.find((c) => /impact/i.test(c.title));
  const deviceLayer = webmap.allLayers.find((l) => l.type === "feature" && l.title === "Water Device");
  const consumption = new FeatureLayer({ url: tiger.consumptionLayerUrl });

  const block = $("impact-block");
  let runId = 0;

  const isIsolation = (cfg) => cfg && (cfg.traceType === "isolation" || cfg === cfgIsolating || cfg === cfgImpact);

  /** Elemen unik per asset group (nama) dari hasil trace. */
  const pick = (result, groupName) => {
    const seen = new Map();
    for (const e of result?.elements ?? []) {
      if (trace.describe(e).assetGroup === groupName && !seen.has(e.globalId)) seen.set(e.globalId, e);
    }
    return [...seen.values()];
  };

  async function runNamed(cfg, locations) {
    return un.trace({ namedTraceConfigurationGlobalId: cfg.globalId, traceLocations: locations, outSpatialReference: view.spatialReference });
  }

  async function queryDevices(globalIds) {
    if (!globalIds.length || !deviceLayer) return [];
    const fs = await deviceLayer.queryFeatures({
      where: `globalid IN (${inList(globalIds)})`,
      outFields: ["objectid", "globalid", "assetid", "assetgroup", "assettype"],
      returnGeometry: true,
      outSpatialReference: view.spatialReference,
    });
    return fs.features;
  }

  /** Konsumsi 2026 per meter: jumlah total_m3 dan jumlah bulan. */
  async function queryConsumption(globalIds) {
    if (!globalIds.length) return new Map();
    const fs = await consumption.queryFeatures({
      where: `meter_globalid IN (${inList(globalIds.map(tigerGuid))})`,
      groupByFieldsForStatistics: ["meter_globalid"],
      outStatistics: [
        { statisticType: "sum", onStatisticField: "total_m3", outStatisticFieldName: "sum_m3" },
        { statisticType: "count", onStatisticField: "total_m3", outStatisticFieldName: "n_month" },
      ],
    });
    return new Map(fs.features.map((f) => [tigerGuid(f.attributes.meter_globalid ?? f.attributes.METER_GLOBALID), f.attributes]));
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
      const valveIds = pick(isoResult, VALVE_GROUP).map((e) => e.globalId);
      const customerIds = pick(impactResult, CUSTOMER_GROUP).map((e) => e.globalId);

      const [valves, customers, cons] = await Promise.all([
        queryDevices(valveIds),
        queryDevices(customerIds),
        tiger.signedIn() ? queryConsumption(customerIds).catch((err) => (console.warn("[impact] konsumsi tiger", err), null)) : null,
      ]);
      if (id !== runId) return;

      const rows = customers.map((f) => {
        const c = cons?.get(tigerGuid(f.attributes.globalid));
        return { feature: f, assetid: f.attributes.assetid, sum: c?.sum_m3 ?? null, months: c?.n_month ?? 0 };
      });
      const total = rows.reduce((s, r) => s + (r.sum ?? 0), 0);
      const months = Math.max(0, ...rows.map((r) => r.months));
      const matched = rows.filter((r) => r.sum != null).length;

      impactLayer.addMany([
        ...customers.map((f) => new Graphic({ geometry: f.geometry, symbol: SYMBOLS.customer, attributes: f.attributes })),
        ...valves.map((f) => new Graphic({ geometry: f.geometry, symbol: SYMBOLS.valve, attributes: f.attributes })),
      ]);

      const impact = {
        config: t.config.title,
        valves: valves.map((f) => ({ globalId: f.attributes.globalid, assetId: f.attributes.assetid, objectId: f.attributes.objectid })),
        customers: rows.map((r) => ({ globalId: r.feature.attributes.globalid, assetId: r.assetid, consumption2026_m3: r.sum, months: r.months })),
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

    if (!consLoaded) setNotice("info", "Login Tiger untuk menampilkan konsumsi pelanggan (data ArcGIS Online).");
    else if (matched < rows.length) setNotice("warning", `${rows.length - matched} pelanggan tidak punya data konsumsi 2026.`);
    $("tiger-login").hidden = consLoaded || tiger.signedIn();

    const vList = $("impact-valves");
    vList.replaceChildren();
    for (const f of valves) {
      const item = document.createElement("calcite-list-item");
      item.label = f.attributes.assetid ?? `OID ${f.attributes.objectid}`;
      item.description = `${VALVE_GROUP} · OID ${f.attributes.objectid}`;
      zoomItem(item, f);
      vList.appendChild(item);
    }

    const cList = $("impact-customers");
    cList.replaceChildren();
    const sorted = [...rows].sort((a, b) => (b.sum ?? -1) - (a.sum ?? -1));
    for (const r of sorted) {
      const item = document.createElement("calcite-list-item");
      item.label = r.assetid ?? `OID ${r.feature.attributes.objectid}`;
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
