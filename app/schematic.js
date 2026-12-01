// UN.4/UN.5 — Schematic diagram dari hasil trace (Network Diagram, seperti "Make diagram" di ArcGIS Pro).
// SDK JS tidak punya kelas Network Diagram → REST NetworkDiagramServer lewat esriRequest (token GIS dari IdentityManager):
//  1. createDiagramFromFeatures (initialFeatures = GlobalID hasil trace terakhir, template mis. ExpandContainers)
//     cadangan: createDiagramFromTraceLocations (template tanpa aturan trace hanya memuat fitur titik awal)
//  2. diagrams/<nama>/applyLayout (Smart Tree / Force Directed / Compression / posisi geografis)
//  3. tampil lewat MapImageLayer → diagrams/<nama>/map (simbologi junction dari server, sama dengan Pro)
//  4. queryDiagramContent (geometri + atribut) → layer klien di atas/bawah gambar server:
//     edge tebal (warna per asset group), junction dengan label Asset ID, klik → sorot fitur di peta utama (UN.5)
//  5. diagram sementara dihapus (deleteDiagram) saat diganti / panel ditutup
import { isQueryLayer } from "./un-source.js";
const [esriRequest, ArcGISMap, MapView, MapImageLayer, FeatureLayer, GraphicsLayer, Graphic] = await $arcgis.import([
  "@arcgis/core/request.js",
  "@arcgis/core/Map.js",
  "@arcgis/core/views/MapView.js",
  "@arcgis/core/layers/MapImageLayer.js",
  "@arcgis/core/layers/FeatureLayer.js",
  "@arcgis/core/layers/GraphicsLayer.js",
  "@arcgis/core/Graphic.js",
]);

const FALLBACK_TEMPLATES = ["Basic", "ExpandContainers", "CollapseContainers"];
const DEFAULT_TEMPLATE_FALLBACK = "ExpandContainers";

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

// Warna edge: config un.diagram.edgeColors per asset group (data GeoInnovation: hijau = Water Main, oranye = Service), lainnya otomatis
const AUTO_COLORS = ["#34ac46", "#f5821f", "#0079c2", "#6b1978", "#da4d1e", "#00a0a0", "#83a338", "#8a5a00"];
const EDGE_DEFAULT = [0, 121, 194];
const HILITE = [0, 229, 255];

const hiliteSymbol = (t) =>
  t === "polyline"
    ? { type: "simple-line", color: [...HILITE, 0.9], width: 8 }
    : t === "polygon"
      ? { type: "simple-fill", color: [...HILITE, 0.25], outline: { color: HILITE, width: 3 } }
      : { type: "simple-marker", style: "circle", size: 24, color: [...HILITE, 0.25], outline: { color: HILITE, width: 3 } };

const restType = (t) => (t === "barrier" ? "barrier" : t === "stopping-point" ? "stoppingPoint" : "startingPoint");
const braced = (g) => (g.startsWith("{") ? g : `{${g}}`).toUpperCase();

const ELEMENT_FIELDS = [
  { name: "oid", type: "oid" },
  { name: "gid", type: "string" },
  { name: "sourceId", type: "integer" },
  { name: "sourceName", type: "string" },
  { name: "assetGroup", type: "string" },
  { name: "assetType", type: "string" },
  { name: "assetId", type: "string" },
];

