"use strict";
// ROBOKUŘE – plošinovka o kuřeti, které umí vlézt do robotího těla.
// Tady jsou pravidla hry. Kreslení je v souboru kresleni.js, levely v levely.js.

// ===== NASTAVENÍ (tady si můžeš hrát s čísly) =====
const KURE  = { w: 32, h: 42, rychlost: 270, skok: 720, skok2: 520, plachteni: 120 };
const ROBOT = { w: 80, h: 120, hPrazdny: 94, rychlost: 195, skok: 640 };
const GRAVITACE = 1900;
const SRDCE = 3;
const SEF_ZIVOTY = 5;
const HLIDKA = 4 * 48; // jak daleko od svého místa slizák leze

// Obleky robota (barvy z vincent.svg). Přidej další řádek a máš nový oblek!
const OBLEKY = [
  { nazev: "červený", ramena: "#d45500", tricko: "#800000", prsa: "#ff0000", kalhoty: "#000080", boty: "#552200" },
  { nazev: "zelený",  ramena: "#0000ff", tricko: "#008000", prsa: "#00ff00", kalhoty: "#aa4400", boty: "#552200" },
  { nazev: "černý",   ramena: "#e01b24", tricko: "#303030", prsa: "#5a5a5a", kalhoty: "#1c1c1c", boty: "#e01b24" },
  { nazev: "růžový",  ramena: "#ff0000", tricko: "#800080", prsa: "#ff00ff", kalhoty: "#554400", boty: "#552200" },
];

const T = 48, VW = 960, VH = 540; // velikost čtverečku a obrazovky
const DVERE = { A: "1", D: "2", C: "3", X: "4", Y: "5", Z: "6" };
const MOSTY = { m: "4", n: "5" };

// ===== KLÁVESY =====
const drzi = {}, stisk = {};
let dotyk = false; // hraje se prstem? (viz ovladani.js)
const KLAVESY = {
  ArrowLeft: "vlevo", KeyA: "vlevo", ArrowRight: "vpravo", KeyD: "vpravo",
  ArrowUp: "skok", KeyW: "skok", Space: "skok",
  KeyE: "vlez", ArrowDown: "vlez", KeyS: "vlez",
  KeyF: "pest", KeyX: "pest", KeyR: "znovu", Escape: "menu", Enter: "ok", KeyM: "zvuk", KeyO: "oblek",
};
for (let i = 1; i <= 9; i++) KLAVESY["Digit" + i] = KLAVESY["Numpad" + i] = "level" + i;
addEventListener("keydown", e => {
  const k = KLAVESY[e.code];
  if (!k || e.ctrlKey || e.altKey || e.metaKey) return;
  e.preventDefault(); spustZvuk();
  if (!e.repeat) { drzi[k] = true; stisk[k] = true; }
});
addEventListener("keyup", e => { const k = KLAVESY[e.code]; if (k) drzi[k] = false; });
addEventListener("blur", () => { for (const k in drzi) drzi[k] = false; });

// ===== ZVUKY =====
let ac = null, ticho = false;
function spustZvuk() {
  if (!ac && window.AudioContext) ac = new AudioContext();
  if (ac && ac.state === "suspended") ac.resume();
}
function ton(f1, f2, t, typ = "square", hlasitost = 0.06, zpozdeni = 0) {
  if (!ac || ticho) return;
  const o = ac.createOscillator(), g = ac.createGain(), t0 = ac.currentTime + zpozdeni;
  o.type = typ;
  o.frequency.setValueAtTime(f1, t0); o.frequency.exponentialRampToValueAtTime(f2, t0 + t);
  g.gain.setValueAtTime(hlasitost, t0); g.gain.exponentialRampToValueAtTime(0.0005, t0 + t);
  o.connect(g).connect(ac.destination); o.start(t0); o.stop(t0 + t);
}
const ZVUK = {
  skok: () => ton(420, 760, 0.12),
  kridla: () => ton(600, 1000, 0.1, "triangle", 0.1),
  robotSkok: () => ton(130, 260, 0.16),
  zrni: () => { ton(880, 900, 0.06); ton(1320, 1330, 0.1, "square", 0.05, 0.06); },
  vlez: () => { ton(200, 500, 0.12, "sawtooth"); ton(500, 220, 0.14, "sawtooth", 0.06, 0.1); },
  vylez: () => ton(250, 900, 0.18, "sawtooth"),
  pest: () => ton(260, 70, 0.12, "sawtooth", 0.08),
  rana: () => ton(160, 40, 0.22, "square", 0.12),
  au: () => ton(700, 180, 0.3, "sawtooth", 0.08),
  paka: () => { ton(300, 600, 0.08); ton(600, 900, 0.14, "square", 0.06, 0.08); },
  vlajka: () => [523, 659, 784].forEach((f, i) => ton(f, f, 0.12, "triangle", 0.1, i * 0.09)),
  vyhra: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => ton(f, f, 0.18, "triangle", 0.12, i * 0.13)),
};

