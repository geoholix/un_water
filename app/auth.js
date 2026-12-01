// Autentikasi di browser:
//  - Tiger (ArcGIS Online): OAuth 2.0 user — dibutuhkan AI Assistant dan data leak/consumption.
//  - GIS (ArcGIS Enterprise Esri Indonesia): di localhost memakai token aplikasi dari server.mjs;
//    di domain lain (atau gisUserLogin: true) login OAuth user portal Enterprise.
const [IdentityManager, OAuthInfo] = await $arcgis.import([
  "@arcgis/core/identity/IdentityManager.js",
  "@arcgis/core/identity/OAuthInfo.js",
]);

/**
 * @param {object} opts
 * @param {string[]} [opts.gisServiceUrls] URL service di portal GIS yang perlu token
 * @param {boolean} [opts.requireTigerSignIn] paksa login Tiger di awal (AI Assistant)
 * @param {boolean} [opts.gisUserLogin] paksa login user di portal GIS (mis. untuk trace dengan lisensi user)
 * @param {string|null} [opts.gisPortalUrl] portal pemilik service UN (dari rest/info); default GIS_PORTAL_URL di .env
 * @param {boolean} [opts.skipGis] halaman yang hanya memakai data tiger (mis. Command Center): lewati portal GIS
 * @param {boolean} [opts.interactive] false = hanya cek sesi yang ada, tanpa redirect login (halaman dimuat di latar)
 */
export async function initAuth({ gisServiceUrls = [], requireTigerSignIn = false, gisUserLogin = false, gisPortalUrl = null, skipGis = false, interactive = true } = {}) {
  let cfg;
  try {
    cfg = await fetch("./api/auth-config").then((r) => r.json());
  } catch {
    console.warn("[auth] /api/auth-config tidak tersedia — jalankan app dengan `npm start`.");
    return { tigerSignedIn: false, gis: false };
  }

  if (gisPortalUrl && gisPortalUrl !== cfg.gis.portalUrl) {
    console.info(`[auth] portal GIS dari service: ${gisPortalUrl} (.env: ${cfg.gis.portalUrl}). GIS_CLIENT_ID harus terdaftar di portal ini.`);
    cfg.gis.portalUrl = gisPortalUrl;
  }

  // --- Tiger ---
  let tigerSignedIn = false;
  if (cfg.tiger.clientId) {
    const info = new OAuthInfo({ appId: cfg.tiger.clientId, portalUrl: cfg.tiger.portalUrl, popup: false, flowType: "authorization-code" });
    IdentityManager.registerOAuthInfos([info]);
    const sharing = `${cfg.tiger.portalUrl}/sharing`;
    try {
      await IdentityManager.checkSignInStatus(sharing);
      tigerSignedIn = true;
    } catch {
      if (requireTigerSignIn && interactive) {
        await IdentityManager.getCredential(sharing);
        tigerSignedIn = true;
      }
    }
  }

  // --- GIS (Enterprise) ---
  let gis = false;
  let gisMode = null;
  const isLocal = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
  if (skipGis) {
    // halaman tanpa Utility Network
  } else if (cfg.gis.clientId && (gisUserLogin || !isLocal)) {
    const info = new OAuthInfo({ appId: cfg.gis.clientId, portalUrl: cfg.gis.portalUrl, popup: false, flowType: "authorization-code" });
    IdentityManager.registerOAuthInfos([info]);
    const sharing = `${cfg.gis.portalUrl}/sharing`;
    try {
      await IdentityManager.checkSignInStatus(sharing);
      gis = true;
    } catch {
      if (interactive) {
        await IdentityManager.getCredential(sharing);
        gis = true;
      }
    }
    gisMode = gis ? "user" : null;
  } else if (cfg.gis.available) {
    const register = async () => {
      const t = await fetch("./api/gis-token").then((r) => (r.ok ? r.json() : r.json().then((j) => Promise.reject(j.error))));
      const servers = new Set([`${t.portalUrl}/sharing/rest`]);
      for (const u of gisServiceUrls) {
        const i = u.indexOf("/rest/services");
        if (i > 0) servers.add(u.slice(0, i + "/rest/services".length));
      }
      for (const server of servers) IdentityManager.registerToken({ server, token: t.token, expires: t.expires, ssl: true });
      setTimeout(() => register().catch((e) => console.warn("[auth] refresh token GIS gagal", e)), Math.max(60_000, t.expires - Date.now() - 10 * 60_000));
    };
    try {
      await register();
      gis = true;
      gisMode = "app";
    } catch (e) {
      console.warn("[auth] token GIS gagal:", e);
    }
  }

  return { tigerSignedIn, gis, gisMode, tigerPortalUrl: cfg.tiger.portalUrl, gisPortalUrl: cfg.gis.portalUrl };
}

export async function signOut() {
  IdentityManager.destroyCredentials();
  location.reload();
}
