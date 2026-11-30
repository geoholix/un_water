// Tema light/dark (Calcite: kelas calcite-mode-light / calcite-mode-dark di <html>).
// Kelas awal dipasang oleh skrip inline di index.html sebelum render; modul ini menangani tombol, penyimpanan,
// dan memberi tahu bagian app yang perlu menyesuaikan (mis. basemap).
const KEY = "aquatwin-theme";
const listeners = new Set();
const root = document.documentElement;

export const getTheme = () => (root.classList.contains("calcite-mode-dark") ? "dark" : "light");

/** @param {(theme: "light"|"dark") => void} cb */
export function onThemeChange(cb) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function setTheme(theme) {
  const t = theme === "dark" ? "dark" : "light";
  root.classList.remove("calcite-mode-light", "calcite-mode-dark");
  root.classList.add(`calcite-mode-${t}`);
  root.dataset.theme = t;
  try {
    localStorage.setItem(KEY, t);
  } catch {
    /* mode privat / storage diblokir: tema tetap berlaku untuk sesi ini */
  }
  syncButton();
  for (const cb of listeners) cb(t);
}

function syncButton() {
  const btn = document.getElementById("toggle-theme");
  const tip = document.getElementById("toggle-theme-tip");
  if (!btn) return;
  const dark = getTheme() === "dark";
  btn.icon = dark ? "brightness" : "moon";
  btn.text = dark ? "Mode terang" : "Mode gelap";
  if (tip) tip.textContent = btn.text;
}

export function setupThemeToggle() {
  syncButton();
  document.getElementById("toggle-theme")?.addEventListener("click", () => setTheme(getTheme() === "dark" ? "light" : "dark"));
  // Ikuti perubahan tema OS selama user belum memilih sendiri
  matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", (e) => {
    let saved = null;
    try {
      saved = localStorage.getItem(KEY);
    } catch {}
    if (!saved) setTheme(e.matches ? "dark" : "light");
  });
}