// ===== STAV HRY =====
let stav = "menu", cas = 0, h = null; // h = všechno o právě hraném levelu
let dosel = 1; // kam až ses dostal (může být i víc než levelů, aby se odemkly i ty, co teprve přibudou)
try { dosel = Math.max(1, +localStorage.getItem("robokure") || 1); } catch {}
let odemceno = Math.min(LEVELY.length, dosel);
let vybrany = odemceno - 1;
let oblek = 0; // který oblek má robot na sobě
try { oblek = Math.max(0, OBLEKY.findIndex(o => o.nazev === localStorage.getItem("robokure_oblek"))); } catch {}
function prevlec() {
  oblek = (oblek + 1) % OBLEKY.length;
  ZVUK.vlez();
  try { localStorage.setItem("robokure_oblek", OBLEKY[oblek].nazev); } catch {}
  if (stav === "hra") { hlaska("Oblek: " + OBLEKY[oblek].nazev); jiskry(stred(h.robot), h.robot.y + 40, 14); }
}

function telo(w, vyska) {
  return { x: 0, y: 0, w, h: vyska, vx: 0, vy: 0, zem: false, zemCas: 9, smer: 1, skokCas: 9, skoku: 0, krok: 0, pest: 9, zasah: false, mavani: 9 };
}
function postav(t, stredX, spodekY) { t.x = stredX - t.w / 2; t.y = spodekY - t.h; t.vx = t.vy = 0; }
const hrdina = () => h.vRobotovi ? h.robot : h.kure;
const stred = t => t.x + t.w / 2;
const prekryv = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
function hlaska(text) { h.zprava = text; h.zpravaCas = 2.2; }

function nactiLevel(cislo) {
  const L = LEVELY[cislo];
  const mapa = L.mapa.trim().split("\n").map(r => [...r.trim()]);
  h = {
    cislo, mapa, W: Math.max(...mapa.map(r => r.length)), H: mapa.length,
    vRobotovi: false, srdce: SRDCE, zrni: 0, zrniCelkem: 0, cas: 0, konec: 0,
    sepnuto: {}, predmety: [], slizaci: [], castice: [], vlajka: null, napis: null,
    otres: 0, zprava: "", zpravaCas: 0, nezranitelny: 0,
    kure: telo(KURE.w, KURE.h), robot: telo(ROBOT.w, ROBOT.hPrazdny),
  };
  const cedule = [];
  mapa.forEach((radek, y) => radek.forEach((z, x) => {
    const px = x * T, py = y * T;
    if (z === "P") h.startK = { x: px + T / 2, y: py + T };
    else if (z === "R") h.startR = { x: px + T / 2, y: py + T };
    else if ("ohK?F123456".includes(z)) {
      const p = { typ: z, x: px, y: py, aktivni: false };
      h.predmety.push(p);
      if (z === "o") h.zrniCelkem++;
      if (z === "?") cedule.push(p);
    } else if (z === "s" || z === "f" || z === "L" || z === "V") {
      const sef = z === "L" || z === "V", l = telo(sef ? 110 : 52, sef ? 100 : 42);
      postav(l, px + T / 2, py + T);
      Object.assign(l, { sef, liska: z === "f" || z === "V", smer: -1, zivoty: sef ? SEF_ZIVOTY : 1, omracena: 0, faze: "klid", fCas: 0, blik: 0, mrtva: 0, doma: { x: px + T / 2, y: py + T } });
      h.slizaci.push(l);
    } else return;
    radek[x] = ".";
  }));
  cedule.sort((a, b) => a.x - b.x).forEach((p, i) => { p.text = L.cedule[i] || "..."; });
  h.startK = h.startK || { x: 2 * T, y: T };
  h.startR = h.startR || h.startK;
  postav(h.kure, h.startK.x, h.startK.y); postav(h.robot, h.startR.x, h.startR.y);
  kamera(true);
  stav = "hra";
}