export function setupSchematic({ mapEl, webmap, un, $, trace, diagramServer, options = {} }) {
  const DEFAULT_TEMPLATE = options.defaultTemplate ?? DEFAULT_TEMPLATE_FALLBACK;
  const edgeColors = options.edgeColors ?? {};
  const panel = $("schematic-panel");
  const btn = $("make-schematic");
  const tplSelect = $("schematic-template");
  const layoutSelect = $("schematic-layout");
  const notice = $("schematic-notice");
  const labelToggle = $("label-schematic");
  const state = { diagram: null, content: null, template: null, layout: null, source: null, selected: null };
  let view = null;
  let edgeLayer = null, junctionLayer = null, diagramHighlight = null;
  // GlobalID fitur jaringan (braced, uppercase) → { layer, graphics[] } elemen diagram; junction diutamakan.
  // Satu pipa bisa menjadi beberapa edge di diagram.
  const gidIndex = new Map();

  // Sorotan di peta utama
  const mapView = mapEl.view;
  const mapHiliteLayer = new GraphicsLayer({ title: "Pilihan diagram", listMode: "hide" });
  webmap.add(mapHiliteLayer);

  // Panel bawah menutupi bagian bawah peta utama → padding agar goTo memusatkan fitur di area yang terlihat
  const basePaddingBottom = mapView.padding?.bottom ?? 0;
  const syncMapPadding = () => {
    const { top, right, left } = mapView.padding; // padding adalah Accessor: spread tidak menyalin properti
    mapView.padding = { top, right, left, bottom: basePaddingBottom + (panel.hidden ? 0 : panel.offsetHeight) };
  };
  new ResizeObserver(syncMapPadding).observe(panel);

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
    gidIndex.clear();
    clearSelection();
    if (!name) return;
    try {
      await post("deleteDiagram", { name });
    } catch (err) {
      console.info("[schematic] deleteDiagram:", err.message);
    }
  }

  /** MapView kedua di panel bawah: edge klien (tebal) → gambar server → junction klien (label + klik). */
  async function show(diagramInfo) {
    const image = new MapImageLayer({ url: `${diagramServer}/diagrams/${diagramInfo.name}/map`, title: "Diagram" });
    await image.load();
    if (!view || view.spatialReference?.wkid !== image.spatialReference?.wkid) {
      view?.destroy();
      view = new MapView({
        container: $("schematic-view"),
        map: new ArcGISMap(),
        spatialReference: image.spatialReference,
        constraints: { rotationEnabled: false, snapToZoom: false },
        ui: { components: ["zoom"] },
        highlights: [{ name: "default", color: HILITE, haloOpacity: 1, fillOpacity: 0.35 }],
      });
      view.on("click", onDiagramClick);
      view.on("pointer-move", onDiagramHover);
    }
    view.map.removeAll();
    view.map.add(image);
    await view.when();
    await loadContent();
    await zoomToDiagram(diagramInfo);
  }

  /** Geometri + atribut elemen diagram → layer klien (dipanggil lagi setelah ganti layout). */
  async function loadContent() {
    state.content = await post(`diagrams/${state.diagram.name}/queryDiagramContent`, {
      addDiagramInfo: false,
      addGeometries: true,
      addAttributes: true,
      addAggregations: false,
      useValueNames: true,
    });
    const content = state.content;
    const sr = view.spatialReference;
    const sourceName = new Map(Object.entries(content.sourceMapping ?? {}).map(([k, v]) => [v, k]));
    let oid = 1;
    const toGraphic = (el, geometry) => {
      const a = el.attributes ?? {};
      return new Graphic({
        geometry: { ...geometry, spatialReference: sr },
        attributes: {
          oid: oid++,
          gid: el.assocGlobalID ?? a["Global ID"] ?? "",
          sourceId: el.assocSourceID,
          sourceName: sourceName.get(el.assocSourceID) ?? "",
          assetGroup: a["Asset group"] ?? "",
          assetType: a["Asset type"] ?? "",
          assetId: a["Asset ID"] ?? "",
        },
      });
    };

    const edges = (content.edges ?? []).filter((e) => e.geometry?.paths).map((e) => toGraphic(e, { type: "polyline", paths: e.geometry.paths }));
    const junctions = (content.junctions ?? []).filter((j) => j.geometry).map((j) => toGraphic(j, { type: "point", x: j.geometry.x, y: j.geometry.y }));

    if (edgeLayer) view.map.remove(edgeLayer);
    if (junctionLayer) view.map.remove(junctionLayer);
    diagramHighlight?.remove();
    diagramHighlight = null;

    edgeLayer = new FeatureLayer({
      title: "Edge diagram",
      source: edges,
      geometryType: "polyline",
      spatialReference: sr,
      objectIdField: "oid",
      fields: ELEMENT_FIELDS,
      outFields: ["*"],
      renderer: {
        type: "unique-value",
        field: "assetGroup",
        defaultSymbol: { type: "simple-line", color: EDGE_DEFAULT, width: 3 },
        // Warna dari config (un.diagram.edgeColors); asset group lain mendapat warna palet otomatis
        uniqueValueInfos: [...new Set(edges.map((g) => g.attributes.assetGroup).filter(Boolean))].map((value, i) => ({
          value,
          symbol: { type: "simple-line", color: edgeColors[value] ?? AUTO_COLORS[i % AUTO_COLORS.length], width: 3 },
        })),
      },
    });
    junctionLayer = new FeatureLayer({
      title: "Junction diagram",
      source: junctions,
      geometryType: "point",
      spatialReference: sr,
      objectIdField: "oid",
      fields: ELEMENT_FIELDS,
      outFields: ["*"],
      // Simbol hampir transparan: gambar server tetap terlihat, titik tetap bisa diklik
      renderer: { type: "simple", symbol: { type: "simple-marker", size: 18, color: [255, 255, 255, 0.01], outline: { color: [0, 0, 0, 0], width: 0 } } },
      labelsVisible: labelToggle.active,
      labelingInfo: [
        {
          labelExpressionInfo: { expression: "IIf(IsEmpty($feature.assetId), $feature.assetGroup, $feature.assetId)" },
          labelPlacement: "above-center",
          deconflictionStrategy: "static",
          symbol: {
            type: "text",
            color: [50, 50, 50],
            haloColor: "white",
            haloSize: 1.5,
            font: { size: 8, family: "Avenir Next LT Pro" },
          },
        },
      ],
    });
    gidIndex.clear();
    const index = (layer, graphics) => {
      for (const g of graphics) {
        const key = braced(g.attributes.gid);
        const entry = gidIndex.get(key);
        if (entry?.layer === layer) entry.graphics.push(g);
        else gidIndex.set(key, { layer, graphics: [g] });
      }
    };
    index(edgeLayer, edges);
    index(junctionLayer, junctions);
    // Urutan: edge klien di bawah gambar server, junction klien di atas
    view.map.add(edgeLayer, 0);
    view.map.add(junctionLayer);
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
    return `${trace.lastResult?.config?.title ?? "Trace"} · ${state.template} · ${state.layout?.label ?? "-"} · dari ${state.source}: ${d.junctionCount ?? "?"} junction, ${d.edgeCount ?? "?"} edge, ${d.containerCount ?? 0} container. Klik titik/garis untuk menyorot di peta.`;
  }

  // --- Klik elemen diagram → sorot di diagram dan di peta utama ---
  async function hitElement(evt) {
    const hit = await view.hitTest(evt, { include: [junctionLayer, edgeLayer].filter(Boolean) });
    // Prioritas junction (titik) di atas edge
    const results = hit.results.filter((r) => r.type === "graphic");
    return results.find((r) => r.layer === junctionLayer) ?? results[0];
  }

  async function onDiagramHover(evt) {
    if (!junctionLayer) return;
    const r = await hitElement(evt).catch(() => null);
    view.container.style.cursor = r ? "pointer" : "";
  }

  async function onDiagramClick(evt) {
    if (!junctionLayer) return;
    const r = await hitElement(evt);
    if (!r) {
      clearSelection();
      return;
    }
    const attrs = r.graphic.attributes;
    const same = gidIndex.get(braced(attrs.gid));
    await highlightInDiagram(r.layer, same?.layer === r.layer ? same.graphics.map((g) => g.attributes.oid) : [attrs.oid], attrs);
    await highlightOnMap(attrs);
  }

  async function highlightInDiagram(layer, oids, attrs) {
    const layerView = await view.whenLayerView(layer);
    diagramHighlight?.remove();
    diagramHighlight = layerView.highlight(oids);
    state.selected = attrs;
  }

  // --- Klik fitur di peta utama (mode "Pilih") → sorot di peta dan di diagram ---
  const attrOf = (g, name) => {
    const key = Object.keys(g.attributes ?? {}).find((k) => k.toLowerCase() === name);
    return key ? g.attributes[key] : undefined;
  };

  mapView.on("click", async (evt) => {
    if ($("pick-mode").value !== "select") return;
    const hit = await mapView.hitTest(evt);
    const candidates = hit.results.filter(
      (r) => r.type === "graphic" && r.graphic.layer && un.isUtilityLayer(r.graphic.layer) && attrOf(r.graphic, "globalid"),
    );
    if (!candidates.length) {
      clearSelection();
      return;
    }
    // Utamakan fitur yang ada di diagram (klik bisa mengenai beberapa layer bertumpuk, mis. Water Network di atas pipa)
    const inDiagram = candidates.map((r) => ({ r, el: gidIndex.get(braced(attrOf(r.graphic, "globalid"))) })).find((c) => c.el);
    if (inDiagram && view) {
      const { layer, graphics } = inDiagram.el;
      const attrs = graphics[0].attributes;
      await highlightInDiagram(layer, graphics.map((g) => g.attributes.oid), attrs);
      // Pusatkan diagram pada seluruh elemen fitur ini (skala dipertahankan)
      const extent = graphics.reduce((ext, g) => (g.geometry.type === "point" ? ext : ext ? ext.union(g.geometry.extent) : g.geometry.extent.clone()), null);
      view.goTo({ target: extent ? extent.center : graphics[0].geometry }, { duration: 400 }).catch(() => {});
      await highlightOnMap(attrs, { zoom: false });
      return;
    }
    // Tidak ada di diagram: sorot di peta saja
    const g = candidates[0].graphic;
    diagramHighlight?.remove();
    diagramHighlight = null;
    mapHiliteLayer.removeAll();
    mapHiliteLayer.add(new Graphic({ geometry: g.geometry, symbol: hiliteSymbol(g.geometry.type) }));
    const name = attrOf(g, "assetid") || g.layer.title;
    setNotice("warning", state.diagram ? `${name} tidak ada di schematic (di luar hasil trace).` : `${name} dipilih. Buat schematic untuk melihatnya di diagram.`);
  });

  function clearSelection() {
    diagramHighlight?.remove();
    diagramHighlight = null;
    mapHiliteLayer.removeAll();
    state.selected = null;
    if (state.diagram) setNotice("success", summary());
  }

  /** Cari fitur jaringan (assocSourceID + assocGlobalID) di layer peta utama, sorot dan zoom. */
  async function highlightOnMap(attrs, { zoom = true } = {}) {
    mapHiliteLayer.removeAll();
    const name = attrs.assetId || attrs.assetGroup || attrs.gid;
    const layerId = un.getLayerIdBySourceId(attrs.sourceId);
    const layer = webmap.allLayers.find((l) => isQueryLayer(l) && l.layerId === layerId && un.isUtilityLayer(l));
    if (!layer || !attrs.gid) {
      setNotice("warning", `${name}: layer sumber tidak ditemukan di peta.`);
      return;
    }
    try {
      const fs = await layer.queryFeatures({
        where: `globalid = '${braced(attrs.gid)}'`,
        returnGeometry: true,
        outFields: ["objectid"],
        outSpatialReference: mapView.spatialReference,
      });
      const f = fs.features[0];
      if (!f?.geometry) {
        setNotice("warning", `${name}: fitur tidak ditemukan di layer ${layer.title}.`);
        return;
      }
      const t = f.geometry.type;
      mapHiliteLayer.add(new Graphic({ geometry: f.geometry, symbol: hiliteSymbol(t) }));
      if (zoom) {
        const target = t === "point" ? { target: f.geometry, scale: Math.min(mapView.scale, 1500) } : { target: f.geometry.extent.clone().expand(2.5) };
        mapView.goTo(target).catch(() => {});
      }
      setNotice("info", `Dipilih: ${name} · ${attrs.assetGroup}${attrs.assetType ? " / " + attrs.assetType : ""} · ${layer.title} OID ${f.attributes.objectid ?? "?"}`);
    } catch (err) {
      console.error("[schematic] sorot peta", err);
      setNotice("danger", `Gagal menyorot ${name}: ${err.message}`);
    }
  }

  // --- Buat diagram dari trace terakhir ---
  /** @param {{ layout?: string }} [opts] nilai layout (mis. "ForceDirectedDiagramLayout"); default pilihan dropdown */
  async function create(opts = {}) {
    const last = trace.lastResult;
    if (!last) return;
    if (typeof opts.layout === "string" && LAYOUTS.some((l) => l.value === opts.layout)) layoutSelect.value = opts.layout;
    btn.loading = true;
    panel.hidden = false;
    panel.collapsed = false;
    requestAnimationFrame(syncMapPadding);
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
      clearSelection();
      view.map.layers.forEach((l) => l.type === "map-image" && l.refresh());
      await loadContent();
      await zoomToDiagram();
      setNotice("success", summary());
    } catch (err) {
      console.error("[schematic] applyLayout", err);
      setNotice("danger", `Layout gagal: ${err.message} ${err.details?.messages?.join(" ") ?? ""}`.trim());
    }
  });

  labelToggle.addEventListener("click", () => {
    labelToggle.active = !labelToggle.active;
    if (junctionLayer) junctionLayer.labelsVisible = labelToggle.active;
  });

  btn.addEventListener("click", create);
  $("zoom-schematic").addEventListener("click", () => zoomToDiagram());
  $("close-schematic").addEventListener("click", async () => {
    panel.hidden = true;
    syncMapPadding();
    view?.map.removeAll();
    edgeLayer = junctionLayer = null;
    setNotice("info", "");
    await deleteCurrent();
  });

  /** Dipanggil saat trace berubah: tombol aktif hanya bila ada hasil trace. */
  function update(lastTrace) {
    btn.disabled = !lastTrace;
  }

  loadTemplates();
  update(trace.lastResult);
  return { state, update, create, highlightOnMap, get view() { return view; } };
}
