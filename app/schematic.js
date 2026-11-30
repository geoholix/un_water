// UN.4 — Schematic diagram dari hasil trace (Network Diagram, seperti "Make diagram" di ArcGIS Pro).
// SDK JS tidak punya kelas Network Diagram → REST NetworkDiagramServer lewat esriRequest (token GIS dari IdentityManager):
//  1. createDiagramFromFeatures (initialFeatures = GlobalID hasil trace terakhir, template mis. ExpandContainers)
//     cadangan: createDiagramFromTraceLocations (template tanpa aturan trace hanya memuat fitur titik awal)
//  2. diagrams/<nama>/applyLayout (Smart Tree / Force Directed / Compression / posisi geografis)
//  3. tampil lewat MapImageLayer → diagrams/<nama>/map (simbologi diagram dari server, sama dengan Pro)
//  4. queryDiagramContent (tanpa geometri) → assocGlobalID per junction/edge untuk sinkron diagram ↔ peta (UN.5)
//  5. diagram sementara dihapus (deleteDiagram) saat diganti / panel ditutup
const [esriRequest, Map, MapView, MapImageLayer] = await $arcgis.import([
  "@arcgis/core/request.js",
  "@arcgis/core/Map.js",
  "@arcgis/core/views/MapView.js",
  "@arcgis/core/layers/MapImageLayer.js",
]);

const FALLBACK_TEMPLATES = ["Basic", "ExpandContainers", "CollapseContainers"];
const DEFAULT_TEMPLATE = "ExpandContainers";

// propertySetItems dari Appendix "Diagram layout property set objects" (REST API)
const LAYOUTS = [
  { value: "SmartTreeDiagramLayout", label: "Smart Tree" },
  {
    value: "ForceDirectedDiagramLayout",
    label: "Force Directed",
    params: ["are_containers_preserved", true, "is_active", false, "iterations_number", 20, "repel_factor", 1, "degree_freedom", 2],
  },
  {
    value: "CompressionDiagramLayout",
    label: "Compression",
    params: ["are_containers_preserved", true, "is_active", false, "grouping_distance", 20, "vertices_removal_rule", 2],
  },
  { value: "", label: "Posisi geografis (tanpa layout)" },
];

const restType = (t) => (t === "barrier" ? "barrier" : t === "stopping-point" ? "stoppingPoint" : "startingPoint");
const braced = (g) => (g.startsWith("{") ? g : `{${g}}`).toUpperCase();

