// UN.4 — Schematic diagram dari hasil trace (spike).
// SDK JS belum punya kelas Network Diagram → REST NetworkDiagramServer lewat esriRequest (token GIS dari IdentityManager):
//  1. createDiagramFromFeatures (initialFeatures = GlobalID hasil trace terakhir)
//     cadangan: createDiagramFromTraceLocations (11.5+; template tanpa aturan trace hanya memuat fitur titik awal)
//  2. diagrams/<nama>/queryDiagramContent (addGeometries) → digambar sebagai SVG di panel bawah
//  3. diagram sementara dihapus (deleteDiagram) saat diganti / panel ditutup
// assocGlobalID tiap junction/edge disimpan untuk sinkron diagram ↔ peta (UN.5).
const [esriRequest] = await $arcgis.import(["@arcgis/core/request.js"]);

const FALLBACK_TEMPLATES = ["Basic", "ExpandContainers", "CollapseContainers"];
const PALETTE = ["#0079c2", "#34ac46", "#da4d1e", "#6b1978", "#edd317", "#00a0a0", "#83a338", "#8a5a00"];
const SVG_NS = "http://www.w3.org/2000/svg";

const restType = (t) => (t === "barrier" ? "barrier" : t === "stopping-point" ? "stoppingPoint" : "startingPoint");
const braced = (g) => (g.startsWith("{") ? g : `{${g}}`).toUpperCase();