// ===== KOLIZE =====
function dlazdice(x, y) {
  if (x < 0 || x >= h.W) return "#";
  if (y >= h.H) return ".";
  return h.mapa[Math.max(0, y)][x] || ".";
}
function pevna(x, y) {
  const z = dlazdice(x, y);
  if (z === "#" || z === "B") return true;
  if (DVERE[z]) return !h.sepnuto[DVERE[z]];
  if (MOSTY[z]) return !!h.sepnuto[MOSTY[z]];
  return false;
}
function narazi(x, y, w, vyska) {
  for (let j = Math.floor(y / T); j <= Math.floor((y + vyska - 0.01) / T); j++)
    for (let i = Math.floor(x / T); i <= Math.floor((x + w - 0.01) / T); i++)
      if (pevna(i, j)) return true;
  return false;
}
function pohyb(t, dt) {
  t.naraz = 0;
  const uvnitrZdi = narazi(t.x, t.y, t.w, t.h);
  let nx = t.x + t.vx * dt;
  if (!uvnitrZdi && narazi(nx, t.y, t.w, t.h)) {
    t.naraz = Math.sign(t.vx);
    nx = t.vx > 0 ? Math.floor((nx + t.w) / T) * T - t.w : (Math.floor(nx / T) + 1) * T;
    t.vx = 0;
  }
  t.x = nx;

  const dy = t.vy * dt, spodek = t.y + t.h;
  let ny = t.y + dy;
  t.zem = false;
  if (dy >= 0) {
    const r = Math.floor((ny + t.h) / T);
    let opora = false;
    for (let i = Math.floor(t.x / T); i <= Math.floor((t.x + t.w - 0.01) / T); i++)
      if ((pevna(i, r) || dlazdice(i, r) === "=") && spodek <= r * T + 0.5) opora = true;
    if (opora) { ny = r * T - t.h; t.zem = true; t.vy = 0; }
    // Prázdný robot funguje pro kuře jako schůdek.
    if (t === h.kure) {
      const R = h.robot;
      if (t.x < R.x + R.w - 8 && t.x + t.w > R.x + 8 && spodek <= R.y + 2 && ny + t.h >= R.y) {
        ny = R.y - t.h; t.zem = true; t.vy = 0;
      }
    }
  } else if (!uvnitrZdi && narazi(t.x, ny, t.w, t.h)) {
    ny = (Math.floor(ny / T) + 1) * T; t.vy = 0;
  }
  t.y = ny;
}

