// F5.1 — Panel "Ask AquaTwin": komponen arcgis-assistant (beta, SDK 5.2) dengan agent bawaan
// navigation, data exploration dan help (markup di index.html). Model AI dari AI Assistants ArcGIS Online (tiger):
// user harus login tiger (named user, org dengan fitur AI aktif). Custom agent trace/schematic menyusul (F5.2).
// Pola login/remount mengikuti economicimpact/app/knowledge.js.
const [esriConfig, IdentityManager] = await $arcgis.import([
  "@arcgis/core/config.js",
  "@arcgis/core/identity/IdentityManager.js",
]);

esriConfig.applicationName = "AquaTwin"; // disarankan FAQ AI components

const SUGGESTED_PROMPTS = [
  "Bawa peta ke Water Line dengan asset ID Wtr-Mn-4259.",
  "Berapa jumlah Service Connection di peta ini?",
  "Apa saja yang bisa kamu bantu di peta ini?",
];

/**
 * @param {object} opts
 * @param {(id: string) => HTMLElement} opts.$
 * @param {string} opts.tigerPortalUrl portal ArcGIS Online dengan AI Assistants
 * @param {Array<() => HTMLElement>} [opts.extraAgents] elemen agent tambahan (F5.2)
 */
export function setupAssistant({ $, tigerPortalUrl, extraAgents = [] }) {
  const panel = $("assistant-panel");
  const toggleBtn = $("toggle-assistant");
  let assistant = document.querySelector("arcgis-assistant");

  function setOpen(open) {
    panel.collapsed = !open;
    toggleBtn.appearance = open ? "solid" : "outline";
    toggleBtn.setAttribute("aria-pressed", String(open));
  }
  setOpen(false);
  toggleBtn.addEventListener("click", () => setOpen(panel.collapsed));

  function configure(el) {
    el.suggestedPrompts = SUGGESTED_PROMPTS;
    for (const make of extraAgents) el.appendChild(make());
    el.addEventListener("arcgisError", (evt) => console.warn("[assistant]", evt.detail));
  }

  // arcgis-assistant memeriksa status login sekali saat dimuat. Kredensial tiger dipulihkan secara asinkron
  // (atau baru dibuat setelah login) → pasang ulang elemen selama percakapan masih kosong.
  function remount() {
    if (assistant.messages?.length) return;
    const fresh = assistant.cloneNode(true); // ikut menyalin elemen agent bawaan
    fresh.querySelectorAll("arcgis-assistant-agent").forEach((n) => n.remove());
    assistant.replaceWith(fresh);
    assistant = fresh;
    configure(fresh);
  }

  configure(assistant);
  const sharing = `${tigerPortalUrl}/sharing`;
  if (IdentityManager.findCredential(sharing)) remount();
  IdentityManager.on("credential-create", ({ credential }) => {
    if (credential?.server && tigerPortalUrl.startsWith(credential.server.replace(/\/sharing.*$/, ""))) setTimeout(remount, 300);
  });

  return {
    open: () => setOpen(true),
    get element() {
      return assistant;
    },
  };
}
