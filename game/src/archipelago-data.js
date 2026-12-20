// archipelago-data.js — the Sable Reach: 8 named islands, 36 sorties
// (12 named chapters x 3 legs), 5 aircraft, 6 refits, tower regulars.
// Pure data + deterministic route building; no DOM, so Node tests import it.

export const ISLANDS = [
  { id:'port-sable', name:'Port Sable', x:0, y:0, r:1750, hue:96, town:'Sable Town', strip:'Sable Grass', heading:0.4 },
  { id:'gannet', name:'Gannet Rock', x:5200, y:2600, r:1450, hue:82, town:'Gannet Village', strip:'Gannet Strip', heading:-0.3 },
  { id:'lastlight', name:'Lastlight Isle', x:9800, y:900, r:1600, hue:70, town:'Lastlight', strip:'Lighthouse Field', heading:0.9 },
  { id:'vesper-cay', name:'Vesper Cay', x:12400, y:5200, r:1350, hue:110, town:'Cay Settlement', strip:'Cay Pan', heading:0.1 },
  { id:'marigold', name:'Marigold Atoll', x:7600, y:7600, r:1850, hue:58, town:'Marigold Town', strip:'Marigold Meadows', heading:-0.7 },
  { id:'tidewater', name:'Tidewater', x:2600, y:8200, r:1550, hue:100, town:'Tidewater Port', strip:'Tidewater Grass', heading:0.6 },
  { id:'hollow', name:'Hollow Island', x:-1800, y:5200, r:1500, hue:88, town:'Hollow Hamlet', strip:'Crater Strip', heading:-0.2 },
  { id:'farshore', name:'Farshore', x:14200, y:10200, r:1950, hue:64, town:'Farshore City', strip:'Farshore Field', heading:0.3 },
];

// Deterministic decorative islets / reefs so the sea is never empty.
export const ISLETS = [];
{
  let s = 1234567;
  const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let i = 0; i < 90; i++) {
    ISLETS.push({ x: -3500 + rnd() * 20000, y: -3500 + rnd() * 16000, r: 180 + rnd() * 620, hue: 70 + rnd() * 45, seed: Math.floor(rnd() * 1e6) });
  }
}

export const AIRCRAFT = [
  { id:'wren', name:'Wren-2 "Postcard"', unlock:0, cruise:52, stall:24, climb:7, fuel:140, cargo:220, color:'#e86a3a', desc:'Honest trainer. Forgiving stall, small tank.' },
  { id:'kestrel', name:'Kestrel "Needle"', unlock:6, cruise:62, stall:29, climb:9, fuel:170, cargo:300, color:'#2e8f86', desc:'Slick and quick. Crosswinds notice you.' },
  { id:'heron', name:'Heron "Milk Run"', unlock:14, cruise:58, stall:26, climb:8, fuel:230, cargo:520, color:'#3a6fd8', desc:'Big belly for crates, calm in gusts.' },
  { id:'sable7', name:'Sable-7 "Storm Threader"', unlock:22, cruise:68, stall:31, climb:11, fuel:260, cargo:460, color:'#d84a6a', desc:'Built to thread gates ahead of Vesper.' },
  { id:'albatross', name:'Albatross "Long Prayer"', unlock:30, cruise:74, stall:34, climb:12, fuel:340, cargo:700, color:'#7a4fd0', desc:'Farshore range. Lands fast, prays long.' },
];

export const REFITS = [
  { id:'tanks', name:'Long-range tanks', cost:900, desc:'+30% fuel on every sortie.' },
  { id:'flaps', name:'Bush flaps', cost:1100, desc:'Stall 4 kt slower, shorter landings.' },
  { id:'radio', name:'Tower relay radio', cost:700, desc:'Mara calls gates earlier; +10% score.' },
  { id:'straps', name:'Cargo straps', cost:600, desc:'Heavy cargo stops shifting in turns.' },
  { id:'skis', name:'Wet-grass skis', cost:1000, desc:'Grass strips stay usable in rain.' },
  { id:'lamp', name:'Gate lamp kit', cost:800, desc:'Next gate glows through cloud.' },
];

