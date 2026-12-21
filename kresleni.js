"use strict";
// Všechno, co je vidět na obrazovce.

const BARVY = { 1: "#ff5d5d", 2: "#4dabf7", 3: "#b16cea", 4: "#ff9f1c", 5: "#2ec4b6", 6: "#e84393" };
const OBRYS = "#111";
const PISMO = '"Trebuchet MS", "Segoe UI", sans-serif';
const TEMA = [ // barvy levelů (pak se opakují)
  { typ: "kopce", nebe: ["#7fd0f5", "#d9f3ff"], dal: "#a5d8b0", bliz: "#7cc489", zem: "#8a5a34", vrch: "#5fb548" },
  { typ: "mesto", nebe: ["#f5b27f", "#ffe9c9"], dal: "#d99e85", bliz: "#b9796a", zem: "#5c6275", vrch: "#99a1b8" },
  { typ: "noc", nebe: ["#2b2350", "#7a4a7c"], dal: "#4b3563", bliz: "#37264d", zem: "#4a3040", vrch: "#b5523b" },
  { typ: "kopce", nebe: ["#ffc98a", "#fff0d0"], dal: "#d9a05b", bliz: "#b8743a", zem: "#6b4426", vrch: "#d9822b" },
  { typ: "kopce", nebe: ["#7cc8ee", "#fff3cf"], dal: "#eccb8a", bliz: "#dcae62", zem: "#b07a3c", vrch: "#f5d982" },
  { typ: "kopce", nebe: ["#8fc1ee", "#eef8ff"], dal: "#cfe5f3", bliz: "#a9cbe3", zem: "#5f7f9c", vrch: "#f4fbff" },
  { typ: "noc", nebe: ["#0d1738", "#34528a"], dal: "#243b63", bliz: "#182a4a", zem: "#33405e", vrch: "#4fae7a" },
  { typ: "noc", nebe: ["#3a1020", "#a8433a"], dal: "#5a1a2a", bliz: "#40101d", zem: "#4b4b58", vrch: "#9a9aab" },
];

// ===== PLÁTNO =====
const platno = document.getElementById("platno");
const c = platno.getContext("2d");
let mer = 1;
function velikost() {
  const s = Math.min(innerWidth / VW, innerHeight / VH), d = Math.min(2, window.devicePixelRatio || 1); // víc by telefon zpomalilo
  platno.style.width = VW * s + "px"; platno.style.height = VH * s + "px";
  platno.width = Math.round(VW * s * d); platno.height = Math.round(VH * s * d);
  mer = platno.width / VW;
}
addEventListener("resize", velikost); velikost();

