// F5.1/F5.2 — Agent "AquaTwin Network" untuk arcgis-assistant (custom SkillAgent, SDK 5.2 ai-components).
// Agent bawaan (navigation/data exploration/help) butuh web map dengan embeddings; peta jaringan UN berasal dari
// Enterprise (12.1) → dipakai custom agent saja (pola economicimpact/app/kg-agent.js), tanpa embeddings.
// Tool memakai fungsi app yang sama dengan UI (trace.js, impact.js, schematic.js): hasil terlihat di peta & panel.
// Model AI hanya MEMILIH tool & parameter; semua angka di jawaban berasal dari hasil tool.
import { isQueryLayer, layerIdOf } from "./un-source.js";

const [{ SkillAgent }, { FunctionTool }, { createSchema }] = await $arcgis.import([
  "@arcgis/ai-components/agent-utils/SkillAgent.js",
  "@arcgis/ai-components/agent-utils/tools/FunctionTool.js",
  "@arcgis/ai-components/agent-utils/createSchema.js",
]);

export const AGENT_ID = "aquatwin-network";

const quote = (v) => `'${String(v).replace(/'/g, "''")}'`;
const attr = (f, name) => {
  const key = Object.keys(f.attributes ?? {}).find((k) => k.toLowerCase() === name);
  return key ? f.attributes[key] : undefined;
};

/**
 * @param {object} app window.app: { mapEl, webmap, un, configs, net, trace, schematic }
 * @param {object} [opts]
 * @param {object} [opts.isolation] config un.isolation (nama trace config dampak)
 */
