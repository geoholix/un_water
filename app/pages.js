// Status halaman SPA (Command Center, Network, Digital Twin): halaman aktif, kesiapan, dan teks layar loading.
// Modul halaman (app.js, command.js, twin.js) memakai ini; perpindahan tab diatur shell.js.
export const PAGE_IDS = ["command", "network", "twin"];

let active = null;
const activeListeners = new Set();
const ready = {};
const resolveReady = {};
const texts = {};
for (const p of PAGE_IDS) ready[p] = new Promise((r) => (resolveReady[p] = r));

export const getActive = () => active;
export const isActive = (page) => active === page;

/** Resolve saat halaman menjadi aktif (langsung bila sudah aktif). */
export function whenActive(page) {
  if (active === page) return Promise.resolve();
  return new Promise((resolve) => {
    const fn = (p) => {
      if (p !== page) return;
      activeListeners.delete(fn);
      resolve();
    };
    activeListeners.add(fn);
  });
}

export function setActive(page) {
  active = page;
  for (const fn of [...activeListeners]) fn(page);
}

/** Halaman selesai dimuat → layar loading ditutup (bila halaman itu sedang aktif). */
export const pageReady = (page) => resolveReady[page]?.();
export const whenReady = (page) => ready[page];

/** Teks layar loading per halaman; tampil bila halaman itu aktif. */
export function loaderText(page, text) {
  texts[page] = text;
  if (active === page) {
    const el = document.getElementById("app-loader-text");
    if (el) el.textContent = text;
  }
}
export const getLoaderText = (page) => texts[page];