// ===== JEDEN KROK HRY (60x za sekundu) =====
function krok(dt) {
  cas += dt;
  if (stisk.zvuk) ticho = !ticho;
  if (stisk.oblek) prevlec();
  if (stav === "menu") menuKrok();
  else if (stav === "hra") hraKrok(dt);
  else {
    h.cas += dt; castice(dt);
    if (stisk.menu) stav = "menu";
    else if ((stisk.ok || stisk.skok) && h.cas > 0.6) {
      if (h.cislo + 1 < LEVELY.length) nactiLevel(h.cislo + 1); else stav = "menu";
    }
  }
  for (const k in stisk) stisk[k] = false;
}
function menuKrok() {
  if (stisk.vpravo) vybrany = Math.min(odemceno - 1, vybrany + 1);
  if (stisk.vlevo) vybrany = Math.max(0, vybrany - 1);
  for (let i = 0; i < odemceno; i++) if (stisk["level" + (i + 1)]) return nactiLevel(i);
  if (stisk.ok || stisk.skok) nactiLevel(vybrany);
}
function hraKrok(dt) {
  h.cas += dt;
  h.nezranitelny = Math.max(0, h.nezranitelny - dt);
  h.zpravaCas -= dt;
  h.otres = Math.max(0, h.otres - dt * 30);
  if (stisk.menu) { vybrany = h.cislo; stav = "menu"; return; }
  if (stisk.znovu) { navrat(); return; }

  const t = hrdina(), N = h.vRobotovi ? ROBOT : KURE;

  // chůze
  const smer = (drzi.vpravo ? 1 : 0) - (drzi.vlevo ? 1 : 0);
  const zrych = (t.zem ? 2200 : 1500) * dt;
  t.vx += Math.max(-zrych, Math.min(zrych, smer * N.rychlost - t.vx));
  if (smer) t.smer = smer;
  if (t.zem) t.krok = smer ? t.krok + dt * (h.vRobotovi ? 9 : 16) : 0;

  // skok (hra promine, když ho zmáčkneš o kousek dřív nebo později)
  t.zemCas = t.zem ? 0 : t.zemCas + dt;
  t.skokCas = stisk.skok ? 0 : t.skokCas + dt;
  t.mavani += dt;
  if (t.zem) t.skoku = 0;
  if (t.skokCas < 0.12) {
    if (t.zemCas < 0.1) {
      t.vy = -N.skok; t.zemCas = 9; t.skokCas = 9; t.skoku = 1;
      if (h.vRobotovi) ZVUK.robotSkok(); else ZVUK.skok();
    } else if (!h.vRobotovi && t.skoku < 2 && stisk.skok) {
      t.vy = -KURE.skok2; t.skoku = 2; t.skokCas = 9; t.mavani = 0;
      ZVUK.kridla(); peri(stred(t), t.y + t.h, 4);
    }
  }

  if (stisk.vlez) { if (h.vRobotovi) vylez(); else vlez(); }

  h.robot.pest += dt;
  if (stisk.pest) {
    if (!h.vRobotovi) hlaska("Pěstí umí bouchat jen robot!");
    else if (h.robot.pest > 0.35) { h.robot.pest = 0; h.robot.zasah = false; ZVUK.pest(); }
  }
  if (h.vRobotovi && h.robot.pest > 0.06 && h.robot.pest < 0.2) uder();

  // pohyb těl
  if (!h.vRobotovi) h.robot.vx = 0;
  for (const x of h.vRobotovi ? [h.robot] : [h.kure, h.robot]) {
    x.vy = Math.min(900, x.vy + GRAVITACE * dt);
    x.plachti = x === h.kure && !!drzi.skok && x.vy > KURE.plachteni;
    if (x.plachti) x.vy = KURE.plachteni;
    const bylNaZemi = x.zem, pad = x.vy;
    pohyb(x, dt);
    if (x === h.robot && x.zem && !bylNaZemi && pad > 300) { h.otres = Math.max(h.otres, 4); prach(stred(x), x.y + x.h, 8); }
  }

  predmetyKrok();
  if (stav !== "hra") return;
  slizaciKrok(dt);
  bodaky();
  if (!h.vRobotovi && h.robot.y > h.H * T + 200) {
    const m = h.vlajka || h.startR;
    postav(h.robot, m.x, m.y); hlaska("Robot spadl! Čeká zpátky na tebe.");
  }
  if (hrdina().y > h.H * T + 80) { ZVUK.au(); navrat(); }
  castice(dt);
  kamera(false);
}