export async function buildAgent(app, { isolation = {} } = {}) {
  const { mapEl, webmap, un, configs, trace, schematic } = app;
  const view = mapEl.view;
  const configTitles = configs.map((c) => c.title);
  const utilityLayers = () =>
    webmap.allLayers.filter((l) => isQueryLayer(l) && un.isUtilityLayer(l) && l.fields?.some((f) => f.name.toLowerCase() === "assetid")).toArray();

  /** Cari fitur UN menurut asset ID (persis, lalu sebagian) di semua layer jaringan. */
  async function findFeatures(assetId, { limit = 10 } = {}) {
    const text = String(assetId ?? "").trim();
    if (!text) return [];
    const run = (where) =>
      Promise.all(
        utilityLayers().map((layer) =>
          layer
            .queryFeatures({ where, outFields: ["*"], returnGeometry: true, outSpatialReference: view.spatialReference, num: limit })
            .then((fs) => fs.features)
            .catch(() => []),
        ),
      ).then((r) => r.flat());
    let found = await run(`UPPER(assetid) = UPPER(${quote(text)})`);
    if (!found.length) found = await run(`UPPER(assetid) LIKE UPPER(${quote(`%${text}%`)})`);
    return found.slice(0, limit);
  }

  const describeFeature = (f) => ({
    layer: f.layer?.title,
    assetId: attr(f, "assetid") ?? null,
    objectId: attr(f, "objectid"),
    assetGroup: assetGroupName(f),
  });
  function assetGroupName(f) {
    const code = attr(f, "assetgroup");
    const sourceId = un.getSourceIdByLayerId?.(layerIdOf(f.layer));
    if (sourceId == null) return code;
    return trace.describe({ networkSourceId: sourceId, assetGroupCode: code }).assetGroup;
  }

  const zoomTo = (f) => {
    const g = f.geometry;
    const target = g.type === "point" ? { target: g, scale: Math.min(view.scale, 1500) } : { target: g.extent.clone().expand(2.5) };
    return view.goTo(target).catch(() => {});
  };

  // --- Tools ---
  const findTool = new FunctionTool({
    name: "cari_fitur",
    description:
      "Cari fitur jaringan air (pipa, valve, sambungan pelanggan, dll.) menurut asset ID, bawa peta ke fitur pertama dan sorot fitur itu. Mengembalikan daftar fitur yang cocok.",
    inputSchema: await createSchema({
      type: "object",
      properties: { assetId: { type: "string", description: "Asset ID persis atau sebagian, mis. 'Wtr-Mn-4259' atau 'Systm-Vlv-1446'" } },
      required: ["assetId"],
    }),
    execute: async ({ assetId }) => {
      const found = await findFeatures(assetId);
      if (!found.length) return JSON.stringify({ ditemukan: 0, pesan: `Tidak ada fitur dengan asset ID seperti '${assetId}'.` });
      app.agentContext = { tool: "cari_fitur", assetId: attr(found[0], "assetid"), layer: found[0].layer?.title };
      await zoomTo(found[0]);
      if (app.schematic?.highlightOnMap && found[0].layer) {
        const f = found[0];
        await app.schematic.highlightOnMap(
          { gid: attr(f, "globalid"), sourceId: un.getSourceIdByLayerId(layerIdOf(f.layer)), assetId: attr(f, "assetid"), assetGroup: assetGroupName(f) },
          { zoom: false },
        );
      }
      return JSON.stringify({ ditemukan: found.length, fitur: found.map(describeFeature) });
    },
  });

  const traceTool = new FunctionTool({
    name: "jalankan_trace",
    description:
      "Jalankan trace Utility Network dari satu atau beberapa fitur (asset ID) sebagai titik awal, opsional dengan barrier. Hasil tampil di peta dan panel trace. Untuk trace isolasi juga mengembalikan valve yang harus ditutup, pelanggan terdampak dan konsumsinya.",
    inputSchema: await createSchema({
      type: "object",
      properties: {
        titikAwal: { type: "array", items: { type: "string" }, description: "Asset ID fitur titik awal (minimal satu)" },
        konfigurasi: { type: "string", enum: configTitles, description: "Nama named trace configuration" },
        barrier: { type: "array", items: { type: "string" }, description: "Asset ID fitur barrier (opsional)" },
      },
      required: ["titikAwal", "konfigurasi"],
    }),
    execute: async ({ titikAwal, konfigurasi, barrier = [] }) => {
      const cfg = configs.find((c) => c.title.toLowerCase() === String(konfigurasi).toLowerCase());
      if (!cfg) return JSON.stringify({ error: `Trace configuration '${konfigurasi}' tidak ada. Pilihan: ${configTitles.join(", ")}` });
      trace.clear();
      trace.setConfig(cfg.globalId);
      const missing = [];
      for (const [ids, type] of [
        [titikAwal, "starting-point"],
        [barrier, "barrier"],
      ]) {
        for (const id of ids ?? []) {
          const f = (await findFeatures(id, { limit: 1 }))[0];
          if (!f) missing.push(id);
          else trace.addLocation(f, type);
        }
      }
      if (!trace.locations.some((l) => l.type === "starting-point")) {
        return JSON.stringify({ error: `Titik awal tidak ditemukan: ${missing.join(", ")}` });
      }
      let last;
      try {
        last = await trace.run();
      } catch (err) {
        return JSON.stringify({ error: `Trace gagal: ${err.message}` });
      }
      trace.zoomToResult();
      const groups = trace.groupElements(last.result.elements ?? []).map((g) => ({
        layer: g.title,
        jumlahFitur: g.total,
        assetGroup: Object.fromEntries(g.assetGroups),
      }));
      const out = {
        konfigurasi: cfg.title,
        tipe: cfg.traceType,
        jumlahFitur: groups.reduce((n, g) => n + g.jumlahFitur, 0),
        perLayer: groups,
        tidakDitemukan: missing,
      };
      const impact = window.app?.lastImpact;
      const title = cfg.title.toLowerCase();
      app.agentContext = {
        tool: "jalankan_trace",
        kind:
          title === impactCfg.toLowerCase() ? "dampak"
          : title === isolatingCfg.toLowerCase() ? "isolasi"
          : cfg.traceType === "connected" ? "terhubung"
          : "lain",
        assetId: titikAwal?.[0],
        valve: cfg.traceType === "isolation" ? impact?.valves?.[0]?.assetId : undefined,
        pelangganTerbesar:
          cfg.traceType === "isolation" ? [...(impact?.customers ?? [])].sort((a, b) => (b.consumption2026_m3 ?? 0) - (a.consumption2026_m3 ?? 0))[0]?.assetId : undefined,
      };
      if (cfg.traceType === "isolation" && impact) {
        out.dampakIsolasi = {
          valveDitutup: impact.valves.map((v) => v.assetId ?? `OID ${v.objectId}`),
          jumlahPelanggan: impact.customers.length,
          pelanggan: impact.customers.slice(0, 50).map((c) => c.assetId ?? c.globalId),
          konsumsiTotal_m3: impact.totalConsumption_m3,
          jumlahBulanData: impact.months,
          pelangganKonsumsiTerbesar: [...impact.customers]
            .filter((c) => c.consumption2026_m3 != null)
            .sort((a, b) => b.consumption2026_m3 - a.consumption2026_m3)
            .slice(0, 5)
            .map((c) => ({ assetId: c.assetId, m3: Math.round(c.consumption2026_m3 * 10) / 10 })),
          catatanKonsumsi: impact.totalConsumption_m3 == null ? "Data konsumsi tidak tersedia (login Tiger atau layer konsumsi tidak dikonfigurasi)." : undefined,
        };
      }
      return JSON.stringify(out);
    },
  });

  const schematicTool = new FunctionTool({
    name: "buat_schematic",
    description: "Buat schematic diagram (network diagram) dari hasil trace terakhir dan tampilkan di panel bawah. Panggil setelah jalankan_trace.",
    inputSchema: await createSchema({
      type: "object",
      properties: {
        layout: {
          type: "string",
          enum: ["SmartTreeDiagramLayout", "ForceDirectedDiagramLayout", "CompressionDiagramLayout"],
          description: "Layout diagram; default Smart Tree",
        },
      },
    }),
    execute: async ({ layout } = {}) => {
      if (!trace.lastResult) return JSON.stringify({ error: "Belum ada hasil trace. Jalankan jalankan_trace dulu." });
      await schematic.create({ layout: layout ?? "SmartTreeDiagramLayout" });
      const d = schematic.state.diagram;
      if (!d) return JSON.stringify({ error: "Diagram gagal dibuat (lihat pesan di panel schematic)." });
      app.agentContext = { ...(app.agentContext ?? {}), tool: "buat_schematic", layout: layout ?? "SmartTreeDiagramLayout" };
      return JSON.stringify({ junction: d.junctionCount, edge: d.edgeCount, container: d.containerCount ?? 0, layout: schematic.state.layout?.label });
    },
  });

  // JANGAN pakai kurung kurawal di teks skill/prompt: dibaca sebagai placeholder template → agent gagal diam-diam.
  const impactCfg = isolation.impactTraceConfig ?? "Valve Isolation Impact";
  const isolatingCfg = isolation.isolatingTraceConfig ?? "Isolating Valve";
  const skill = `---
name: aquatwin-network
description: Menjawab pertanyaan tentang jaringan air Utility Network — mencari fitur, menjalankan trace, menghitung dampak isolasi (valve yang ditutup, pelanggan terdampak, konsumsi), dan membuat schematic diagram.
allowed-tools: cari_fitur jalankan_trace buat_schematic
---
Kamu analis jaringan air AquaTwin. Jawab dalam Bahasa Indonesia, ringkas dan jelas untuk operator utilitas.

Data: Utility Network jaringan air. Fitur punya asset ID, mis. pipa "Wtr-Mn-4259", valve sistem "Systm-Vlv-1446",
valve layanan "Srvc-Vlv-9884", sambungan pelanggan "Srvc-Cnnctn-8301", fitting "Fttng-11038".
Trace configuration yang tersedia: ${configTitles.join(", ")}.

Cara kerja:
1. Pengguna menyebut fitur atau minta peta dibawa ke fitur → cari_fitur.
2. "Jika pipa X pecah / bocor, siapa yang kehilangan air?" atau "dampak menutup pipa X" → jalankan_trace dengan
   konfigurasi "${impactCfg}" dan titik awal pipa itu. Laporkan valve yang harus ditutup, jumlah pelanggan terdampak,
   dan konsumsi bila tersedia.
3. "Valve mana yang harus ditutup untuk mengisolasi X?" → jalankan_trace dengan konfigurasi "${isolatingCfg}".
4. "Apa saja yang terhubung dengan X?" → jalankan_trace dengan konfigurasi yang bertipe connected.
5. Pengguna minta schematic / diagram → buat_schematic (setelah ada hasil trace; bila belum, jalankan trace dulu).
6. Bila pengguna tidak menyebut asset ID dan tidak ada konteks sebelumnya, minta asset ID, atau sarankan memilih fitur di peta
   dengan mode Pilih lalu menyebut asset ID-nya.
7. Angka di jawaban HANYA dari hasil tool. Bila tool mengembalikan error, jelaskan singkat dan sarankan langkah berikutnya.
8. Format angka Indonesia: 6.031 m³, 502,6 m³/bulan. Sebut asset ID valve yang harus ditutup.
`;

  return new SkillAgent({
    id: AGENT_ID,
    name: "AquaTwin Network",
    description: "Mencari fitur jaringan air, menjalankan trace Utility Network, menghitung dampak isolasi dan membuat schematic diagram.",
    systemPrompt: "Kamu asisten jaringan air AquaTwin. Ikuti skill aquatwin-network.",
    skillLoaders: [async () => skill],
    toolLoaders: {
      cari_fitur: async () => findTool,
      jalankan_trace: async () => traceTool,
      buat_schematic: async () => schematicTool,
    },
  });
}

