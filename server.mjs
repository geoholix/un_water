// Server lokal: menyajikan file statis + menukar client secret portal Enterprise (GIS) menjadi token aplikasi.
// Secret hanya dibaca di sini (dari .env) dan TIDAK pernah dikirim ke browser.
// Jalankan: npm start  (Node 18+, tanpa dependensi tambahan) → http://localhost:8090
import { createServer } from "node:http";
import { readFile, stat, writeFile } from "node:fs/promises";
import { readFileSync, existsSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const REPO = fileURLToPath(new URL(".", import.meta.url));
const ROOT = join(REPO, "app");

// --- baca .env (KEY=VALUE; spasi di sekitar "=" diperbolehkan; baris # diabaikan) ---
const env = { ...process.env };
const envPath = join(REPO, ".env");
if (existsSync(envPath)) {
  for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (m) env[m[1]] ??= m[2].replace(/^["']|["']$/g, "");
  }
}
const PORT = Number(env.PORT || 8090);
const TIGER_PORTAL_URL = (env.TIGER_PORTAL_URL || "https://tiger.maps.arcgis.com").replace(/\/$/, "");
const GIS_PORTAL_URL = (env.GIS_PORTAL_URL || "https://gis.esriindonesia.co.id/portal").replace(/\/$/, "");
const gisReady = Boolean(GIS_PORTAL_URL && env.GIS_CLIENT_ID && env.GIS_CLIENT_SECRET);

console.log(`Tiger (user auth): ${env.TIGER_CLIENT_ID ? "client ID ada" : "TIGER_CLIENT_ID kosong"} · ${TIGER_PORTAL_URL}`);
console.log(`GIS   (app auth) : ${gisReady ? "siap" : "belum lengkap — perlu GIS_CLIENT_ID, GIS_CLIENT_SECRET"} · ${GIS_PORTAL_URL}`);

// --- token aplikasi portal GIS (client_credentials), di-cache sampai 5 menit sebelum kedaluwarsa ---
let gisCache = null;
async function getGisToken() {
  if (gisCache && gisCache.expires - Date.now() > 5 * 60_000) return gisCache;
  const body = new URLSearchParams({
    client_id: env.GIS_CLIENT_ID,
    client_secret: env.GIS_CLIENT_SECRET,
    grant_type: "client_credentials",
    expiration: "120",
    f: "json",
  });
  const res = await fetch(`${GIS_PORTAL_URL}/sharing/rest/oauth2/token`, { method: "POST", body });
  const json = await res.json();
  if (!json.access_token) throw new Error(json.error?.message || json.error_description || "Gagal mendapat token GIS");
  gisCache = { token: json.access_token, expires: Date.now() + Number(json.expires_in) * 1000, portalUrl: GIS_PORTAL_URL };
  return gisCache;
}

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css",
  ".json": "application/json", ".geojson": "application/geo+json", ".png": "image/png", ".svg": "image/svg+xml" };
const BLOCKED = /(^|[\\/])(\.env|\..*|server\.m?js|node_modules)([\\/]|$)/;
const sendJson = (res, code, obj) => {
  res.writeHead(code, { "Content-Type": "application/json", "Cache-Control": "no-store" });
  res.end(JSON.stringify(obj));
};

createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);

  if (url.pathname === "/api/auth-config") {
    return sendJson(res, 200, {
      tiger: { portalUrl: TIGER_PORTAL_URL, clientId: env.TIGER_CLIENT_ID || null },
      gis: { portalUrl: GIS_PORTAL_URL, clientId: env.GIS_CLIENT_ID || null, available: gisReady },
    });
  }

  if (url.pathname === "/api/gis-token") {
    const site = req.headers["sec-fetch-site"];
    if (site && site !== "same-origin") return sendJson(res, 403, { error: "forbidden" });
    if (!gisReady) return sendJson(res, 503, { error: "GIS belum dikonfigurasi di .env" });
    try {
      return sendJson(res, 200, await getGisToken());
    } catch (e) {
      console.error("[gis]", e.message);
      return sendJson(res, 502, { error: e.message });
    }
  }

  // F0.2 — menulis docs/SCHEMA.md dari app yang sudah login (app.dumpSchema()). Hanya loopback + same-origin;
  // header khusus memaksa preflight sehingga situs lain tidak bisa mengirim POST sederhana.
  if (url.pathname === "/api/dev/schema" && req.method === "POST") {
    const loopback = ["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(req.socket.remoteAddress);
    const site = req.headers["sec-fetch-site"];
    if (!loopback || (site && site !== "same-origin") || req.headers["x-aquatwin-dev"] !== "1") {
      return sendJson(res, 403, { error: "forbidden" });
    }
    let body = "";
    for await (const chunk of req) {
      body += chunk;
      if (body.length > 5_000_000) return sendJson(res, 413, { error: "terlalu besar" });
    }
    if (!body.startsWith("# Schema data")) return sendJson(res, 400, { error: "bukan markdown schema" });
    await writeFile(join(REPO, "docs", "SCHEMA.md"), body);
    console.log(`[schema] docs/SCHEMA.md ditulis (${body.length} karakter)`);
    return sendJson(res, 200, { ok: true, bytes: body.length });
  }

  let rel = decodeURIComponent(url.pathname);
  if (rel.endsWith("/")) rel += "index.html";
  const file = normalize(join(ROOT, rel));
  if (!file.startsWith(ROOT) || BLOCKED.test(rel)) { res.writeHead(404); return res.end("Not found"); }
  try {
    if (!(await stat(file)).isFile()) throw new Error();
    res.writeHead(200, { "Content-Type": TYPES[extname(file)] ?? "application/octet-stream", "Cache-Control": "no-cache" });
    res.end(await readFile(file));
  } catch {
    res.writeHead(404); res.end("Not found");
  }
}).listen(PORT, "127.0.0.1", () => console.log(`\nBuka http://localhost:${PORT}\n`));
