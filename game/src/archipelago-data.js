// Thread the Storm — the Sable Reach archipelago: islands, aircraft,
// sorties, refits and Mara Voss on the tower radio. Pure data, no logic
// beyond deterministic course building from a seed.

export const ISLANDS = [
  { name: 'Kestrel Cay', x: -1400, y: -900, r: 1500, hue: 96, palms: 26, huts: 5 },
  { name: 'Marrow Shoal', x: 2600, y: 1500, r: 1200, hue: 110, palms: 18, huts: 3 },
  { name: 'Port Sable', x: 5200, y: -1600, r: 1900, hue: 88, palms: 34, huts: 12 },
  { name: 'Vesper Watch', x: 8200, y: 1100, r: 1400, hue: 122, palms: 20, huts: 4 },
  { name: 'Gannet Rock', x: 11200, y: -1300, r: 1100, hue: 102, palms: 12, huts: 2 },
  { name: 'Lastlight Isle', x: 14200, y: 600, r: 2100, hue: 92, palms: 40, huts: 9 },
];

export const AIRCRAFT = [
  { id: 'wren', name: 'Wren-2 “Postcard”', unlock: 0, cruise: 64, stall: 24, climb: 7.5,
    turn: 1.0, fuel: 100, cargo: 180, color: '#e8b13c', trim: '#274b63',
    blurb: 'The mail plane that taught the Reach to fly. Forgiving, slow, beloved.' },
  { id: 'heron', name: 'Heron STOL “Mudskipper”', unlock: 3, cruise: 70, stall: 21, climb: 9.5,
    turn: 1.15, fuel: 115, cargo: 320, color: '#3fa7a0', trim: '#173f3d',
    blurb: 'Big wing, bigger flaps. Lands on a beach towel, hauls clinic crates.' },
  { id: 'falcon', name: 'Falcon-9 “Needle”', unlock: 6, cruise: 84, stall: 30, climb: 12,
    turn: 1.3, fuel: 130, cargo: 240, color: '#d95f43', trim: '#40222a',
    blurb: 'A racer with a cargo pod. Fast gates, nervous stall, glorious noise.' },
  { id: 'albatross', name: 'Albatross “Long Prayer”', unlock: 9, cruise: 78, stall: 23, climb: 10.5,
    turn: 1.05, fuel: 190, cargo: 620, color: '#e6e2d4', trim: '#7a2e35',
    blurb: 'Twin-engine storm runner. The only hull Vesper respects.' },
];

export const REFITS = [
  { id: 'tanks', name: 'Long-range tanks', cost: 900, desc: '+35% fuel on every sortie' },
  { id: 'flaps', name: 'Barn-door flaps', cost: 1100, desc: 'Stall 4 kt slower, land shorter' },
  { id: 'turbo', name: 'Turbo-normaliser', cost: 1500, desc: '+18% climb and cruise power' },
  { id: 'radar', name: 'Vesper radar scope', cost: 700, desc: 'Storm wall marked on the heading ribbon' },
];

// 12 named sorties. gates = rings to thread, wind in knots across the
// course, deadline seconds, cargo kg, vesper = storm distance at start (NM).
export const SORTIES = [
  { name: 'First Post', from: 'Kestrel Cay', to: 'Marrow Shoal', gates: 6, wind: 4, deadline: 112, cargo: 60, vesper: 11, cargoName: 'birthday mail' },
  { name: 'Clinic Run', from: 'Marrow Shoal', to: 'Port Sable', gates: 7, wind: 7, deadline: 122, cargo: 140, vesper: 10.5, cargoName: 'insulin + bandages' },
  { name: 'Low Water Letters', from: 'Port Sable', to: 'Vesper Watch', gates: 7, wind: 9, deadline: 122, cargo: 90, vesper: 10, cargoName: 'tide-table letters' },
  { name: 'Generator Heart', from: 'Vesper Watch', to: 'Gannet Rock', gates: 8, wind: 11, deadline: 134, cargo: 260, vesper: 9.5, cargoName: 'generator crankshaft' },
  { name: 'Wedding Cake, Careful', from: 'Gannet Rock', to: 'Lastlight Isle', gates: 8, wind: 8, deadline: 126, cargo: 45, vesper: 9.5, cargoName: 'a three-tier cake' },
  { name: 'Night Ferry Manifest', from: 'Lastlight Isle', to: 'Port Sable', gates: 8, wind: 13, deadline: 132, cargo: 180, vesper: 9, cargoName: 'ferry manifests' },
  { name: 'The Long Thread', from: 'Port Sable', to: 'Lastlight Isle', gates: 9, wind: 12, deadline: 140, cargo: 200, vesper: 8.6, cargoName: 'radio valves' },
  { name: 'Squall Line Post', from: 'Kestrel Cay', to: 'Vesper Watch', gates: 9, wind: 16, deadline: 140, cargo: 150, vesper: 8.2, cargoName: 'storm shutters' },
  { name: 'Blood & Batteries', from: 'Vesper Watch', to: 'Port Sable', gates: 10, wind: 15, deadline: 150, cargo: 230, vesper: 7.8, cargoName: 'blood packs, batteries' },
  { name: 'Harbourmaster’s Errand', from: 'Port Sable', to: 'Gannet Rock', gates: 10, wind: 18, deadline: 150, cargo: 170, vesper: 7.4, cargoName: 'sealed harbour orders' },
  { name: 'Vesper at the Door', from: 'Gannet Rock', to: 'Lastlight Isle', gates: 11, wind: 21, deadline: 156, cargo: 280, vesper: 6.4, cargoName: 'evacuation radios' },
  { name: 'Thread the Storm', from: 'Lastlight Isle', to: 'Kestrel Cay', gates: 11, wind: 24, deadline: 156, cargo: 120, vesper: 5.8, cargoName: 'the last mail of the season' },
];