// ===== KUŘE A ROBOT =====
function muzeVlezt() {
  const r = h.robot;
  return prekryv(h.kure, { x: r.x - 22, y: r.y - 24, w: r.w + 44, h: r.h + 24 });
}
function vlez() {
  if (!muzeVlezt()) return;
  const r = h.robot, y = r.y + r.h - ROBOT.h;
  if (narazi(r.x, y, r.w, ROBOT.h)) { hlaska("Tady je na hlavu málo místa!"); return; }
  r.y = y; r.h = ROBOT.h; r.smer = h.kure.smer; r.skoku = 1; r.skokCas = 9;
  h.vRobotovi = true;
  ZVUK.vlez(); jiskry(stred(r), r.y + 30, 14);
}
function vylez() {
  // Kuře vyletí nahoru jako špunt. Prázdný robot zůstane stát.
  const r = h.robot, k = h.kure;
  k.x = stred(r) - k.w / 2; k.y = r.y; k.vx = r.vx; k.vy = -560; k.smer = r.smer;
  k.zem = false; k.zemCas = 9; k.skokCas = 9; k.skoku = 1.5; // jedno mávnutí křídly mu ještě zbývá
  r.y += r.h - ROBOT.hPrazdny; r.h = ROBOT.hPrazdny; r.vx = 0; r.pest = 9;
  h.vRobotovi = false;
  ZVUK.vylez(); peri(stred(k), k.y + 20, 8);
}
function uder() {
  const r = h.robot, dosah = 96;
  const p = { x: r.smer > 0 ? stred(r) : stred(r) - dosah, y: r.y + 4, w: dosah, h: r.h - 6 };
  for (let j = Math.max(0, Math.floor(p.y / T)); j <= Math.floor((p.y + p.h) / T); j++)
    for (let i = Math.floor(p.x / T); i <= Math.floor((p.x + p.w) / T); i++)
      if (dlazdice(i, j) === "B") {
        h.mapa[j][i] = "."; h.otres = 7; ZVUK.rana();
        for (let n = 0; n < 7; n++) castic(i * T + 24, j * T + 24, "#c2553a", 9, 320);
      }
  if (r.zasah) return;
  for (const l of h.slizaci) if (l.zivoty > 0 && prekryv(p, l)) { r.zasah = true; zranSlizaka(l, r.smer); }
}
function zran(odkudX) {
  if (h.nezranitelny > 0) return;
  const t = hrdina();
  h.srdce--; h.nezranitelny = 1.5; h.otres = 8; ZVUK.au();
  t.vx = (stred(t) < odkudX ? -1 : 1) * 380; t.vy = -380; t.skoku = 1.5;
  peri(stred(t), t.y + 20, 12);
  if (h.srdce <= 0) navrat();
}
function navrat() { // zpátky k vlajce (nebo na start)
  h.srdce = SRDCE; h.nezranitelny = 1.2; h.robot.pest = 9;
  for (const l of h.slizaci) if (l.sef && l.zivoty > 0) { postav(l, l.doma.x, l.doma.y); l.faze = "klid"; }
  h.vRobotovi = !!h.vlajka;
  h.robot.h = h.vRobotovi ? ROBOT.h : ROBOT.hPrazdny;
  const m = h.vlajka || h.startR;
  postav(h.robot, m.x, m.y); postav(h.kure, h.startK.x, h.startK.y);
  kamera(true);
}

