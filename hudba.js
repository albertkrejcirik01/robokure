"use strict";
// PÍSNIČKY – můžeš je upravovat! Každá nota je jedno slovo, čárka | jen odděluje takty.
//   C D E F G A H = noty (B = snížené H, # = křížek),  číslo = výška (5 je výš než 4)
//   -  = ticho      .  = předchozí nota ještě zní
// V melodii a v basu je 8 not v jednom taktu. Bas a melodie mají mít stejně taktů.
const HLASITOST_HUDBY = 0.035;
const PISNICKY = {
  vesela: { tempo: 150, zvuk: "square",
    melodie: `E5 . G5 E5 C5 . D5 E5 | D5 . H4 D5 G4 . - - | C5 . E5 C5 A4 . H4 C5 | A4 . C5 A4 F4 . - - |
              E5 . G5 E5 C5 . D5 E5 | G5 . A5 G5 D5 . - - | F5 E5 D5 C5 H4 . D5 . | C5 . G4 . C5 . - - |
              A5 . G5 F5 A5 . F5 . | G5 . E5 C5 G5 . - - | F5 . E5 D5 F5 . D5 . | E5 . D5 C5 E5 . - - |
              A4 C5 F5 . A4 C5 F5 . | G4 C5 E5 . G4 C5 E5 . | D5 E5 F5 D5 G5 . H4 . | C5 . E5 . C5 . - -`,
    bas: `C3 - G3 - C3 - G3 - | G2 - D3 - G2 - D3 - | A2 - E3 - A2 - E3 - | F2 - C3 - F2 - C3 - |
          C3 - G3 - C3 - G3 - | G2 - D3 - G2 - D3 - | F2 - C3 - G2 - D3 - | C3 - G3 - C3 - - - |
          F2 - C3 - F2 - C3 - | C3 - G3 - C3 - G3 - | D3 - A3 - D3 - A3 - | C3 - G3 - C3 - G3 - |
          F2 - C3 - F2 - C3 - | C3 - G3 - C3 - G3 - | D3 - A3 - G2 - D3 - | C3 - G3 - C3 - - -` },
  tajemna: { tempo: 112, zvuk: "triangle",
    melodie: `A4 . C5 . E5 . . . | D5 . C5 . H4 . . . | C5 . E5 . A5 . . . | G#5 . E5 . H4 . . . |
              F5 . E5 . D5 . . . | E5 . D5 . C5 . . . | H4 C5 D5 . H4 . G#4 . | A4 . . . - - - -`,
    bas: `A2 - - E3 A2 - E3 - | G2 - - D3 G2 - D3 - | A2 - - E3 A2 - E3 - | E2 - - H2 E2 - H2 - |
          D3 - - A3 D3 - A3 - | A2 - - E3 A2 - E3 - | E2 - - H2 E2 - H2 - | A2 - - E3 A2 - - -` },
  kral: { tempo: 184, zvuk: "sawtooth",
    melodie: `E4 E4 G4 E4 A4 . G4 E4 | E4 E4 G4 E4 B4 A4 G4 . | E4 E4 G4 E4 A4 . H4 C5 | H4 . G4 . F#4 . D#4 . |
              C5 . H4 A4 C5 . A4 . | D5 . C5 H4 D5 . H4 . | E5 D5 C5 H4 C5 H4 A4 G4 | F#4 . H4 . D#4 . - -`,
    bas: `E2 E2 - E2 E2 - E2 - | E2 E2 - E2 E2 - E2 - | E2 E2 - E2 E2 - E2 - | H2 H2 - H2 H2 - H2 - |
          A2 A2 - A2 A2 - A2 - | G2 G2 - G2 G2 - G2 - | C3 C3 - C3 A2 - A2 - | H2 H2 - H2 H2 - H2 -` },
};

const PULTONY = { C: 0, "C#": 1, D: 2, "D#": 3, E: 4, F: 5, "F#": 6, G: 7, "G#": 8, A: 9, "A#": 10, B: 10, H: 11 };
function nactiNoty(s) { // text -> seznam { f: výška v Hz, delka: kolik dílků zní }
  const noty = [];
  let posledniNota = null;
  for (const z of s.replace(/\|/g, " ").trim().split(/\s+/)) {
    const m = /^([A-H]#?)(\d)$/.exec(z);
    if (z === "." && posledniNota) posledniNota.delka++;
    posledniNota = z === "." ? posledniNota : m && m[1] in PULTONY ? { f: 440 * 2 ** ((PULTONY[m[1]] - 9) / 12 + +m[2] - 4), delka: 1 } : null;
    noty.push(z === "." ? null : posledniNota);
  }
  return noty;
}
for (const p of Object.values(PISNICKY)) { p.noty = nactiNoty(p.melodie); p.basy = nactiNoty(p.bas); }

function kteraPisnicka() {
  if (stav === "vyhra") return null; // tam hraje vítězná znělka
  if (stav === "menu") return "vesela";
  if (h.slizaci.some(l => l.sef && l.zivoty > 0 && l.faze !== "klid")) return "kral";
  return TEMA[h.cislo % TEMA.length].typ === "noc" ? "tajemna" : "vesela";
}
let hraje = null, dilek = 0, pristi = 0;
function hudba() { // plánuje noty kousek dopředu, aby se hudba nezadrhávala
  if (!ac || ac.state !== "running") return;
  const chci = ticho || document.hidden ? null : kteraPisnicka();
  if (chci !== hraje) { hraje = chci; dilek = 0; pristi = ac.currentTime + 0.1; }
  if (!hraje) return;
  const p = PISNICKY[hraje], d = 30 / p.tempo, v = HLASITOST_HUDBY;
  if (pristi < ac.currentTime) pristi = ac.currentTime + 0.02;
  while (pristi < ac.currentTime + 0.15) {
    const za = pristi - ac.currentTime, m = p.noty[dilek % p.noty.length], b = p.basy[dilek % p.basy.length];
    if (m) ton(m.f, m.f, d * m.delka * 0.95, p.zvuk, p.zvuk === "triangle" ? v * 2 : v, za);
    if (b) ton(b.f, b.f, d * b.delka * 1.2, "triangle", v * 2.2, za);
    if (dilek % 4 === 0) ton(140, 45, 0.1, "sine", v * 2.5, za); // buben
    dilek++; pristi += d;
  }
}
setInterval(hudba, 40);
