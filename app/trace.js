// UN.2 — Panel trace: titik awal & barrier dari klik peta, named trace configuration, hasil per asset group + sorot di peta.
// API SDK 5.2: UtilityNetwork.trace(), UtilityNetwork.createTraceLocation(), result.aggregatedGeometry.
import { isQueryLayer, layerIdOf } from "./un-source.js";
const [Graphic, GraphicsLayer] = await $arcgis.import([
  "@arcgis/core/Graphic.js",
  "@arcgis/core/layers/GraphicsLayer.js",
]);

const BRAND = [0, 121, 194];
const GREEN = [52, 172, 70];
const RED = [214, 40, 40];

const SYMBOLS = {
  "starting-point": { type: "simple-marker", style: "circle", size: 13, color: GREEN, outline: { color: "white", width: 2 } },
  barrier: { type: "simple-marker", style: "x", size: 14, color: RED, outline: { color: RED, width: 3 } },
  line: { type: "simple-line", color: [...BRAND, 0.85], width: 5 },
  point: { type: "simple-marker", style: "circle", size: 9, color: [...BRAND, 0.9], outline: { color: "white", width: 1 } },
  polygon: { type: "simple-fill", color: [...BRAND, 0.2], outline: { color: BRAND, width: 2 } },
};

/** Persentase posisi titik klik di sepanjang polyline (planar, cukup untuk memilih edge yang benar). */
function percentAlongLine(line, pt) {
  let total = 0;
  let best = { d2: Infinity, at: 0 };
  for (const path of line.paths) {
    for (let i = 1; i < path.length; i++) {
      const [x1, y1] = path[i - 1];
      const [x2, y2] = path[i];
      const dx = x2 - x1, dy = y2 - y1;
      const len = Math.hypot(dx, dy);
      const t = len ? Math.max(0, Math.min(1, ((pt.x - x1) * dx + (pt.y - y1) * dy) / (len * len))) : 0;
      const d2 = (x1 + t * dx - pt.x) ** 2 + (y1 + t * dy - pt.y) ** 2;
      if (d2 < best.d2) best = { d2, at: total + t * len };
      total += len;
    }
  }
  return total ? best.at / total : 0.5;
}

/** sourceId → { name, assetGroups: Map(code → name) } dari data element Utility Network. */
function buildSourceIndex(dataElement) {
  const index = new Map();
  const walk = (node) => {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) return node.forEach(walk);
    if (typeof node.sourceId === "number" && Array.isArray(node.assetGroups)) {
      index.set(node.sourceId, {
        name: node.name ?? `Source ${node.sourceId}`,
        assetGroups: new Map(node.assetGroups.map((g) => [g.assetGroupCode, g.assetGroupName])),
      });
    }
    Object.values(node).forEach(walk);
  };
  walk(dataElement);
  return index;
}

const attr = (g, name) => {
  const key = Object.keys(g.attributes ?? {}).find((k) => k.toLowerCase() === name);
  return key ? g.attributes[key] : undefined;
};

/**
 * @param {object} opts
 * @param {(trace: object|null) => void} [opts.onResult] dipanggil setelah trace sukses ({ config, result, locations }) atau null saat dihapus/gagal
 */