export function setupSchematic({ $, trace, diagramServer }) {
  const panel = $("schematic-panel");
  const btn = $("make-schematic");
  const tplSelect = $("schematic-template");
  const layoutSelect = $("schematic-layout");
  const notice = $("schematic-notice");
  const state = { diagram: null, content: null, template: null, layout: null, source: null };
  let view = null;

  const post = (op, query) => esriRequest(`${diagramServer}/${op}`, { method: "post", query: { f: "json", ...query } }).then((r) => r.data);

  function setNotice(kind, text) {
    notice.kind = kind;
    notice.open = !!text;
    notice.querySelector("[slot=message]").textContent = text ?? "";
  }

  const fillSelect = (select, items, selected) =>
    select.replaceChildren(
      ...items.map(({ value, label }) => {
        const o = document.createElement("calcite-option");
        o.value = value;
        o.textContent = label;
        o.selected = value === selected;
        return o;
      }),
    );

  // --- Template dari root NetworkDiagramServer ---
  async function loadTemplates() {
    let names = FALLBACK_TEMPLATES;
    try {
      const info = (await esriRequest(diagramServer, { query: { f: "json" } })).data;
      const parsed = (info.templates ?? info.diagramTemplates ?? []).map((t) => (typeof t === "string" ? t : t.name)).filter(Boolean);
      if (parsed.length) names = parsed;
    } catch (err) {
      console.warn("[schematic] template tidak terbaca, pakai default", err);
    }
    fillSelect(tplSelect, names.map((n) => ({ value: n, label: n })), names.includes(DEFAULT_TEMPLATE) ? DEFAULT_TEMPLATE : names[0]);
  }
  fillSelect(layoutSelect, LAYOUTS, LAYOUTS[0].value);

  async function deleteCurrent() {
    const name = state.diagram?.name;
    state.diagram = null;
    state.content = null;
    if (!name) return;
    try {
      await post("deleteDiagram", { name });
    } catch (err) {
      console.info("[schematic] deleteDiagram:", err.message);
    }
  }

  /** MapView kedua di panel bawah; satu MapImageLayer per diagram. */
  async function show(diagramInfo) {
    const layer = new MapImageLayer({ url: `${diagramServer}/diagrams/${diagramInfo.name}/map`, title: "Diagram" });
    await layer.load();
    if (!view || view.spatialReference?.wkid !== layer.spatialReference?.wkid) {
      view?.destroy();
      view = new MapView({
        container: $("schematic-view"),
        map: new Map(),
        spatialReference: layer.spatialReference,
        constraints: { rotationEnabled: false, snapToZoom: false },
        ui: { components: ["zoom"] },
      });
    }
    view.map.removeAll();
    view.map.add(layer);
    await view.when();
    await zoomToDiagram(diagramInfo);
  }

  async function zoomToDiagram(info = state.diagram) {
    const e = info?.diagramExtent;
    if (!view || !e) return;
    const pad = Math.max(e.xmax - e.xmin, e.ymax - e.ymin) * 0.06 || 10;
    await view
      .goTo({ xmin: e.xmin - pad, ymin: e.ymin - pad, xmax: e.xmax + pad, ymax: e.ymax + pad, spatialReference: e.spatialReference }, { animate: false })
      .catch(() => {});
  }

  async function applyLayout() {
    const layout = LAYOUTS.find((l) => l.value === layoutSelect.value) ?? LAYOUTS[0];
    state.layout = layout;
    if (!layout.value) return;
    const q = { layoutName: layout.value };
    if (layout.params) q.layoutParams = JSON.stringify({ type: "PropertySet", propertySetItems: layout.params });
    const res = await post(`diagrams/${state.diagram.name}/applyLayout`, q);
    if (res.diagramInfo) state.diagram = { ...state.diagram, ...res.diagramInfo };
  }

  function summary() {
    const d = state.diagram;
    return `${trace.lastResult?.config?.title ?? "Trace"} · ${state.template} · ${state.layout?.label ?? "-"} · dari ${state.source}: ${d.junctionCount ?? "?"} junction, ${d.edgeCount ?? "?"} edge, ${d.containerCount ?? 0} container.`;
  }

  // --- Buat diagram dari trace terakhir ---
  async function create() {
    const last = trace.lastResult;
    if (!last) return;
    btn.loading = true;
    panel.hidden = false;
    panel.collapsed = false;
    setNotice("info", "Membuat diagram…");
    await deleteCurrent();
    state.template = tplSelect.value || DEFAULT_TEMPLATE;
    try {
      // createDiagramFromTraceLocations tidak menjalankan trace (uji 1 Des: hanya fitur titik awal) → pakai GlobalID hasil trace.
      let created;
      const ids = [...new Set((last.result.elements ?? []).map((e) => braced(e.globalId)))];
      try {
        if (!ids.length) throw new Error("Hasil trace kosong");
        created = await post("createDiagramFromFeatures", { template: state.template, initialFeatures: JSON.stringify(ids) });
        state.source = `${ids.length} fitur hasil trace`;
      } catch (err) {
        console.warn("[schematic] createDiagramFromFeatures gagal → createDiagramFromTraceLocations", err);
        const traceLocations = last.traceLocations.map((tl) => ({
          traceLocationType: restType(tl.type),
          globalId: braced(tl.globalId),
          ...(tl.terminalId != null ? { terminalId: tl.terminalId } : {}),
          ...(tl.percentAlong != null ? { percentAlong: tl.percentAlong } : {}),
          isFilterBarrier: !!tl.isFilterBarrier,
        }));
        created = await post("createDiagramFromTraceLocations", { template: state.template, traceLocations: JSON.stringify(traceLocations) });
        state.source = "lokasi trace";
      }
      state.diagram = created.diagramInfo ?? created;
      if (!state.diagram?.name) throw new Error("Respons tidak berisi diagramInfo.name");

      setNotice("info", "Menerapkan layout…");
      await applyLayout();
      await show(state.diagram);
      setNotice("success", summary());

      state.content = await post(`diagrams/${state.diagram.name}/queryDiagramContent`, {
        addDiagramInfo: false,
        addGeometries: false,
        addAttributes: false,
        addAggregations: false,
      }).catch((err) => (console.warn("[schematic] queryDiagramContent", err), null));
      if (window.app) window.app.lastDiagram = { ...state, url: `${diagramServer}/diagrams/${state.diagram.name}` };
    } catch (err) {
      console.error("[schematic]", err);
      const detail = err.details?.messages?.join(" ") ?? "";
      setNotice("danger", `Diagram gagal: ${err.message} ${detail}`.trim());
    } finally {
      btn.loading = false;
    }
  }

  // Ganti layout pada diagram yang sudah ada (tanpa membuat ulang)
  layoutSelect.addEventListener("calciteSelectChange", async () => {
    if (!state.diagram || !view) return;
    setNotice("info", "Menerapkan layout…");
    try {
      await applyLayout();
      if (!state.layout.value) {
        // Posisi geografis: buat ulang diagram (layout tidak bisa dibatalkan)
        await create();
        return;
      }
      view.map.layers.forEach((l) => l.refresh?.());
      await zoomToDiagram();
      setNotice("success", summary());
    } catch (err) {
      console.error("[schematic] applyLayout", err);
      setNotice("danger", `Layout gagal: ${err.message} ${err.details?.messages?.join(" ") ?? ""}`.trim());
    }
  });

  btn.addEventListener("click", create);
  $("zoom-schematic").addEventListener("click", () => zoomToDiagram());
  $("close-schematic").addEventListener("click", async () => {
    panel.hidden = true;
    view?.map.removeAll();
    setNotice("info", "");
    await deleteCurrent();
  });

  /** Dipanggil saat trace berubah: tombol aktif hanya bila ada hasil trace. */
  function update(lastTrace) {
    btn.disabled = !lastTrace;
  }

  loadTemplates();
  update(trace.lastResult);
  return { state, update, create, get view() { return view; } };
}
