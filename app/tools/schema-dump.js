// F0.2 — Pembuat docs/SCHEMA.md: field, tipe, domain, subtype dan jumlah record setiap layer/tabel.
// Modul ini tanpa dependensi dan dipakai di dua tempat:
//   - Node:    scripts/dump-schema.mjs (fetch + token dari env)
//   - Browser: app yang sudah login → console:  await app.dumpSchema()
//              (esriRequest memakai kredensial IdentityManager; token tidak keluar dari browser)

export const DEFAULT_SERVICES = [
  {
    group: "Utility Network — ArcGIS Enterprise (gis.esriindonesia.co.id)",
    url: "https://gis.esriindonesia.co.id/server/rest/services/UN_GeoInnovation2026_WaterNetwork/FeatureServer",
  },
  {
    group: "tiger — Water Main Leak and Failure Map",
    url: "https://services8.arcgis.com/mpSDBlkEzjS62WgX/arcgis/rest/services/Water_Main_Leak_and_Failure_Map_WFL1/FeatureServer",
  },
  {
    group: "tiger — Water Consumption Analytics Map",
    url: "https://services8.arcgis.com/mpSDBlkEzjS62WgX/arcgis/rest/services/Water_Consumption_Analytics_Map_WFL1/FeatureServer",
  },
];

const TYPE = (t) => (t || "").replace(/^esriFieldType/, "");
const GEOM = (info) =>
  info.geometryType ? info.geometryType.replace(/^esriGeometry/, "") : info.type === "Table" ? "tabel" : info.type || "tabel";
const esc = (s) => String(s ?? "").replace(/\|/g, "\\|").replace(/\r?\n/g, " ");

function domainText(d, max = 40) {
  if (!d) return "";
  if (d.type === "range") return `range ${d.range?.[0]} – ${d.range?.[1]}`;
  if (d.type === "codedValue") {
    const cv = d.codedValues || [];
    const s = cv.slice(0, max).map((c) => `${c.code} ${c.name}`).join("; ");
    return cv.length > max ? `${s}; … (${cv.length} nilai)` : s;
  }
  return d.type || "";
}

const domainRef = (d, domains) => {
  if (d.name) {
    domains.set(d.name, d);
    return `\`${d.name}\``;
  }
  return domainText(d, 8);
};

async function dumpLayer(request, svcUrl, id, domains) {
  const url = `${svcUrl}/${id}`;
  const info = await request(url, {});
  let count = "–";
  if (info.type !== "Utility Network Layer") try {
    count = (await request(`${url}/query`, { where: "1=1", returnCountOnly: true })).count;
  } catch (e) {
    count = `gagal (${e.message})`;
  }

  const out = [`### ${id} · ${info.name}`, ""];
  const meta = [`Geometri: ${GEOM(info)}`, `Record: ${count}`];
  if (info.subtypeField) meta.push(`Subtype field: \`${info.subtypeField}\``);
  if (info.displayField) meta.push(`Display field: \`${info.displayField}\``);
  out.push(meta.join(" · "), "", "| Field | Alias | Tipe | Domain |", "| --- | --- | --- | --- |");
  for (const f of info.fields || []) {
    const type = TYPE(f.type);
    const len = type === "String" && f.length ? `(${f.length})` : "";
    out.push(`| \`${f.name}\` | ${esc(f.alias)} | ${type}${len} | ${f.domain ? esc(domainRef(f.domain, domains)) : ""} |`);
  }
  out.push("");

  const types = info.subtypes?.length ? info.subtypes : info.types;
  if (types?.length) {
    out.push(`Subtype \`${info.subtypeField || info.typeIdField}\` — domain per subtype:`, "");
    out.push("| Kode | Subtype | Domain per field |", "| --- | --- | --- |");
    for (const t of types) {
      const ds = Object.entries(t.domains || {})
        .filter(([, d]) => d && d.type !== "inherited")
        .map(([field, d]) => `${field}: ${domainRef(d, domains)}`);
      out.push(`| ${t.code ?? t.id} | ${esc(t.name)} | ${esc(ds.join("<br>"))} |`);
    }
    out.push("");
  }
  return { md: out.join("\n"), name: info.name, geom: GEOM(info), count };
}

/**
 * @param {object} p
 * @param {(url: string, params: object) => Promise<object>} p.request  GET JSON (f=json + token diurus pemanggil); lempar Error bila gagal
 * @param {Array<{group: string, url: string}>} [p.services]
 * @param {(msg: string) => void} [p.log]
 * @returns {Promise<string>} markdown
 */
export async function buildSchemaMarkdown({ request, services = DEFAULT_SERVICES, log = () => {} }) {
  const sections = [];
  const summary = [];
  const domains = new Map();

  for (const svc of services) {
    let info;
    try {
      info = await request(svc.url, {});
    } catch (e) {
      log(`Lewati ${svc.group}: ${e.message}`);
      sections.push(`## ${svc.group}\n\nGagal dibaca: ${esc(e.message)}\n`);
      continue;
    }
    const ids = [...(info.layers || []), ...(info.tables || [])].map((l) => l.id).sort((a, b) => a - b);
    const parts = [`## ${svc.group}`, "", `Service: ${svc.url}`, ""];
    for (const id of ids) {
      try {
        const r = await dumpLayer(request, svc.url, id, domains);
        parts.push(r.md);
        summary.push(`| ${esc(svc.group.split(" — ")[0])} | ${id} | ${esc(r.name)} | ${r.geom} | ${r.count} |`);
        log(`${svc.group} / ${id} ${r.name}: ${r.count}`);
      } catch (e) {
        parts.push(`### ${id}\n\nGagal dibaca: ${esc(e.message)}\n`);
      }
    }
    sections.push(parts.join("\n"));
  }

  const domMd = ["## Domain (coded value / range)", "", "| Domain | Nilai |", "| --- | --- |"];
  for (const [name, d] of [...domains].sort(([a], [b]) => a.localeCompare(b))) {
    domMd.push(`| \`${esc(name)}\` | ${esc(domainText(d))} |`);
  }

  return [
    "# Schema data",
    "",
    `Dibuat otomatis (F0.2, \`app/tools/schema-dump.js\`) pada ${new Date().toLocaleDateString("sv-SE")}. Jangan diedit manual — buat ulang (lihat README / DATA.md).`,
    "",
    "## Ringkasan record",
    "",
    "| Sumber | ID | Layer / tabel | Geometri | Record |",
    "| --- | --- | --- | --- | --- |",
    ...summary,
    "",
    ...sections,
    "",
    ...domMd,
    "",
  ].join("\n");
}
