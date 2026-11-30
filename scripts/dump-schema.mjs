// F0.2 — Dump schema layer Utility Network + tiger ke docs/SCHEMA.md (Node 18+, tanpa dependensi).
//
//   GIS_TOKEN=<token portal GIS> TIGER_TOKEN=<token tiger> node scripts/dump-schema.mjs
//
// Layanan privat butuh token user. Cara termudah tanpa menyalin token: buka app (npm start), login GIS + Tiger,
// lalu di console browser jalankan `await app.dumpSchema()` — markdown dikirim ke server lokal dan ditulis ke docs/SCHEMA.md.

import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { buildSchemaMarkdown } from "../app/tools/schema-dump.js";

const tokenFor = (url) => (url.includes("arcgis.com") ? process.env.TIGER_TOKEN : process.env.GIS_TOKEN);

async function request(url, params) {
  const u = new URL(url);
  for (const [k, v] of Object.entries({ f: "json", ...params })) u.searchParams.set(k, String(v));
  const token = tokenFor(url);
  const r = await fetch(u, token ? { headers: { "X-Esri-Authorization": `Bearer ${token}` } } : {});
  const j = await r.json();
  if (j.error) throw new Error(`${j.error.code} ${j.error.message}`);
  return j;
}

const md = await buildSchemaMarkdown({ request, log: console.log });
const out = fileURLToPath(new URL("../docs/SCHEMA.md", import.meta.url));
writeFileSync(out, md);
console.log(`Ditulis: ${out}`);