/**
 * Tiga pertanyaan lanjutan menurut tool terakhir yang dijalankan agent (app.agentContext).
 * Berbasis aturan (tanpa panggilan model tambahan) agar cepat dan selalu bisa dijawab oleh tool yang ada.
 * @param {object} [ctx] app.agentContext
 * @returns {string[] | null} null bila belum ada konteks fitur
 */
export function followUpPrompts(ctx) {
  const id = ctx?.assetId;
  if (!id) return null;
  const isPipe = /-mn-|-ln-|pipe|main|line/i.test(`${id} ${ctx.layer ?? ""}`) || ctx.tool === "jalankan_trace";
  const dampak = `Jika pipa ${id} pecah, siapa yang kehilangan air?`;
  const isolasi = `Valve mana yang harus ditutup untuk mengisolasi ${id}?`;
  const terhubung = `Apa saja yang terhubung dengan ${id}?`;
  const schematic = "Buat schematic diagram dari hasil trace itu.";
  const keValve = ctx.valve ? `Bawa peta ke valve ${ctx.valve}.` : null;
  const kePelanggan = ctx.pelangganTerbesar ? `Bawa peta ke pelanggan ${ctx.pelangganTerbesar}.` : null;

  let list;
  if (ctx.tool === "buat_schematic") {
    list = ["Buat ulang schematic dengan layout Force Directed.", ctx.kind === "dampak" ? isolasi : dampak, keValve ?? terhubung];
  } else if (ctx.tool === "jalankan_trace") {
    if (ctx.kind === "dampak") list = [isolasi, schematic, keValve ?? kePelanggan ?? terhubung];
    else if (ctx.kind === "isolasi") list = [dampak, schematic, keValve ?? terhubung];
    else list = [dampak, isolasi, schematic];
  } else {
    list = isPipe ? [dampak, isolasi, terhubung] : [terhubung, isolasi, `Buat schematic diagram jaringan yang terhubung dengan ${id}.`];
  }
  return list.filter(Boolean).slice(0, 3);
}