// ===== PŘEDMĚTY =====
function predmetyKrok() {
  const t = hrdina();
  h.napis = null;
  for (const p of h.predmety) {
    const sx = p.x + T / 2, dotek = prekryv(t, { x: p.x + 8, y: p.y + 8, w: 32, h: 40 });
    if (p.typ === "o" && dotek) { p.pryc = true; h.zrni++; ZVUK.zrni(); jiskry(sx, p.y + 24, 5); }
    else if (p.typ === "h" && dotek && h.srdce < SRDCE) { p.pryc = true; h.srdce++; ZVUK.vlajka(); }
    else if (p.typ === "?" && Math.abs(stred(t) - sx) < 100 && Math.abs(t.y + t.h - p.y - T) < 130) h.napis = p;
    else if (p.typ === "K" && dotek && h.vRobotovi && !p.aktivni) {
      for (const q of h.predmety) if (q.typ === "K") q.aktivni = false;
      p.aktivni = true; h.vlajka = { x: sx, y: p.y + T }; ZVUK.vlajka();
    } else if ("123".includes(p.typ)) {
      const r = h.robot;
      const tlaci = r.x < p.x + 44 && r.x + r.w > p.x + 4 && Math.abs(r.y + r.h - p.y - T) < 6;
      if (tlaci !== p.aktivni && (tlaci || !veDverich(p.typ))) { // dveře nikoho nepřivřou
        p.aktivni = tlaci; h.sepnuto[p.typ] = tlaci; ZVUK.paka();
      }
      if (!tlaci && !h.vRobotovi && h.zpravaCas <= 0 && prekryv(h.kure, { x: p.x, y: p.y + 30, w: T, h: 20 }))
        hlaska("Kuře je moc lehké. Chce to robota!");
    } else if ("456".includes(p.typ) && dotek && !p.aktivni) {
      p.aktivni = true; h.sepnuto[p.typ] = true; h.otres = 5; ZVUK.paka(); jiskry(sx, p.y + 20, 10);
    } else if (p.typ === "F" && dotek) {
      if (h.vRobotovi) vyhraj(p);
      else if (h.zpravaCas <= 0) hlaska("Bez robota ne! Dojdi pro něj.");
    }
  }
  h.predmety = h.predmety.filter(p => !p.pryc);
}
function vyhraj(p) {
  stav = "vyhra"; h.konec = h.cas; h.cas = 0; ZVUK.vyhra();
  dosel = Math.max(dosel, h.cislo + 2);
  odemceno = Math.min(LEVELY.length, dosel);
  vybrany = Math.min(LEVELY.length - 1, h.cislo + 1);
  try { localStorage.setItem("robokure", dosel); } catch {}
  for (let i = 0; i < 60; i++) castic(p.x + 24, p.y, ["#ffd42a", "#ff5d5d", "#4dabf7", "#2ec4b6"][i % 4], 8, 600);
}
function veDverich(cislo) {
  for (const t of [h.kure, h.robot])
    for (let j = Math.floor(t.y / T); j <= Math.floor((t.y + t.h - 1) / T); j++)
      for (let i = Math.floor(t.x / T); i <= Math.floor((t.x + t.w - 1) / T); i++)
        if (DVERE[dlazdice(i, j)] === cislo) return true;
  return false;
}
function bodaky() {
  if (h.vRobotovi) return;
  const k = h.kure, j = Math.floor((k.y + k.h - 1) / T);
  for (let i = Math.floor((k.x + 6) / T); i <= Math.floor((k.x + k.w - 6) / T); i++)
    if (dlazdice(i, j) === "^" && k.y + k.h > j * T + 22) { zran(i * T + T / 2); return; }
}