export function setupSchematic({ webmap, un, $, trace, diagramServer }) {
  const panel = $("schematic-panel");
  const btn = $("make-schematic");
  const tplSelect = $("schematic-template");
  const notice = $("schematic-notice");
  const host = $("schematic-svg");
  const legend = $("schematic-legend");
  const state = { diagram: null, content: null, source: null };

  const post = (op, query) => esriRequest(`${diagramServer}/${op}`, { method: "post", query: { f: "json", ...query } }).then((r) => r.data);

  function setNotice(kind, text) {
    notice.kind = kind;
    notice.open = !!text;
    notice.querySelector("[slot=message]").textContent = text ?? "";
  }

  // --- Template dari root NetworkDiagramServer ---
  async function loadTemplates() {
    let names = FALLBACK_TEMPLATES;
    try {
      const info = (await esriRequest(diagramServer, { query: { f: "json" } })).data;
      const list = info.templates ?? info.diagramTemplates ?? [];
      const parsed = list.map((t) => (typeof t === "string" ? t : t.name)).filter(Boolean);
      if (parsed.length) names = parsed;
    } catch (err) {
      console.warn("[schematic] template tidak terbaca, pakai default", err);
    }
    tplSelect.replaceChildren(
      ...names.map((n) => {
        const o = document.createElement("calcite-option");
        o.value = n;
        o.textContent = n;
        if (n === "Basic") o.selected = true;
        return o;
      }),
    );
  }

  async function deleteCurrent() {
    const name = state.diagram?.name;
    state.diagram = null;
    state.content = null;
    if (!name) return;
    try {
      await post("deleteDiagram", { name });
    } catch (err) {
      console.info("[schematic] deleteDiagram (diagram sementara):", err.message);
    }
  }

  // --- Buat diagram dari trace terakhir ---
  async function create() {
    const last = trace.lastResult;
    if (!last) return;
    btn.loading = true;
    setNotice("info", "Membuat diagram…");
    host.replaceChildren();
    legend.replaceChildren();
    panel.hidden = false;
    panel.collapsed = false;
    await deleteCurrent();
    const template = tplSelect.value || "Basic";
    try {
      // Template Basic/ExpandContainers tidak menjalankan trace: createDiagramFromTraceLocations hanya memuat fitur
      // titik awal (uji 1 Des: 2 junction, 1 edge). Jadi diagram dibuat dari GlobalID hasil trace; lokasi trace = cadangan.
      let created;
      const ids = [...new Set((last.result.elements ?? []).map((e) => braced(e.globalId)))];
      try {
        if (!ids.length) throw new Error("Hasil trace kosong");
        created = await post("createDiagramFromFeatures", { template, initialFeatures: JSON.stringify(ids) });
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
        created = await post("createDiagramFromTraceLocations", { template, traceLocations: JSON.stringify(traceLocations) });
        state.source = "lokasi trace";
      }
      state.diagram = created.diagramInfo ?? created;
      if (!state.diagram?.name) throw new Error("Respons tidak berisi diagramInfo.name");

      state.content = await post(`diagrams/${state.diagram.name}/queryDiagramContent`, {
        addDiagramInfo: false,
        addGeometries: true,
        addAttributes: false,
        addAggregations: false,
        useValueNames: true,
      });
      render(state.content);
      const d = state.diagram;
      setNotice(
        "success",
        `${last.config?.title ?? "Trace"} · template ${template} · dari ${state.source}: ${d.junctionCount ?? "?"} junction, ${d.edgeCount ?? "?"} edge, ${d.containerCount ?? 0} container.`,
      );
      if (window.app) window.app.lastDiagram = { info: state.diagram, content: state.content, template, source: state.source };
    } catch (err) {
      console.error("[schematic]", err);
      const detail = err.details?.messages?.join(" ") ?? "";
      setNotice("danger", `Diagram gagal: ${err.message} ${detail}`.trim());
    } finally {
      btn.loading = false;
    }
  }

  // --- Gambar isi diagram sebagai SVG (y dibalik; warna per network source) ---
  function render(content) {
    const containers = content.containers ?? [];
    const edges = content.edges ?? [];
    const junctions = content.junctions ?? [];
    const sourceName = new Map(
      Object.entries(content.sourceMapping ?? {}).map(([k, v]) => (typeof v === "number" ? [v, k] : [Number(k), String(v)])),
    );
    const colors = new Map();
    const colorOf = (sid) => {
      if (!colors.has(sid)) colors.set(sid, PALETTE[colors.size % PALETTE.length]);
      return colors.get(sid);
    };

    // Batas dari geometri (diagramExtent tidak selalu ikut)
    let xmin = Infinity, ymin = Infinity, xmax = -Infinity, ymax = -Infinity;
    const grow = (x, y) => {
      if (x < xmin) xmin = x;
      if (x > xmax) xmax = x;
      if (y < ymin) ymin = y;
      if (y > ymax) ymax = y;
    };
    for (const j of junctions) if (j.geometry) grow(j.geometry.x, j.geometry.y);
    for (const e of edges) for (const p of e.geometry?.paths ?? []) for (const [x, y] of p) grow(x, y);
    for (const c of containers) for (const r of c.geometry?.rings ?? []) for (const [x, y] of r) grow(x, y);
    if (!isFinite(xmin)) {
      host.textContent = "Diagram kosong.";
      return;
    }
    const w = xmax - xmin || 1, h = ymax - ymin || 1;
    const pad = Math.max(w, h) * 0.05;
    const unit = Math.max(w, h) / 300; // ukuran simbol relatif terhadap diagram
    const tx = (x) => x - xmin + pad;
    const ty = (y) => ymax - y + pad;

    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", `0 0 ${w + 2 * pad} ${h + 2 * pad}`);
    svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
    const el = (tag, attrs, title) => {
      const n = document.createElementNS(SVG_NS, tag);
      for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
      if (title) {
        const t = document.createElementNS(SVG_NS, "title");
        t.textContent = title;
        n.appendChild(t);
      }
      return n;
    };
    const label = (item) => `${sourceName.get(item.assocSourceID) ?? `Source ${item.assocSourceID}`}\n${item.assocGlobalID ?? ""}`;

    for (const c of containers) {
      const d = (c.geometry?.rings ?? []).map((r) => "M" + r.map(([x, y]) => `${tx(x)},${ty(y)}`).join("L") + "Z").join("");
      if (d) svg.appendChild(el("path", { d, class: "dg-container", "stroke-width": unit * 0.6, "data-gid": c.assocGlobalID ?? "" }, label(c)));
    }
    for (const e of edges) {
      const d = (e.geometry?.paths ?? []).map((p) => "M" + p.map(([x, y]) => `${tx(x)},${ty(y)}`).join("L")).join("");
      if (d) svg.appendChild(el("path", { d, class: "dg-edge", stroke: colorOf(e.assocSourceID), "stroke-width": unit, "data-gid": e.assocGlobalID ?? "" }, label(e)));
    }
    for (const j of junctions) {
      if (!j.geometry) continue;
      svg.appendChild(
        el("circle", { cx: tx(j.geometry.x), cy: ty(j.geometry.y), r: unit * 1.6, class: "dg-junction", fill: colorOf(j.assocSourceID), "stroke-width": unit * 0.4, "data-gid": j.assocGlobalID ?? "" }, label(j)),
      );
    }
    host.replaceChildren(svg);
    enablePanZoom(svg);

    legend.replaceChildren(
      ...[...colors].map(([sid, color]) => {
        const s = document.createElement("span");
        s.className = "dg-legend-item";
        s.innerHTML = `<span class="swatch" style="background:${color}"></span>`;
        s.append(sourceName.get(sid) ?? `Source ${sid}`);
        return s;
      }),
    );
  }

  /** Zoom roda mouse + geser dengan drag, lewat viewBox. */
  function enablePanZoom(svg) {
    const vb = svg.viewBox.baseVal;
    const home = { x: vb.x, y: vb.y, width: vb.width, height: vb.height };
    svg.addEventListener("wheel", (evt) => {
      evt.preventDefault();
      const k = evt.deltaY > 0 ? 1.2 : 1 / 1.2;
      const r = svg.getBoundingClientRect();
      const px = vb.x + ((evt.clientX - r.left) / r.width) * vb.width;
      const py = vb.y + ((evt.clientY - r.top) / r.height) * vb.height;
      vb.x = px - (px - vb.x) * k;
      vb.y = py - (py - vb.y) * k;
      vb.width *= k;
      vb.height *= k;
    }, { passive: false });
    let drag = null;
    svg.addEventListener("pointerdown", (evt) => {
      drag = { x: evt.clientX, y: evt.clientY };
      svg.setPointerCapture(evt.pointerId);
    });
    svg.addEventListener("pointermove", (evt) => {
      if (!drag) return;
      const r = svg.getBoundingClientRect();
      const s = Math.max(vb.width / r.width, vb.height / r.height);
      vb.x -= (evt.clientX - drag.x) * s;
      vb.y -= (evt.clientY - drag.y) * s;
      drag = { x: evt.clientX, y: evt.clientY };
    });
    svg.addEventListener("pointerup", () => (drag = null));
    svg.addEventListener("dblclick", () => Object.assign(vb, home));
  }

  btn.addEventListener("click", create);
  $("close-schematic").addEventListener("click", async () => {
    panel.hidden = true;
    host.replaceChildren();
    legend.replaceChildren();
    setNotice("info", "");
    await deleteCurrent();
  });

  /** Dipanggil saat trace berubah: tombol aktif hanya bila ada hasil trace. */
  function update(lastTrace) {
    btn.disabled = !lastTrace;
  }

  loadTemplates();
  update(trace.lastResult);
  return { state, update, create };
}