// ===== OBRÁZKY =====
const IMG = {};
// Díly robota se pro každý oblek přebarví: původní barva -> část oblečení.
const PREBARVI = {
  rukaL: { "#d45500": "ramena" }, rukaP: { "#d45500": "ramena" },
  trup: { "#800000": "tricko", "#ff0000": "prsa" },
  nohy: { "#000080": "kalhoty", "#552200": "boty" },
};
const vsechnyObrazky = Object.entries(OBRAZKY).flatMap(([k, svg]) => !PREBARVI[k] ? [[k, svg]] :
  OBLEKY.map((o, i) => [k + i, svg.replace(/fill:(#\w{6})/g, (cele, b) => PREBARVI[k][b] ? "fill:" + o[PREBARVI[k][b]] : cele)]));
const obrazkyHotove = Promise.all(vsechnyObrazky.map(([k, svg]) => new Promise(ok => {
  const i = new Image();
  i.onload = () => {
    const p = document.createElement("canvas");
    p.width = i.width; p.height = i.height;
    p.getContext("2d").drawImage(i, 0, 0);
    IMG[k] = p; ok();
  };
  i.onerror = ok;
  i.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
})));

// ===== POMOCNÍCI =====
function dokresli(vypln, tl) {
  c.fillStyle = vypln; c.fill();
  if (tl) { c.lineWidth = tl; c.strokeStyle = OBRYS; c.stroke(); }
}
function obd(x, y, w, v, r, vypln, tl = 3) { c.beginPath(); c.roundRect(x, y, w, v, r); dokresli(vypln, tl); }
function tvar(body, vypln, tl = 3) { c.beginPath(); body.forEach(([x, y]) => c.lineTo(x, y)); c.closePath(); dokresli(vypln, tl); }
function kruh(x, y, rx, ry, vypln, tl = 3) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); dokresli(vypln, tl); }
function cara(...b) { c.beginPath(); for (let i = 0; i < b.length; i += 2) c.lineTo(b[i], b[i + 1]); c.stroke(); }
function text(s, x, y, v, barva = "#fff", zar = "center", obrys = 0) {
  c.font = `900 ${v}px ${PISMO}`; c.textAlign = zar; c.textBaseline = "middle";
  if (obrys) { c.lineWidth = obrys; c.strokeStyle = OBRYS; c.strokeText(s, x, y); }
  c.fillStyle = barva; c.fillText(s, x, y);
}

// ===== POSTAVY =====
// Díly jsou v souřadnicích původní kresby: robot má střed x=765 a podrážky y=921,
// kuře má střed x=822 a podrážky y=269.
const KRESBA = 0.2353;
function dil(k, x, y) { if (PREBARVI[k]) k += oblek; if (IMG[k]) c.drawImage(IMG[k], x, y, IMG[k].width / 2, IMG[k].height / 2); }

function kresliKure(x, y, smer, o = {}) {
  const m = KRESBA * (o.m || 1), X = 725 - 822, Y = 70 - 269;
  const houp = o.krok ? Math.abs(Math.sin(o.krok)) * 8 : Math.sin(cas * 4) * 2;
  c.save(); c.translate(x, y); c.scale(smer * m, m);
  if (o.nohy !== false) for (const [k, s] of [["kureNohaL", 1], ["kureNohaP", -1]]) {
    const f = o.krok ? Math.sin(o.krok) * s : 0;
    c.save(); c.translate(f * 18, -Math.max(0, f) * 22 - (o.vzduch ? 8 : 0)); dil(k, X, Y); c.restore();
  }
  if (o.kridla !== undefined) for (const s of [-1, 1]) {
    c.save(); c.translate(s * 74, -105 - houp); c.scale(s, 1); c.rotate(o.kridla);
    c.beginPath(); c.moveTo(0, -22); c.quadraticCurveTo(60, -38, 86, -8);
    c.lineTo(64, -4); c.lineTo(72, 14); c.lineTo(46, 10); c.lineTo(44, 28);
    c.quadraticCurveTo(14, 30, 0, 18); c.closePath(); dokresli("#ffd42a", 5); c.restore();
  }
  c.translate(0, -houp); dil("kureTelo", X, Y);
  c.restore();
}
function kresliRobota(x, y, smer, o = {}) {
  const m = KRESBA * (o.m || 1), X = 530 - 765, Y = 510 - 921, kr = o.krok || 0;
  const houp = kr ? Math.abs(Math.sin(kr)) * 10 : o.hlava ? Math.sin(cas * 3) * 3 : 0;
  const bije = o.pest < 0.3;
  const mav = kr ? Math.sin(kr) * 0.35 : 0;
  c.save(); c.translate(x, y); c.scale(smer * m, m);
  const ruka = (k, rameno, uhel, ven = 0) => {
    c.save(); c.translate(rameno + ven, -346 - houp); c.rotate(uhel); c.translate(-rameno, 346); dil(k, X, Y); c.restore();
  };
  ruka("rukaL", -162, o.vzduch ? 0.5 : mav);
  if (!bije) ruka("rukaP", 159, o.vzduch ? -0.5 : mav);
  if (o.hlava) {
    c.save(); c.scale(1 / KRESBA, 1 / KRESBA);
    kresliKure(0, (-352 - houp) * KRESBA, 1, { nohy: false }); c.restore();
  }
  for (const s of [-1, 1]) { // každá nohavice se zvedá zvlášť
    c.save(); c.translate(0, -Math.max(0, Math.sin(kr) * s) * 26);
    c.beginPath(); c.rect(s < 0 ? -300 : 0, -140, 300, 160); c.clip(); dil("nohy", X, Y); c.restore();
  }
  c.save(); c.translate(0, -houp); dil("trup", X, Y); c.restore();
  if (bije) {
    const sila = Math.min(1, o.pest / 0.05, (0.3 - o.pest) / 0.08);
    ruka("rukaP", 159, -Math.PI / 2 * sila, Math.sin(o.pest / 0.3 * Math.PI) * 60 - 40);
  }
  c.restore();
}
function kresliSlizaka(l) {
  // Kresba je 900 bodů široká: střed těla má x=427, spodek y=480, oči [369, 115] a [510, 103].
  const m = l.sef ? 0.218 : l.maly ? 0.058 : 0.0964;
  const omraceny = l.omracena > 0 || l.zivoty <= 0 || (l.sef && l.faze === "omrak");
  const mack = omraceny ? -0.12 : l.vx ? Math.sin(l.krok) * 0.1 : Math.sin(cas * 4) * 0.04; // natahuje se a mačká
  c.save(); c.translate(stred(l), l.y + l.h);
  if (l.zivoty <= 0) { c.translate(0, -l.h / 2); c.rotate(l.mrtva * 9); c.translate(0, l.h / 2); }
  if (l.sef && l.faze === "naprah") c.translate(Math.sin(cas * 60) * 3, 0);
  if (l.blik > 0 && Math.sin(cas * 50) > 0) c.globalAlpha = 0.45;
  c.scale(-l.smer * m * (1 - mack), m * (1 + mack)); c.translate(-427, -480);
  if (l.sef) tvar([[310, 50], [285, -75], [360, -20], [427, -100], [494, -20], [569, -75], [544, 50]], "#ffd42a", 10);
  if (IMG.slizakTelo) c.drawImage(IMG.slizakTelo, 0, 0);
  if (omraceny) {
    c.lineWidth = 14; c.strokeStyle = OBRYS;
    for (const [x, y] of [[369, 112], [510, 103]]) { cara(x - 28, y - 28, x + 28, y + 28); cara(x + 28, y - 28, x - 28, y + 28); }
  } else if (IMG.slizakOci) c.drawImage(IMG.slizakOci, 0, 0);
  c.restore();
}
function kresliLisku(l) {
  const O = "#f0641e", k = Math.sin(l.krok) * 5;
  const omracena = l.omracena > 0 || l.zivoty <= 0 || (l.sef && l.faze === "omrak");
  c.save(); c.translate(stred(l), l.y + l.h);
  if (l.zivoty <= 0) { c.translate(0, -l.h / 2); c.rotate(l.mrtva * 9); c.translate(0, l.h / 2); }
  if (l.sef && l.faze === "naprah") c.translate(Math.sin(cas * 60) * 3, 0);
  c.scale(l.sef ? 2.1 : 1, l.sef ? 2.1 : 1);
  c.scale(-l.smer, 1);
  if (l.blik > 0 && Math.sin(cas * 50) > 0) c.globalAlpha = 0.45;
  tvar([[14, -24], [26, -40], [42, -38], [34, -24], [20, -14]], O);
  tvar([[33, -39], [42, -38], [37, -30]], "#fff", 2);
  for (const [nx, f] of [[-10, k], [-3, -k], [10, -k], [17, k]]) obd(nx + f - 3, -12, 6, 12, 2, "#3a1d14", 2);
  obd(-16, -28, 38, 20, 9, O);
  tvar([[-26, -40], [-22, -50], [-14, -41]], O); tvar([[-12, -42], [-4, -50], [-2, -38]], O);
  tvar([[-30, -40], [-2, -41], [-3, -24], [-15, -16], [-34, -22]], O);
  tvar([[-33, -25], [-18, -27], [-6, -22], [-15, -16], [-33, -21]], "#fff", 2);
  kruh(-34, -24, 3, 3, "#111", 0);
  if (l.sef) tvar([[-24, -41], [-27, -58], [-19, -50], [-14, -61], [-9, -50], [-1, -58], [-4, -41]], "#ffd42a", 2);
  c.strokeStyle = OBRYS;
  if (omracena) {
    c.lineWidth = 2;
    for (const x of [-21, -9]) { cara(x - 3, -36, x + 3, -30); cara(x + 3, -36, x - 3, -30); }
    for (let i = 0; i < 3; i++) { const a = cas * 5 + i * 2.1; text("★", -14 + Math.cos(a) * 18, (l.sef ? -64 : -56) + Math.sin(a) * 4, 10, "#ffd42a", "center", 2); }
  } else {
    for (const x of [-21, -9]) { kruh(x, -32, 4, 4, "#fff", 2); kruh(x - 1, -32, 1.6, 1.6, "#111", 0); }
    c.lineWidth = 3; cara(-27, -39, -17, -35); cara(-3, -39, -13, -35);
  }
  c.restore();
}
function srdicko(x, y, v, barva) {
  c.save(); c.translate(x, y); c.scale(v, v);
  c.beginPath(); c.moveTo(0, 9); c.bezierCurveTo(-18, -3, -9, -14, 0, -5); c.bezierCurveTo(9, -14, 18, -3, 0, 9); c.closePath();
  dokresli(barva, 2.5); c.restore();
}
function zrnko(x, y, v = 1) {
  c.save(); c.translate(x, y); c.rotate(0.3); c.scale(v, v);
  c.beginPath(); c.moveTo(0, -10); c.bezierCurveTo(12, -4, 9, 10, 0, 10); c.bezierCurveTo(-9, 10, -12, -4, 0, -10);
  dokresli("#ffd42a", 2.5); c.lineWidth = 2; c.strokeStyle = "#fff"; cara(-3, 1, -1, 5); c.restore();
}

// ===== SVĚT =====
function pozadi(cislo, px) {
  const t = TEMA[cislo % TEMA.length], g = c.createLinearGradient(0, 0, 0, VH);
  g.addColorStop(0, t.nebe[0]); g.addColorStop(1, t.nebe[1]); c.fillStyle = g; c.fillRect(0, 0, VW, VH);
  if (t.typ === "noc") {
    kruh(780, 150, 42, 42, "#f4e7c5", 0);
    c.fillStyle = "#ffffff99"; for (let n = 0; n < 40; n++) c.fillRect((n * 197) % VW, (n * 83) % 260, 2, 2);
  } else {
    kruh(800, 150, 44, 44, "#fff3b0", 0);
    for (let n = 0; n < 5; n++) {
      const x = ((n * 290 - px * 0.1) % 1400 + 1400) % 1400 - 150, y = 70 + (n * 53) % 110;
      c.beginPath(); c.ellipse(x, y, 50, 20, 0, 0, 7); c.ellipse(x + 28, y - 14, 30, 22, 0, 0, 7); c.fillStyle = "#ffffffc0"; c.fill();
    }
  }
  for (const [barva, p, zaklad, v] of [[t.dal, 0.2, 330, 70], [t.bliz, 0.4, 410, 50]]) {
    c.fillStyle = barva;
    if (t.typ === "mesto") {
      const kus = 130;
      for (let n = Math.floor(px * p / kus); n * kus < px * p + VW; n++) {
        const x = Math.floor(n * kus - px * p), vys = v + (n * n * 37) % 90;
        c.fillRect(x, zaklad - vys, kus + 1, VH); c.fillRect(x + 20, zaklad - vys - 60, 24, 80);
      }
    } else {
      c.beginPath(); c.moveTo(0, VH);
      for (let x = 0; x <= VW; x += 12) { const u = (x + px * p) / 130; c.lineTo(x, zaklad - v * (Math.sin(u) * 0.6 + Math.sin(u * 2.3 + 1) * 0.4)); }
      c.lineTo(VW, VH); c.fill();
    }
  }
}
function kresliMapu() {
  const t = TEMA[h.cislo % TEMA.length];
  const x0 = Math.floor(kam.x / T) - 1, x1 = x0 + VW / T + 2, y0 = Math.floor(kam.y / T) - 1, y1 = y0 + Math.ceil(VH / T) + 2;
  const zem = (i, j) => dlazdice(i, Math.min(j, h.H - 1)) === "#";
  for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
    const x = i * T, y = j * T, z = dlazdice(i, j);
    c.lineWidth = 3; c.strokeStyle = OBRYS;
    if (zem(i, j)) {
      c.fillStyle = t.zem; c.fillRect(x, y, T + 0.5, T + 0.5);
      c.fillStyle = "#00000022"; c.fillRect(x + Math.abs(i * 17 + j * 29) % 34, y + 20 + Math.abs(i * 13 + j * 7) % 18, 9, 5);
      if (!zem(i, j - 1)) { c.fillStyle = t.vrch; c.fillRect(x, y, T + 0.5, 13); }
    } else if (z === "=") obd(x, y + 1.5, T, 13, 3, "#c98d4e");
    else if (z === "B") {
      c.fillStyle = "#c2553a"; c.fillRect(x, y, T, T); c.strokeRect(x, y, T, T);
      cara(x, y + 16, x + T, y + 16); cara(x, y + 32, x + T, y + 32);
      for (const [a, b] of [[24, 0], [12, 16], [36, 16], [24, 32]]) cara(x + a, y + b, x + a, y + b + 16);
    } else if (z === "^") {
      for (let n = 0; n < 48; n += 16) tvar([[x + n, y + T], [x + n + 8, y + 20], [x + n + 16, y + T]], "#d5dbe6", 2.5);
    } else if (DVERE[z]) {
      const b = BARVY[DVERE[z]];
      if (pevna(i, j)) { obd(x + 4, y + 1, T - 8, T - 2, 4, b); cara(x + 12, y + 14, x + 36, y + 14); cara(x + 12, y + 34, x + 36, y + 34); }
      else { c.fillStyle = b + "40"; c.fillRect(x + 4, y, T - 8, T); }
    } else if (MOSTY[z]) {
      const b = BARVY[MOSTY[z]];
      if (pevna(i, j)) obd(x, y + 1.5, T, 22, 3, b);
      else { c.setLineDash([7, 7]); c.strokeStyle = b; c.strokeRect(x + 3, y + 3, T - 6, 18); c.setLineDash([]); }
    }
  }
  // obrysy země až nakonec, ať je nic nepřekryje
  c.lineWidth = 3; c.strokeStyle = OBRYS;
  for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) if (zem(i, j)) {
    const x = i * T, y = j * T;
    if (!zem(i, j - 1)) cara(x, y, x + T, y);
    if (!zem(i, j + 1)) cara(x, y + T, x + T, y + T);
    if (!zem(i - 1, j)) cara(x, y, x, y + T);
    if (!zem(i + 1, j)) cara(x + T, y, x + T, y + T);
  }
}
function kresliPredmety() {
  for (const p of h.predmety) {
    const y = p.y, sx = p.x + 24;
    if (sx < kam.x - 100 || sx > kam.x + VW + 100) continue;
    if (p.typ === "o") zrnko(sx, y + 26 + Math.sin(cas * 4 + sx) * 3);
    else if (p.typ === "h") srdicko(sx, y + 26 + Math.sin(cas * 4) * 3, 1.5, "#ff3b4e");
    else if (p.typ === "?") { obd(sx - 4, y + 24, 8, 24, 1, "#8a5a34"); obd(sx - 20, y + 2, 40, 28, 4, "#e5b678"); text("?", sx, y + 17, 20, "#3a1d14"); }
    else if (p.typ === "K") {
      obd(sx - 16, y - 24, 5, 72, 2, "#ddd", 2.5);
      tvar([[sx - 11, y - 22], [sx + 24, y - 10 + (p.aktivni ? Math.sin(cas * 8) * 4 : 0)], [sx - 11, y + 4]], p.aktivni ? "#4cd964" : "#9aa0ad");
    } else if (p.typ === "F") {
      obd(sx - 60, y - 70, 7, 118, 2, "#ddd", 2.5); obd(sx + 53, y - 70, 7, 118, 2, "#ddd", 2.5);
      obd(sx - 72, y - 108, 144, 44, 8, "#ffd42a"); text("CÍL", sx, y - 85, 28, "#111");
    } else if ("123".includes(p.typ)) {
      obd(sx - 20, y + (p.aktivni ? 35 : 24), 40, 17, 4, BARVY[p.typ]); obd(sx - 26, y + 40, 52, 8, 2, "#444");
    } else {
      c.save(); c.translate(sx, y + 40); c.rotate(p.aktivni ? 0.7 : -0.7);
      obd(-3, -32, 6, 32, 2, "#ddd", 2.5); kruh(0, -34, 8, 8, BARVY[p.typ]); c.restore();
      obd(sx - 16, y + 36, 32, 12, 4, "#444");
    }
  }
}

// ===== OBRAZOVKY =====
function kresliHru() {
  const r = h.robot, k = h.kure, o = h.otres;
  pozadi(h.cislo, kam.x);
  c.save();
  c.translate(-kam.x + (Math.random() - 0.5) * o, -kam.y + (Math.random() - 0.5) * o);
  kresliMapu(); kresliPredmety();
  for (const l of h.slizaci) if (l.liska) kresliLisku(l); else kresliSlizaka(l);
  const blik = h.nezranitelny > 0 && stav === "hra" && Math.sin(cas * 40) > 0.2 ? 0.4 : 1;
  if (h.vRobotovi) c.globalAlpha = blik;
  kresliRobota(stred(r), r.y + r.h, r.smer, { krok: h.vRobotovi && r.zem ? r.krok : 0, vzduch: !r.zem, pest: r.pest, hlava: h.vRobotovi });
  c.globalAlpha = 1;
  if (!h.vRobotovi) {
    c.globalAlpha = blik;
    const kridla = k.zem ? undefined : k.plachti ? Math.sin(cas * 30) * 0.5 : k.mavani < 0.25 ? Math.sin(k.mavani * 50) : 0.5;
    kresliKure(stred(k), k.y + k.h, k.smer, { krok: k.zem ? k.krok : 0, vzduch: !k.zem, kridla });
    c.globalAlpha = 1;
    if (muzeVlezt()) { const y = r.y - 60 + Math.sin(cas * 6) * 3; obd(stred(r) - 17, y - 17, 34, 34, 7, "#fff"); text("E", stred(r), y + 1, 22, "#111"); }
  }
  for (const p of h.castice) {
    c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.globalAlpha = Math.min(1, p.t * 3);
    c.fillStyle = p.barva; c.fillRect(-p.v / 2, -p.v / 2, p.v, p.v); c.restore();
  }
  c.restore();

  for (let i = 0; i < SRDCE; i++) srdicko(34 + i * 38, 32, 1.35, i < h.srdce ? "#ff3b4e" : "#00000055");
  zrnko(VW - 104, 32, 1.2); text(`${h.zrni}/${h.zrniCelkem}`, VW - 84, 33, 22, "#fff", "left", 5);
  text(`${h.cislo + 1}. ${LEVELY[h.cislo].nazev}`, VW / 2, 28, 20, "#fff", "center", 5);
  if (stav !== "hra") return;
  const sef = h.slizaci.find(l => l.sef && l.zivoty > 0 && l.faze !== "klid");
  if (sef) {
    text(sef.liska ? "LIŠČÍ KRÁL" : "SLIZÍ KRÁL", VW / 2, 58, 16, sef.liska ? "#ffb088" : "#9dff9d", "center", 4);
    obd(VW / 2 - 120, 72, 240, 14, 5, "#222"); obd(VW / 2 - 120, 72, 240 * sef.zivoty / SEF_ZIVOTY, 14, 5, sef.liska ? "#f0641e" : "#00e000");
  }
  if (h.napis) bublina(h.napis.text, 104);
  if (h.zpravaCas > 0) text(h.zprava, VW / 2, VH - 32, 24, "#fff", "center", 6);
}
function bublina(s, y) {
  c.font = `900 20px ${PISMO}`;
  const radky = [""];
  for (const slovo of s.split(" ")) {
    const z = (radky[radky.length - 1] + " " + slovo).trim();
    if (c.measureText(z).width > 560) radky.push(slovo); else radky[radky.length - 1] = z;
  }
  const sir = Math.max(...radky.map(z => c.measureText(z).width)) + 44;
  obd(VW / 2 - sir / 2, y, sir, radky.length * 28 + 22, 12, "#fffbe9");
  radky.forEach((z, i) => text(z, VW / 2, y + 26 + i * 28, 20, "#2b1d14"));
}
let mistaMenu = []; // kam se dá v menu kliknout
function klavesa(x, y, k, popis, akce) {
  c.font = `900 17px ${PISMO}`;
  const w = Math.max(32, c.measureText(k).width + 20);
  obd(x, y - 16, w, 32, 7, "#fff"); text(k, x + w / 2, y + 1, 17, "#111"); text(popis, x + w + 10, y + 1, 18, "#fff", "left", 5);
  if (akce) mistaMenu.push({ x: x - 5, y: y - 20, w: w + 190, h: 40, k: akce });
}
function kresliMenu() {
  mistaMenu = [{ x: 500, y: 424, w: 380, h: 44, k: "ok" }, { x: 60, y: 100, w: 300, h: 370, k: "oblek" }]; // ťuknutí na robota ho převlékne
  pozadi(0, cas * 30);
  c.fillStyle = "#8a5a34"; c.fillRect(0, 470, VW, 70);
  c.fillStyle = "#5fb548"; c.fillRect(0, 470, VW, 16);
  c.fillStyle = OBRYS; c.fillRect(0, 468, VW, 3);
  kresliRobota(210, 470, 1, { hlava: true, m: 2.7, pest: cas % 3 });
  kresliKure(425, 470, -1, { m: 1.5 });
  text("ROBOKUŘE", 690, 80, 80, "#ffd42a", "center", 14);
  LEVELY.forEach((L, i) => { // čtyři levely v řadě
    const jde = i < odemceno, v = i === vybrany;
    const x = 690 + (i % 4 - 1.5) * 125, y = 130 + Math.floor(i / 4) * 60 - (v ? 2 : 0);
    obd(x - 58, y, 116, 52, 10, !jde ? "#7d8794" : v ? "#ff3b4e" : "#7f0000", v ? 5 : 3);
    if (jde) mistaMenu.push({ x: x - 58, y, w: 116, h: 52, k: "level" + (i + 1) });
    text(jde ? i + 1 : "?", x, y + 19, 23); text(jde ? L.nazev : "zamčeno", x, y + 40, 14);
  });
  klavesa(500, 280, "← →", "chůze"); klavesa(710, 280, "MEZERNÍK", "skok / let");
  klavesa(500, 320, "E", "vlézt / vylézt"); klavesa(710, 320, "F", "pěst robota");
  klavesa(500, 360, "R", "zpět k vlajce"); klavesa(710, 360, "M", ticho ? "zvuk: ne" : "zvuk: ano", "zvuk");
  klavesa(500, 400, dotyk ? "👕" : "O", (dotyk ? "ťukni: " : "") + "převléct robota (" + OBLEKY[oblek].nazev + " oblek)", "oblek");
  text(dotyk ? "Ťukni sem a hraj!" : "Zmáčkni ENTER a hraj!", 690, 444, 25, "#fff", "center", 6);
}
function kresliVyhru() {
  kresliHru();
  c.fillStyle = "#0008"; c.fillRect(0, 0, VW, VH);
  const posledniLevel = h.cislo + 1 >= LEVELY.length, x = VW / 2 - 34;
  obd(VW / 2 - 270, 110, 540, 320, 22, "#fffbe9", 5);
  text(posledniLevel ? "VYHRÁL JSI CELOU HRU!" : "LEVEL HOTOVÝ!", VW / 2, 158, posledniLevel ? 36 : 44, "#d45500");
  kresliRobota(VW / 2 - 160, 400, 1, { hlava: true, m: 1.4, krok: cas * 9 });
  zrnko(x + 14, 235, 2); text(`${h.zrni} z ${h.zrniCelkem}`, x + 48, 237, 30, "#2b1d14", "left");
  text(`Čas: ${Math.floor(h.konec / 60)}:${String(Math.floor(h.konec % 60)).padStart(2, "0")}`, x, 290, 26, "#2b1d14", "left");
  text((dotyk ? "Ťukni" : "ENTER") + (posledniLevel ? " = menu" : " = další level"), x, 350, 24, "#7f0000", "left");
}
function kresli() {
  document.getElementById("ovladace").classList.toggle("hraje", stav !== "menu");
  c.setTransform(mer, 0, 0, mer, 0, 0); c.lineJoin = "round"; c.lineCap = "round";
  if (stav === "menu") kresliMenu(); else if (stav === "vyhra") kresliVyhru(); else kresliHru();
}

// ===== HLAVNÍ SMYČKA =====
let posledni = 0, zbyva = 0;
function smycka(t) {
  zbyva += Math.min(0.1, Math.max(0, t - posledni) / 1000); posledni = t;
  while (zbyva >= 1 / 60) { krok(1 / 60); zbyva -= 1 / 60; }
  kresli(); requestAnimationFrame(smycka);
}
if (!window.ROBOKURE_TEST) obrazkyHotove.then(() => requestAnimationFrame(t => { posledni = t; smycka(t); }));