// ===== SLIZÁCI =====
function zranSlizaka(l, smer) {
  if (l.blik > 0) return;
  if (!l.sef && !l.maly && !l.liska) { rozdel(l); return; }
  l.zivoty--; l.blik = l.sef ? 1.7 : 0.5; h.otres = 8; ZVUK.rana();
  l.vx = smer * (l.sef ? 160 : 420); l.vy = l.sef ? -250 : -420;
  l.faze = "omrak"; l.fCas = 0.7;
  jiskry(stred(l), l.y + l.h / 2, l.sef ? 18 : 10);
  if (l.zivoty <= 0) {
    l.vy = -520;
    if (l.sef) {
      const zbyvaSef = h.slizaci.some(q => q.sef && q.zivoty > 0); // dveře čekají na posledního šéfa
      if (!zbyvaSef) h.sepnuto[6] = true;
      hlaska((l.liska ? "Liščí" : "Slizí") + " král je poražený!" + (zbyvaSef ? "" : " Dveře jsou otevřené.")); ZVUK.vlajka();
    }
  }
}
// Velký slizák se po ráně rozdělí na dva malé. Malý už se nedělí.
function rozdel(l) {
  h.otres = 8; ZVUK.rana();
  for (let n = 0; n < 12; n++) castic(stred(l), l.y + l.h / 2, "#00e000", 8, 300);
  for (const smer of [-1, 1]) {
    const m = { ...l, ...telo(30, 25), maly: true, smer, zivoty: 1, blik: 0.5, omracena: 1.6, krok: 0 };
    postav(m, stred(l) + smer * 10, l.y + l.h);
    m.vx = smer * 170; m.vy = -380;
    h.slizaci.push(m);
  }
  l.zivoty = 0; l.mrtva = 9; // velký zmizí
}
function slizaciKrok(dt) {
  for (const l of h.slizaci) {
    const t = hrdina();
    l.blik -= dt; l.omracena -= dt; l.fCas -= dt;
    l.vy = Math.min(900, l.vy + GRAVITACE * dt);
    if (l.zivoty <= 0) { l.mrtva += dt; l.x += l.vx * dt; l.y += l.vy * dt; continue; }
    if (l.sef) sefKrok(l, t);
    else if (l.omracena > 0) { if (l.zem) l.vx = 0; }
    else {
      l.vx = l.smer * (l.maly ? 120 : 90); l.krok += dt * 10;
      if ((stred(l) - l.doma.x) * l.smer > HLIDKA) l.smer *= -1;
      if (l.zem) { // na kraji a před bodáky se otočí
        const px = Math.floor((l.smer > 0 ? l.x + l.w + 4 : l.x - 4) / T), py = Math.floor((l.y + l.h + 4) / T);
        if ((!pevna(px, py) && dlazdice(px, py) !== "=") || dlazdice(px, py - 1) === "^") { l.smer *= -1; l.vx = 0; }
      }
    }
    pohyb(l, dt);
    if (l.naraz) {
      l.smer = -l.naraz;
      if (l.sef && l.faze === "beh") { l.faze = "omrak"; l.fCas = 1.2; h.otres = 8; ZVUK.rana(); }
    }
    if (!prekryv(t, l) || l.omracena > 0) continue;
    if (!l.sef && t.vy > 60 && t.y + t.h < l.y + l.h * 0.55) { // skok na hlavu
      if (h.vRobotovi) { zranSlizaka(l, t.smer); t.vy = -300; }
      else { l.omracena = 3; t.vy = -560; t.skoku = 1.5; ZVUK.skok(); jiskry(stred(l), l.y, 6); }
    } else if (l.faze !== "omrak") zran(stred(l));
  }
  h.slizaci = h.slizaci.filter(l => l.mrtva < 2 && l.y < h.H * T + 300);
}
// Šéf: čeká -> napřáhne se -> rozběhne se -> chvíli je omráčený (tehdy do něj!).
function sefKrok(l, t) {
  const d = stred(t) - stred(l);
  if (l.faze === "klid") {
    l.vx = 0;
    if (Math.abs(d) < 480) { l.faze = "naprah"; l.fCas = 0.9; }
  } else if (l.faze === "naprah") {
    l.vx = 0; l.smer = Math.sign(d) || 1;
    if (l.fCas <= 0) {
      if (Math.abs(d) > 700) l.faze = "klid";
      else { l.faze = "beh"; l.fCas = 1.5; if (l.zivoty <= 3) l.vy = -620; ZVUK.robotSkok(); }
    }
  } else if (l.faze === "beh") {
    l.vx = l.smer * (330 - l.zivoty * 14); l.krok += 0.25;
    if (l.fCas <= 0) { l.faze = "omrak"; l.fCas = 1; }
  } else {
    if (l.zem) l.vx *= 0.9;
    if (l.fCas <= 0) { l.faze = "naprah"; l.fCas = 0.8; }
  }
}

// ===== KAMERA A ČÁSTICE =====
const kam = { x: 0, y: 0 };
function kamera(hned) {
  const t = hrdina(), r = hned ? 1 : 0.09;
  const cx = Math.max(0, Math.min(h.W * T - VW, stred(t) - VW / 2 + t.smer * 60));
  const cy = Math.max(0, Math.min(h.H * T - VH, t.y + t.h - VH * 0.68));
  kam.x += (cx - kam.x) * r; kam.y += (cy - kam.y) * r;
}
function castic(x, y, barva, v, sila) {
  if (h.castice.length > 300) return;
  const u = Math.random() * 6.28, s = sila * (0.3 + Math.random() * 0.7);
  h.castice.push({ x, y, vx: Math.cos(u) * s, vy: Math.sin(u) * s - sila * 0.4, barva, v: v * (0.6 + Math.random() * 0.6), t: 0.5 + Math.random() * 0.5, rot: u });
}
const peri = (x, y, n) => { while (n--) castic(x, y, "#ffd42a", 6, 180); };
const prach = (x, y, n) => { while (n--) castic(x + (Math.random() - 0.5) * 70, y, "#e9e0cc", 7, 90); };
const jiskry = (x, y, n) => { while (n--) castic(x, y, n % 2 ? "#fff" : "#ffd42a", 5, 260); };
function castice(dt) {
  for (const p of h.castice) { p.t -= dt; p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += dt * 6; }
  h.castice = h.castice.filter(p => p.t > 0);
}