export function setupTrace({ mapEl, webmap, un, configs, $, setStatus, onResult }) {
  const view = mapEl.view;
  const locLayer = new GraphicsLayer({ title: "Titik trace", listMode: "hide" });
  const resultLayer = new GraphicsLayer({ title: "Hasil trace", listMode: "hide" });
  webmap.addMany([resultLayer, locLayer]);

  // Atribut lengkap (globalid, assetgroup, assettype) dibutuhkan createTraceLocation saat hitTest
  for (const layer of webmap.allLayers) {
    if ((layer.type === "subtype-group" || layer.type === "feature") && un.isUtilityLayer(layer)) layer.outFields = ["*"];
  }

  const sources = buildSourceIndex(un.dataElement);
  // Subnetwork line (layer "Water Network" di web map) menumpuk di atas pipa, tapi bukan lokasi trace yang valid
  const subnetLineSources = new Set(
    (un.dataElement?.domainNetworks ?? []).flatMap((d) => (d.edgeSources ?? []).filter((s) => s.utilityNetworkFeatureClassUsageType === "esriUNFCUTSubnetLine").map((s) => s.sourceId)),
  );
  /** Fitur jaringan yang bisa jadi titik awal / barrier (bukan subnetwork line, bukan graphic biasa). */
  const isTraceable = (g) => {
    if (!g?.layer) return false;
    try {
      if (!un.isUtilityLayer(g.layer)) return false;
    } catch {
      return false;
    }
    const sourceId = un.getSourceIdByLayerId(layerIdOf(g.layer));
    return sourceId != null && !subnetLineSources.has(sourceId);
  };
  const sourceTitle = (sourceId) => {
    const layerId = un.getLayerIdBySourceId(sourceId);
    const layer = webmap.allLayers.find((l) => (l.type === "subtype-group" || l.type === "feature") && l.layerId === layerId);
    return layer?.title ?? sources.get(sourceId)?.name ?? `Source ${sourceId}`;
  };

  /** Nama layer dan asset group untuk satu elemen jaringan. */
  const describe = (e) => ({
    layer: sourceTitle(e.networkSourceId),
    assetGroup: sources.get(e.networkSourceId)?.assetGroups.get(e.assetGroupCode) ?? `Asset group ${e.assetGroupCode}`,
  });

  const state = { configId: null, locations: [], lastResult: null, describe };

  // --- Konfigurasi: pilih pertama secara default ---
  const cfgList = $("trace-configs");
  const firstItem = cfgList.querySelector("calcite-list-item");
  if (firstItem) firstItem.selected = true;
  state.configId = firstItem?.value ?? null;
  cfgList.addEventListener("calciteListChange", () => {
    state.configId = cfgList.selectedItems?.[0]?.value ?? null;
    refresh();
  });

  const modeCtl = $("pick-mode");
  const locList = $("trace-locations");
  const runBtn = $("run-trace");
  const clearBtn = $("clear-trace");

  function refresh() {
    locList.replaceChildren();
    state.locations.forEach((loc, i) => {
      const item = document.createElement("calcite-list-item");
      item.label = loc.label;
      item.description = loc.type === "barrier" ? "Barrier" : "Titik awal";
      const icon = document.createElement("calcite-icon");
      icon.slot = "content-start";
      icon.icon = loc.type === "barrier" ? "x-circle" : "pin";
      icon.scale = "s";
      icon.style.color = loc.type === "barrier" ? "rgb(214,40,40)" : "rgb(52,172,70)";
      const del = document.createElement("calcite-action");
      del.slot = "actions-end";
      del.icon = "trash";
      del.text = "Hapus";
      del.addEventListener("click", () => {
        locLayer.remove(loc.graphic);
        state.locations.splice(i, 1);
        refresh();
      });
      item.append(icon, del);
      locList.appendChild(item);
    });
    $("trace-locations-empty").hidden = state.locations.length > 0;
    runBtn.disabled = !state.configId || !state.locations.some((l) => l.type === "starting-point");
  }

  /**
   * Tambah titik awal / barrier dari fitur UN (klik peta atau agent).
   * @param {__esri.Graphic} g fitur dengan layer + atribut lengkap (globalid, assetgroup, assettype)
   * @param {"starting-point"|"barrier"} type
   * @param {__esri.Point} [mapPoint] titik klik; tanpa ini lokasi di tengah pipa (percentAlong 0.5)
   * @returns {object} lokasi yang ditambahkan
   */
  function addLocation(g, type, mapPoint = null) {
    const tl = un.createTraceLocation(g, type); // melempar error bila fitur bukan fitur jaringan
    if (!tl.globalId) throw new Error("Fitur tidak memiliki GlobalID (cek outFields layer).");
    let marker = g.geometry;
    if (g.geometry?.type === "polyline") {
      if (mapPoint) {
        tl.percentAlong = percentAlongLine(g.geometry, mapPoint);
        marker = mapPoint;
      } else {
        tl.percentAlong = 0.5;
        marker = g.geometry.extent?.center; // perkiraan posisi penanda
      }
    } else if (g.geometry?.type !== "point") {
      marker = mapPoint ?? g.geometry?.extent?.center;
    }
    const graphic = new Graphic({ geometry: marker, symbol: SYMBOLS[type] });
    locLayer.add(graphic);
    const name = attr(g, "assetid") ?? `OID ${attr(g, "objectid") ?? "?"}`;
    const loc = { type, traceLocation: tl, graphic, label: `${g.layer?.title ?? "Fitur"} · ${name}` };
    state.locations.push(loc);
    refresh();
    return loc;
  }

  // --- Klik peta → titik awal / barrier pada fitur Utility Network ---
  view.on("click", async (evt) => {
    if (modeCtl.value === "select") return; // mode Pilih ditangani schematic.js (sorot peta ↔ diagram)
    const hit = await view.hitTest(evt);
    const r = hit.results.find((res) => res.type === "graphic" && isTraceable(res.graphic));
    if (!r) return;
    try {
      addLocation(r.graphic, modeCtl.value === "barrier" ? "barrier" : "starting-point", r.mapPoint);
    } catch (err) {
      setStatus("warning", `Fitur ini tidak bisa dipakai sebagai lokasi trace: ${err.message}`);
    }
  });

  /** Pilih trace configuration (juga di daftar panel). */
  function setConfig(globalId) {
    state.configId = globalId;
    for (const item of cfgList.querySelectorAll("calcite-list-item")) item.selected = item.value === globalId;
    refresh();
  }

  function clear() {
    state.locations = [];
    state.lastResult = null;
    locLayer.removeAll();
    resultLayer.removeAll();
    showResult(null);
    onResult?.(null);
    refresh();
  }

  // --- Jalankan trace (tombol atau agent). Melempar error bila gagal; menunggu onResult (dampak, schematic). ---
  async function run() {
    const cfg = configs.find((c) => c.globalId === state.configId);
    if (!cfg) throw new Error("Pilih trace configuration.");
    if (!state.locations.some((l) => l.type === "starting-point")) throw new Error("Tambahkan minimal satu titik awal.");
    runBtn.loading = true;
    resultLayer.removeAll();
    showResult(null);
    onResult?.(null);
    try {
      const result = await un.trace({
        namedTraceConfigurationGlobalId: state.configId,
        traceLocations: state.locations.map((l) => l.traceLocation),
        outSpatialReference: view.spatialReference,
      });
      state.lastResult = {
        config: cfg,
        result,
        traceLocations: state.locations.map((l) => l.traceLocation.clone()),
        locations: state.locations.map((l) => l.traceLocation.toJSON()),
      };
      showResult(result, cfg);
      await drawResult(result);
      if (window.app) window.app.lastTrace = state.lastResult;
      await onResult?.(state.lastResult);
      return state.lastResult;
    } catch (err) {
      console.error("[trace]", err);
      const detail = err.details?.messages?.join(" ") ?? "";
      setResultNotice("danger", `Trace gagal: ${err.message} ${detail}`.trim());
      throw new Error(`${err.message} ${detail}`.trim());
    } finally {
      runBtn.loading = false;
    }
  }
  runBtn.addEventListener("click", () => run().catch(() => {}));
  clearBtn.addEventListener("click", clear);

  $("zoom-result").addEventListener("click", () => {
    if (resultLayer.graphics.length) view.goTo(resultLayer.graphics.toArray()).catch(() => {});
  });

  // Named trace configuration memakai result type miliknya sendiri (server mengabaikan resultTypes dari klien),
  // jadi aggregatedGeometry sering kosong → geometri diambil dari elemen hasil, di-query per layer.
  async function drawResult(result) {
    const ag = result.aggregatedGeometry;
    if (ag?.line || ag?.multipoint || ag?.polygon) {
      if (ag.polygon) resultLayer.add(new Graphic({ geometry: ag.polygon, symbol: SYMBOLS.polygon }));
      if (ag.line) resultLayer.add(new Graphic({ geometry: ag.line, symbol: SYMBOLS.line }));
      if (ag.multipoint) resultLayer.add(new Graphic({ geometry: ag.multipoint, symbol: SYMBOLS.point }));
      return;
    }
    const infos = un.getObjectIdsFromElements(result.elements ?? []);
    await Promise.all(
      infos.map(async ({ layerUrl, objectIds }) => {
        const layer = webmap.allLayers.find((l) => isQueryLayer(l) && `${l.url}/${l.layerId}` === layerUrl);
        if (!layer || !objectIds.length) return;
        for (let i = 0; i < objectIds.length; i += 1000) {
          const fs = await layer.queryFeatures({
            objectIds: objectIds.slice(i, i + 1000),
            returnGeometry: true,
            outFields: [],
            outSpatialReference: view.spatialReference,
          });
          resultLayer.addMany(
            fs.features.map((f) => {
              const t = f.geometry?.type;
              return new Graphic({ geometry: f.geometry, symbol: t === "polyline" ? SYMBOLS.line : t === "polygon" ? SYMBOLS.polygon : SYMBOLS.point });
            }),
          );
        }
      }),
    );
  }

  function setResultNotice(kind, text) {
    const n = $("trace-summary");
    n.kind = kind;
    n.open = true;
    n.querySelector("[slot=message]").textContent = text;
  }

  /** Ringkas elemen hasil: per network source → per asset group (jumlah fitur unik; satu pipa bisa terdiri dari beberapa edge). */
  function groupElements(elements) {
    const groups = new Map();
    const seen = new Set();
    for (const e of elements) {
      if (seen.has(e.globalId)) continue;
      seen.add(e.globalId);
      const src = groups.get(e.networkSourceId) ?? { title: sourceTitle(e.networkSourceId), total: 0, assetGroups: new Map() };
      src.total++;
      const agName = describe(e).assetGroup;
      src.assetGroups.set(agName, (src.assetGroups.get(agName) ?? 0) + 1);
      groups.set(e.networkSourceId, src);
    }
    return [...groups.values()].sort((a, b) => b.total - a.total);
  }

  function showResult(result, cfg) {
    const list = $("trace-results");
    list.replaceChildren();
    $("zoom-result").disabled = !result;
    if (!result) {
      $("trace-summary").open = false;
      return;
    }
    const elements = result.elements ?? [];
    const groups = groupElements(elements);
    const featureCount = groups.reduce((n, g) => n + g.total, 0);
    const warn = [result.startingPointsIgnored ? "sebagian titik awal diabaikan" : "", ...(result.warnings ?? [])].filter(Boolean);
    setResultNotice(
      elements.length ? (warn.length ? "warning" : "success") : "warning",
      `${cfg?.title ?? "Trace"}: ${featureCount} fitur (${elements.length} elemen jaringan) dari ${groups.length} layer.${warn.length ? " Peringatan: " + warn.join("; ") : ""}`,
    );
    for (const g of groups) {
      const parent = document.createElement("calcite-list-item");
      parent.label = g.title;
      parent.open = true;
      const chip = document.createElement("calcite-chip");
      chip.slot = "content-end";
      chip.scale = "s";
      chip.textContent = String(g.total);
      parent.appendChild(chip);
      for (const [name, count] of [...g.assetGroups].sort((a, b) => b[1] - a[1])) {
        const child = document.createElement("calcite-list-item");
        child.label = name;
        child.description = `${count} fitur`;
        parent.appendChild(child);
      }
      list.appendChild(parent);
    }
  }

  refresh();
  Object.assign(state, { addLocation, setConfig, clear, run, groupElements, zoomToResult: () => $("zoom-result").click() });
  return state;
}
