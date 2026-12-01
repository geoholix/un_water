// AquaTwin — shell SPA: satu header, satu layar loading, tiga halaman (Command Center, Network, Digital Twin).
// Setiap halaman dimuat sekali (modulnya diimpor saat pertama dibutuhkan) lalu tetap hidup; pindah tab hanya
// menukar halaman yang terlihat. Setelah halaman pertama siap, halaman lain dimuat di latar.
import { PAGE_IDS, setActive, getActive, whenReady, pageReady, getLoaderText } from "./pages.js";

const MODULES = { command: "./command.js", network: "./app.js", twin: "./twin.js" };
const DEFAULT_TEXT = { command: "Memuat Command Center…", network: "Memuat Utility Network…", twin: "Memuat Digital Twin…" };
const KEY = "aquatwin-page";

const { setupThemeToggle } = await import("./theme.js");
setupThemeToggle();

// --- Layar loading (#app-loader) ---
const loader = document.getElementById("app-loader");
const loaderTextEl = document.getElementById("app-loader-text");
const isReady = {};
for (const p of PAGE_IDS) whenReady(p).then(() => (isReady[p] = true));

function showLoader(page) {
  loaderTextEl.textContent = getLoaderText(page) ?? DEFAULT_TEXT[page];
  // Setelah app tampil: loading hanya menutup area konten, header tetap bisa dipakai untuk pindah tab
  if (document.body.classList.contains("app-ready")) {
    const header = document.querySelector("calcite-navigation[slot=header]");
    loader.style.top = `${Math.round(header?.getBoundingClientRect().bottom ?? 0)}px`;
  }
  loader.classList.remove("hide");
}
async function hideLoader() {
  await Promise.race([customElements.whenDefined("calcite-shell"), new Promise((r) => setTimeout(r, 5000))]);
  document.body.classList.add("app-ready");
  loader.classList.add("hide");
}

// --- Memuat modul halaman ---
const loading = {};
function load(page) {
  loading[page] ??= import(MODULES[page]).catch((err) => {
    console.error(`[shell] halaman ${page} gagal dimuat`, err);
    pageReady(page); // tampilkan halaman (pesan error di panelnya) daripada loading selamanya
  });
  // Cadangan: jangan biarkan loading selamanya (mis. CDN lambat / error tak tertangkap)
  setTimeout(() => pageReady(page), 45_000);
  return loading[page];
}

// --- Navigasi ---
const pageFromHash = () => {
  const h = location.hash.replace(/^#\/?/, "");
  return PAGE_IDS.includes(h) ? h : null;
};
let savedPage = null;
try {
  savedPage = sessionStorage.getItem(KEY);
} catch {}

async function show(page) {
  if (!PAGE_IDS.includes(page)) page = "network";
  if (getActive() === page) return;
  setActive(page);
  document.body.dataset.page = page;
  for (const el of document.querySelectorAll(".page")) el.classList.toggle("active", el.id === `page-${page}`);
  for (const item of document.querySelectorAll("calcite-menu-item[data-page]")) item.active = item.dataset.page === page;
  document.title = `AquaTwin — ${{ command: "Command Center", network: "Network", twin: "Digital Twin" }[page]}`;
  try {
    sessionStorage.setItem(KEY, page);
  } catch {}
  if (pageFromHash() !== page) history.replaceState(null, "", `#${page}`);
  window.dispatchEvent(new CustomEvent("aquatwin:page", { detail: page }));

  if (!isReady[page]) {
    showLoader(page);
    load(page);
    await whenReady(page);
    if (getActive() !== page) return;
  }
  hideLoader();
}

window.addEventListener("hashchange", () => show(pageFromHash() ?? "network"));
for (const item of document.querySelectorAll("calcite-menu-item[data-page]")) {
  item.addEventListener("calciteMenuItemSelect", () => show(item.dataset.page));
}

// Halaman pertama, lalu halaman lain dimuat di latar (berurutan agar tidak berebut jaringan/GPU)
const first = pageFromHash() ?? (PAGE_IDS.includes(savedPage) ? savedPage : "network");
await show(first);
for (const p of PAGE_IDS) {
  if (p === first) continue;
  // Tanpa menunggu modul selesai: halaman yang butuh login baru lanjut saat tabnya dibuka
  load(p);
  await Promise.race([whenReady(p), new Promise((r) => setTimeout(r, 30_000))]);
}
