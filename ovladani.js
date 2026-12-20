"use strict";
// Ovládání dotykem (telefon, tablet) a klikání do menu. Klávesy jsou v hra.js.

const ovladace = document.getElementById("ovladace");
const tlacitkaDotyku = [...ovladace.querySelectorAll("[data-k]")];
const podPrstem = {};

function zapniDotyk() { dotyk = true; document.body.classList.add("dotyk"); }
if (matchMedia("(pointer: coarse)").matches) zapniDotyk();

// Po každé změně zjistíme, na kterých tlačítkách leží prsty. Prst tak může i přejet z ◀ na ▶.
function prsty(e) {
  if (!dotyk) zapniDotyk();
  const ted = new Set();
  for (const t of e.touches) {
    const prvek = document.elementFromPoint(t.clientX, t.clientY), b = prvek && prvek.closest("[data-k]");
    if (b) ted.add(b.dataset.k);
  }
  for (const b of tlacitkaDotyku) {
    const k = b.dataset.k, je = ted.has(k);
    if (je && !podPrstem[k]) { drzi[k] = true; stisk[k] = true; }
    if (!je && podPrstem[k]) drzi[k] = false;
    podPrstem[k] = je;
    b.classList.toggle("stisknuto", je);
  }
  if (e.type === "touchend") spustZvuk(); // telefon povolí zvuk až po zvednutí prstu
  if (e.cancelable && e.target.closest && e.target.closest("#ovladace")) e.preventDefault();
}
for (const u of ["touchstart", "touchmove", "touchend", "touchcancel"]) document.addEventListener(u, prsty, { passive: false });
ovladace.addEventListener("contextmenu", e => e.preventDefault());

// Na telefonu hrajeme přes celou obrazovku a na šířku (když to prohlížeč umí).
async function celaObrazovka() {
  if (!dotyk || document.fullscreenElement) return;
  try {
    await document.documentElement.requestFullscreen({ navigationUI: "hide" });
    await screen.orientation.lock("landscape");
  } catch {}
}

platno.addEventListener("click", e => {
  spustZvuk();
  if (stav === "vyhra") { stisk.ok = true; return; }
  if (stav !== "menu") return;
  const r = platno.getBoundingClientRect();
  const x = (e.clientX - r.left) * VW / r.width, y = (e.clientY - r.top) * VH / r.height;
  const m = mistaMenu.find(m => x >= m.x && x <= m.x + m.w && y >= m.y && y <= m.y + m.h);
  if (!m) return;
  stisk[m.k] = true;
  if (m.k === "ok" || m.k.startsWith("level")) celaObrazovka();
});
