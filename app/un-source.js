// Memuat Utility Network hanya dari URL FeatureServer (opsional lewat web map).
// API SDK 5.2 (dicek di browser 1 Des): new UtilityNetwork({ layerUrl }), un.queryNamedTraceConfigurations(),
// Layer.fromArcGISServerUrl() → GroupLayer berisi FeatureLayer per layer service.
const [esriRequest, ArcGISMap, WebMap, Portal, Layer, UtilityNetwork] = await $arcgis.import([
  "@arcgis/core/request.js",
  "@arcgis/core/Map.js",
  "@arcgis/core/WebMap.js",
  "@arcgis/core/portal/Portal.js",
  "@arcgis/core/layers/Layer.js",
  "@arcgis/core/networks/UtilityNetwork.js",
]);

/** ".../FeatureServer/8/" → ".../FeatureServer" */
export function normalizeServiceUrl(url) {
  const clean = String(url ?? "").trim().replace(/\/+$/, "");
  const m = clean.match(/^(.*\/FeatureServer)(\/\d+)?$/i);
  if (!m) throw new Error(`un.serviceUrl harus URL FeatureServer, mis. https://<server>/rest/services/<nama>/FeatureServer (sekarang: "${url}")`);
  return m[1];
}

/**
 * URL FeatureServer Utility Network: dari `un.serviceUrl` bila diisi, bila tidak dari web map `un.webMapId`
 * (properti `utilityNetworks[].url` di JSON web map; cadangan: layer operasional pertama berupa FeatureServer).
 * Web map biasanya privat → panggil setelah login portal.
 * @param {object} opts
 * @param {string|null} [opts.serviceUrl]
 * @param {string|null} [opts.webMapId]
 * @param {string|null} [opts.portalUrl] portal pemilik web map
 */
export async function resolveServiceUrl({ serviceUrl = null, webMapId = null, portalUrl = null }) {
  if (serviceUrl) return normalizeServiceUrl(serviceUrl);
  if (!webMapId) throw new Error("Isi un.webMapId (atau un.serviceUrl) di config.js.");
  if (!portalUrl) throw new Error("Portal web map tidak diketahui: isi un.portalUrl di config.js atau GIS_PORTAL_URL di .env.");
  const base = portalUrl.replace(/\/+$/, "");
  const data = (await esriRequest(`${base}/sharing/rest/content/items/${webMapId}/data`, { query: { f: "json" } })).data ?? {};
  const isFs = (u) => /\/FeatureServer(\/\d+)?\/?$/i.test(u ?? "");
  const flat = (layers = []) => layers.flatMap((l) => [l, ...flat(l.layers)]);
  const url = data.utilityNetworks?.find((u) => isFs(u.url))?.url ?? flat(data.operationalLayers).find((l) => isFs(l.url))?.url;
  if (!url) throw new Error(`Web map ${webMapId} tidak berisi Utility Network / FeatureServer.`);
  return normalizeServiceUrl(url);
}

/** Layer yang bisa di-query: web map memakai SubtypeGroupLayer, mode service memakai FeatureLayer. */
export const isQueryLayer = (l) => l?.type === "feature" || l?.type === "subtype-group";

/** layerId service untuk layer sebuah fitur (hasil query SubtypeGroupLayer menempel ke subtype-sublayer). */
export const layerIdOf = (layer) => layer?.layerId ?? layer?.parent?.layerId;

/** URL service lain di folder yang sama: UtilityNetworkServer, NetworkDiagramServer. */
export const siblingServiceUrl = (serviceUrl, type) => serviceUrl.replace(/\/FeatureServer$/i, `/${type}`);

/**
 * Portal pemilik server (federated) dari <server>/rest/info — endpoint publik, dipanggil sebelum login.
 * @returns {Promise<string|null>}
 */
