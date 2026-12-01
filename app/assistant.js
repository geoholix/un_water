// F5.1 — Panel "Ask AquaTwin": komponen arcgis-assistant (beta, SDK 5.2) + custom agent AquaTwin Network (un-agent.js).
// Model AI dari AI Assistants ArcGIS Online (tiger): user harus login tiger (named user, org dengan fitur AI aktif).
// Agent bawaan (navigation/data exploration/help) tidak dipakai: butuh reference-element ke web map dengan embeddings,
// sedangkan peta jaringan berasal dari service Enterprise ("WebMap portal item is missing" / "Embeddings not found").
// Pola login/remount mengikuti economicimpact/app/knowledge.js.
const [esriConfig, IdentityManager] = await $arcgis.import([
  "@arcgis/core/config.js",
  "@arcgis/core/identity/IdentityManager.js",
]);

esriConfig.applicationName = "AquaTwin"; // disarankan FAQ AI components

const SUGGESTED_PROMPTS = [
  "Jika pipa Wtr-Mn-4259 pecah, siapa yang kehilangan air?",
  "Valve mana yang harus ditutup untuk mengisolasi Wtr-Mn-4259?",
  "Buat schematic diagram dari hasil trace itu.",
];

/**
 * @param {object} opts
 * @param {(id: string) => HTMLElement} opts.$
 * @param {string} opts.tigerPortalUrl portal ArcGIS Online dengan AI Assistants
 * @param {object} [opts.agent] custom agent (SkillAgent) — semua pesan diarahkan ke agent ini
 * @param {string} [opts.agentId]
 * @param {object} [opts.mapEl] arcgis-map: padding kanan mengikuti panel asisten
 * @param {() => string[] | null} [opts.followUps] pertanyaan lanjutan setelah jawaban selesai (null → SUGGESTED_PROMPTS)
 */
export function setupAssistant({ $, tigerPortalUrl, agent = null, agentId = null, mapEl = null, followUps = null }) {
  const panel = $("assistant-panel");
  const toggleBtn = $("toggle-assistant");
  const clearBtn = $("clear-assistant");
  let assistant = document.querySelector("arcgis-assistant");

  function setOpen(open) {
    panel.collapsed = !open;
    toggleBtn.appearance = open ? "solid" : "outline";
    toggleBtn.setAttribute("aria-pressed", String(open));
    // Shell content-behind: panel menutupi peta → geser pusat peta (padding adalah Accessor, salin per properti)
    const view = mapEl?.view;
    if (view) {
      requestAnimationFrame(() => {
        const { top, left, bottom } = view.padding;
        view.padding = { top, left, bottom, right: open ? panel.offsetWidth : 0 };
      });
    }
  }
  setOpen(false);
  toggleBtn.addEventListener("click", () => setOpen(panel.collapsed));

  function configure(el) {
    el.suggestedPrompts = SUGGESTED_PROMPTS;
    if (clearBtn) clearBtn.disabled = true;
    el.addEventListener("arcgisSubmit", () => clearBtn && (clearBtn.disabled = false));
    el.addEventListener("arcgisPromptSelect", () => clearBtn && (clearBtn.disabled = false));
    // Setelah jawaban selesai tampilkan 3 pertanyaan lanjutan; sembunyikan selama menunggu jawaban
    el.keepSuggestedPrompts = true;
    el.addEventListener("arcgisSubmit", () => (el.suggestedPrompts = []));
    el.addEventListener("arcgisPromptSelect", () => (el.suggestedPrompts = []));
    el.addEventListener("arcgisResponse", (evt) => {
      if (evt.detail?.error) return;
      const asked = new Set((el.messages?.toArray?.() ?? []).filter((m) => m.role === "user").map((m) => m.content?.trim().toLowerCase()));
      const next = (followUps?.() ?? SUGGESTED_PROMPTS).filter((p) => !asked.has(p.toLowerCase()));
      el.suggestedPrompts = next.slice(0, 3);
    });
    if (agent) {
      const agentEl = document.createElement("arcgis-assistant-agent");
      agentEl.agent = agent;
      el.appendChild(agentEl);
      if (agentId) el.alwaysUseAgentId = agentId; // tanpa routing orchestrator
    }
    el.addEventListener("arcgisError", (evt) => console.warn("[assistant]", evt.detail));
  }

  // arcgis-assistant memeriksa status login sekali saat dimuat. Kredensial tiger dipulihkan secara asinkron
  // (atau baru dibuat setelah login) → pasang ulang elemen selama percakapan masih kosong.
  function remount({ force = false } = {}) {
    if (!force && assistant.messages?.length) return;
    const fresh = assistant.cloneNode(false);
    assistant.replaceWith(fresh);
    assistant = fresh;
    configure(fresh);
  }

  configure(assistant);

  // Hapus percakapan: elemen baru = riwayat pesan & memori percakapan agent kosong lagi
  function clearChat() {
    if (window.app) window.app.agentContext = null; // pertanyaan lanjutan kembali ke default
    remount({ force: true });
  }
  clearBtn?.addEventListener("click", clearChat);
  const sharing = `${tigerPortalUrl}/sharing`;
  if (IdentityManager.findCredential(sharing)) remount();
  IdentityManager.on("credential-create", ({ credential }) => {
    if (credential?.server && tigerPortalUrl.startsWith(credential.server.replace(/\/sharing.*$/, ""))) setTimeout(remount, 300);
  });

  return {
    open: () => setOpen(true),
    clear: clearChat,
    get element() {
      return assistant;
    },
  };
}