export const RADIO = {
  start: [
    'MARA (tower): Wind is honest, sky is not. Thread every gate — each one shoves Vesper back.',
    'MARA (tower): Cargo is strapped, kettle is on. Bring her home under ninety-six knots.',
  ],
  gate: [
    'MARA: Gate threaded! Vesper just lost ground. Keep sewing, pilot.',
    'MARA: Clean through. The wall flinched — I saw it from the tower.',
    'MARA: That is the thread pulled tight. Next gate, same courage.',
  ],
  miss: [
    'MARA: You slipped past that gate. Vesper keeps that ground now.',
    'MARA: Missed it. The wall noticed. Do not feed it another.',
  ],
  stall: ['MARA: Nose down, power in — she is mushing. Fly the wing, not the hope.'],
  final: ['MARA: Grass strip ahead, windsock lying flat. Slow her below ninety-six and grease it.'],
  lowFuel: ['MARA: Fuel gauge is telling stories I do not like. Shorten the route.'],
  stormNear: ['MARA: Vesper is close enough to read its mind. Thread, thread, thread.'],
  landed: ['MARA: Wheels on grass, cargo intact. The Reach eats another day. Well flown.'],
};

export function mulberry(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Build a sortie course: a chain of gates weaving east across the Reach,
// then a long final leg to a grass strip. Deterministic per (sortie, seed).
export function buildCourse(sortieIndex, seed) {
  const s = SORTIES[sortieIndex];
  const rnd = mulberry(seed * 7919 + sortieIndex * 104729 + 13);
  const gates = [];
  let x = 350, y = 0, heading = 0;
  for (let i = 0; i < s.gates; i++) {
    const leg = 470 + rnd() * 110;
    heading += (rnd() - 0.5) * 0.44;
    heading = Math.max(-0.42, Math.min(0.42, heading));
    x += Math.cos(heading) * leg;
    y += Math.sin(heading) * leg;
    gates.push({
      x, y,
      alt: 180 + rnd() * 170 + Math.sin(i * 1.3) * 40,
      r: 118,
      index: i,
    });
  }
  // Long final leg to the strip, aligned with the last heading.
  const finalLeg = 1950;
  const rx = x + Math.cos(heading) * finalLeg;
  const ry = y + Math.sin(heading) * finalLeg;
  const runway = { x: rx, y: ry, heading, length: 840, width: 62 };
  const islands = ISLANDS.map((isle, i) => ({
    ...isle,
    x: (i / (ISLANDS.length - 1)) * (rx + 800) - 600 + (rnd() - 0.5) * 900,
    y: (i % 2 === 0 ? -1 : 1) * (1500 + rnd() * 1100) + y * 0.25,
  }));
  // Destination island sits under the strip.
  islands[islands.length - 1] = { ...islands[islands.length - 1], x: rx + 420, y: ry, r: 980, name: s.to };
  islands[0] = { ...islands[0], x: -900, y: -900, r: 1050, name: s.from };
  return { gates, runway, islands, start: { x: -350, y: 0, alt: 240, heading: 0 } };
}