export async function resolvePortalUrl(serviceUrl) {
  const i = serviceUrl.indexOf("/rest/services");
  if (i < 0) return null;
  try {
    const info = await fetch(`${serviceUrl.slice(0, i)}/rest/info?f=json`).then((r) => r.json());
    return info.owningSystemUrl ? info.owningSystemUrl.replace(/\/+$/, "") : null;
  } catch (err) {
    console.warn("[un-source] rest/info tidak terbaca", err);
    return null;
  }
}

/**
 * @param {object} opts
 * @param {string} opts.serviceUrl FeatureServer Utility Network (sudah dinormalisasi)
 * @param {string|null} [opts.webMapId] web map opsional di portal service
 * @param {string|null} [opts.portalUrl] portal service (untuk web map)
 * @param {string} [opts.basemap]
 * @param {string[]} [opts.hiddenLayers] judul layer yang disembunyikan (mode service)
 */
export async function loadNetwork({ serviceUrl, webMapId = null, portalUrl = null, basemap = "gray-vector", hiddenLayers = [] }) {
  const info = (await esriRequest(serviceUrl, { query: { f: "json" } })).data;
  const unLayerId = info.controllerDatasetLayers?.utilityNetworkLayerId;
  if (unLayerId == null) throw new Error("Service ini tidak berisi Utility Network (controllerDatasetLayers.utilityNetworkLayerId tidak ada).");
  const title = info.serviceDescription?.trim() || serviceUrl.split("/").at(-2).replace(/_/g, " ");

  let map, un, configs;
  if (webMapId) {
    map = new WebMap({ portalItem: { id: webMapId, portal: new Portal({ url: portalUrl ?? undefined }) } });
    await map.load();
    un = map.utilityNetworks?.find((u) => normalizeServiceUrl(u.featureServiceUrl ?? u.layerUrl) === serviceUrl) ?? map.utilityNetworks?.at(0);
    if (!un) throw new Error("Web map tidak berisi Utility Network (cek item & sharing trace configuration).");
    await un.load();
    configs = un.sharedNamedTraceConfigurations?.toArray?.() ?? [...(un.sharedNamedTraceConfigurations ?? [])];
  } else {
    const group = await Layer.fromArcGISServerUrl({ url: serviceUrl });
    group.title = title; // properties.title akan diterapkan ke semua sublayer
    await group.load();
    await Promise.all(group.layers.map((l) => l.load().catch((e) => console.warn(`[un-source] layer ${l.title}`, e))));
    const hidden = new Set(hiddenLayers.map((t) => t.toLowerCase()));
    group.layers.forEach((l) => {
      if (hidden.has(l.title?.toLowerCase())) l.visible = false;
    });
    map = new ArcGISMap({ basemap, layers: [group] });
    un = new UtilityNetwork({ layerUrl: `${serviceUrl}/${unLayerId}` });
    await un.load();
    configs = [];
  }
  // Web map hanya memuat trace configuration yang di-share ke web map; ambil semua dari jaringan bila kosong
  if (!configs.length) configs = await un.queryNamedTraceConfigurations({});

  return {
    map,
    un,
    configs,
    title,
    serviceUrl,
    networkServerUrl: un.networkServiceUrl ?? siblingServiceUrl(serviceUrl, "UtilityNetworkServer"),
    diagramServerUrl: siblingServiceUrl(serviceUrl, "NetworkDiagramServer"),
  };
}

/** Extent seluruh layer UN dalam spatial reference view (mode service: map tanpa extent awal). */
export async function queryNetworkExtent(map, un, spatialReference) {
  const layers = map.allLayers.filter((l) => isQueryLayer(l) && un.isUtilityLayer(l) && l.visible).toArray();
  const extents = await Promise.all(
    layers.map((l) => l.queryExtent({ where: "1=1", outSpatialReference: spatialReference }).then((r) => (r.count ? r.extent : null)).catch(() => null)),
  );
  return extents.filter(Boolean).reduce((a, e) => (a ? a.union(e) : e.clone()), null);
}