export const REGULARS = [
  { name:'Mara Voss', role:'Sable tower', color:'#ffd166' },
  { name:'Old Benn', role:'Gannet mechanic', color:'#9be7c4' },
  { name:'Priya Nair', role:'Farshore dispatcher', color:'#f4a7c3' },
];

const CHAPTERS = [
  ['First Light Post', 0, 1, 'insulin in a cold box'],
  ['Wedding Cake Run', 1, 2, 'a three-tier wedding cake'],
  ['Radio Valves', 2, 3, 'evacuation radio valves'],
  ['Marigold Medicine', 3, 4, 'fever medicine crates'],
  ['Tidewater Letters', 4, 5, 'a sack of tidewater letters'],
  ['Hollow Island Seeds', 5, 6, 'seed tins for Hollow farms'],
  ['The Long Thread', 6, 0, 'lighthouse lamp oil'],
  ['Gannet Evacuation', 0, 2, 'evacuation radios'],
  ['Cay Water Filters', 2, 4, 'water filter drums'],
  ['Farshore Serum', 4, 7, 'serum for Farshore clinic'],
  ['Vesper Rising', 7, 3, 'storm shutters and rope'],
  ['Eat the Runway', 3, 7, 'the last mail out of the Reach'],
];
const LEG_NAMES = ['outbound leg', 'crosswind leg', 'storm leg'];

export const SORTIES = [];
CHAPTERS.forEach(([title, from, to, cargo], ci) => {
  for (let leg = 0; leg < 3; leg++) {
    const n = ci * 3 + leg;
    // Legs alternate direction so the campaign tours the whole Reach.
    const a = leg === 1 ? to : from, b = leg === 1 ? from : to;
    SORTIES.push({
      index: n, chapter: title, leg: LEG_NAMES[leg],
      title: `${title} — ${LEG_NAMES[leg]}`,
      from: a, to: b, cargo,
      cargoKg: 90 + ((n * 37) % 320),
      gates: 7 + (n % 4),                       // 7..10 gates
      windKt: 4 + Math.floor(n * 0.55),         // rising crosswind
      gustKt: 2 + Math.floor(n * 0.35),
      stormNm: Math.max(4.2, 13 - n * 0.24),    // Vesper closes in
      deadlineSec: 330 - n * 2,       // generous, always > 0 in shots
      seed: 9000 + n * 131,
    });
  }
});

// Build the gate string for a sortie: a gentle S-curve from origin strip
// to destination strip, gates at descending altitude, then final approach.
export function buildRoute(sortie) {
  const A = ISLANDS[sortie.from], B = ISLANDS[sortie.to];
  let s = sortie.seed;
  const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const dx = B.x - A.x, dy = B.y - A.y;
  const dist = Math.hypot(dx, dy);
  const px = -dy / dist, py = dx / dist; // perpendicular
  const gates = [];
  for (let i = 0; i < sortie.gates; i++) {
    const t = 0.14 + 0.68 * (i / Math.max(1, sortie.gates - 1));
    const sway = Math.sin(t * Math.PI * 2 + sortie.seed % 7) * 650 + (rnd() - 0.5) * 300;
    gates.push({
      x: A.x + dx * t + px * sway,
      y: A.y + dy * t + py * sway,
      altFt: 1500 - t * 800 + (rnd() - 0.5) * 160,
      r: 135,
    });
  }
  const stripHeading = Math.atan2(dy, dx);
  const touchdown = { x: B.x, y: B.y };
  const approach = {
    x: B.x - Math.cos(stripHeading) * 2600,
    y: B.y - Math.sin(stripHeading) * 2600,
    altFt: 900,
  };
  return { gates, approach, touchdown, stripHeading, distance: dist };
}

export const RADIO_LINES = {
  gate: [
    'Clean through. The wall flinched — I saw it from the tower.',
    'Threaded. Vesper just lost ground, keep her coming.',
    'That gate bought the Reach another breath.',
  ],
  miss: [
    'Missed. Vesper keeps that ground. Next gate, pilot.',
    'Wide. The wall is smiling. Thread the next one.',
  ],
  approach: 'Strip in sight. Grass is wet, speed is life — under 96.',
  storm: 'Vesper is on the horizon and hungry. Gates push her back.',
  landed: 'Down and rolling. The runway survives another hour.',
};
