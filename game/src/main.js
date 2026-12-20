// main.js — game loop, input (keyboard / mouse / touch), career save,
// screen flow, and the screenshot flights: ?shot=cover|storm|approach|
// hangar flies the real autopilot to a busy mid/late-game moment and
// holds that frame (real render, never a staged still).
import { AIRCRAFT, ISLANDS, REFITS } from './archipelago-data.js';
import { autopilotInput, createSortieState, stepFlight } from './flight-model.js';
import { drawWorld } from './render-world.js';
import { drawAircraft, drawHud } from './render-plane-hud.js';
import { drawBriefing, drawDebrief, drawHangar, drawTitle } from './hangar-screens.js';
import { EngineAudio } from './engine-audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const audio = new EngineAudio();

function loadCareer() {
  try {
    const raw = localStorage.getItem('thread-the-storm-career');
    if (raw) return { sortie: 0, score: 0, gates: 0, aircraft: 0, refits: [], ...JSON.parse(raw) };
  } catch { /* private mode: fly without a save */ }
  return { sortie: 0, score: 0, gates: 0, aircraft: 0, refits: [] };
}
let career = loadCareer();
function saveCareer() {
  try { localStorage.setItem('thread-the-storm-career', JSON.stringify(career)); } catch { /* ignore */ }
}

let screen = 'title'; // title | hangar | briefing | flying | debrief
let st = null;
let paused = false;
const keys = new Set();
let pointer = null;

function startSortie() {
  const idx = Math.min(35, career.sortie);
  if (career.aircraft >= AIRCRAFT.length || career.sortie < AIRCRAFT[career.aircraft].unlock) career.aircraft = 0;
  st = createSortieState(idx, career.aircraft, {
    careerScore: career.score,
    longTanks: career.refits.includes('tanks'),
  });
  if (career.refits.includes('flaps')) st.plane = { ...st.plane, stall: st.plane.stall - 2 };
  st.radio = 'Vesper is on the horizon and hungry. Gates push her back.';
  st.radioWho = 'Mara Voss'; st.radioT = 0;
  screen = 'flying'; paused = false;
}

function finishSortie() {
  if (st.phase === 'landed') {
    career.gates += st.gatesThreaded;
    career.score = st.score;
    career.sortie = Math.min(36, career.sortie + 1);
    // Auto-select the newest unlocked aircraft for the next leg.
    AIRCRAFT.forEach((p, i) => { if (career.sortie >= p.unlock) career.aircraft = i; });
    saveCareer();
  }
  screen = 'debrief';
}

function playerInput() {
  let bank = 0, pitch = 0, throttle = 0;
  if (keys.has('ArrowLeft') || keys.has('a')) bank -= 1;
  if (keys.has('ArrowRight') || keys.has('d')) bank += 1;
  if (keys.has('ArrowUp')) pitch += 1;
  if (keys.has('ArrowDown')) pitch -= 1;
  if (keys.has('w')) throttle += 1;
  if (keys.has('s')) throttle -= 1;
  if (keys.has(' ')) throttle = -3;
  if (pointer) {
    bank = Math.max(-1, Math.min(1, (pointer.x - 640) / 320));
    pitch = Math.max(-1, Math.min(1, (330 - pointer.y) / 220));
  }
  return { bank, pitch, throttle };
}

let lastEvent = '', lastPhase = '';
function frame(now) {
  requestAnimationFrame(frame);
  const t = now / 1000;
  const dt = Math.min(0.05, frame.last ? t - frame.last : 0.016);
  frame.last = t;
  if (screen === 'flying' && st && !paused) {
    stepFlight(st, playerInput(), dt);
    audio.update(st);
    if (st.event !== lastEvent) {
      lastEvent = st.event;
      if (st.event.includes('THREADED')) audio.gateChime(st.combo);
      if (st.event.includes('MISSED')) audio.missThud();
    }
    if ((st.phase === 'landed' || st.phase === 'crashed') && lastPhase !== st.phase) {
      audio.touchdown();
      setTimeout(finishSortie, 900);
    }
    lastPhase = st.phase;
  }
  render(t);
}

function render(t) {
  ctx.clearRect(0, 0, 1280, 480);
  if (screen === 'title') drawTitle(ctx, career, t);
  else if (screen === 'hangar') drawHangar(ctx, career, t);
  else if (screen === 'briefing') drawBriefing(ctx, career, t);
  else if (st) {
    drawWorld(ctx, st);
    drawAircraft(ctx, st, t);
    drawHud(ctx, st);
    if (paused) {
      ctx.fillStyle = 'rgba(6,24,38,0.55)'; ctx.fillRect(0, 0, 1280, 480);
      ctx.fillStyle = '#ffffff'; ctx.font = '800 34px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('PAUSED — P to resume', 640, 250);
    }
    if (screen === 'debrief') drawDebrief(ctx, st, career, t);
  }
}

addEventListener('keydown', (e) => {
  audio.ensure();
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  keys.add(k);
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(k)) e.preventDefault();
  if (k === 'm') audio.toggleMute();
  if (k === 'p' && screen === 'flying') paused = !paused;
  if (screen === 'title') {
    if (k === 'Enter') screen = 'briefing';
    if (k === 'h') screen = 'hangar';
  } else if (screen === 'hangar') {
    if (k === 'ArrowLeft') career.aircraft = Math.max(0, career.aircraft - 1);
    if (k === 'ArrowRight') career.aircraft = Math.min(AIRCRAFT.length - 1, career.aircraft + 1);
    if (career.sortie < AIRCRAFT[career.aircraft].unlock) career.aircraft = 0;
    const n = parseInt(k, 10);
    if (n >= 1 && n <= REFITS.length) {
      const refit = REFITS[n - 1];
      if (!career.refits.includes(refit.id) && career.score >= refit.cost) {
        career.score -= refit.cost; career.refits.push(refit.id); saveCareer();
      }
    }
    if (k === 'Enter') screen = 'briefing';
    if (k === 'Escape') screen = 'title';
  } else if (screen === 'briefing') {
    if (k === 'Enter') startSortie();
    if (k === 'Escape') screen = 'title';
  } else if (screen === 'debrief') {
    if (k === 'Enter') screen = career.sortie >= 36 ? 'title' : 'briefing';
    if (k === 'h') screen = 'hangar';
  } else if (screen === 'flying' && k === 'Escape') {
    screen = 'title';
  }
});
addEventListener('keyup', (e) => keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key));
canvas.addEventListener('pointermove', (e) => {
  const r = canvas.getBoundingClientRect();
  pointer = { x: (e.clientX - r.left) * 1280 / r.width, y: (e.clientY - r.top) * 480 / r.height };
});
canvas.addEventListener('pointerdown', () => audio.ensure());
canvas.addEventListener('pointerleave', () => { pointer = null; });

// ---- Screenshot flights: autopilot to a real, busy moment. ----
function flyToMoment(sortieIndex, aircraftIndex, score, pick) {
  const sim = createSortieState(sortieIndex, aircraftIndex, { careerScore: score });
  let best = null, bestScore = -1e9;
  while (sim.time < 300 && sim.phase !== 'landed' && sim.phase !== 'crashed') {
    stepFlight(sim, autopilotInput(sim), 1 / 30);
    const s = pick(sim);
    if (s !== null && s > bestScore) { bestScore = s; best = { ...sim }; }
    if (best && sim.gateIndex > (best.gateIndex ?? 0) + 2 && sim.phase !== 'gates') break;
  }
  return best || sim;
}
function nearestIslandDist(sim) {
  return Math.min(...ISLANDS.map(i => Math.hypot(i.x - sim.x, i.y - sim.y) - i.r));
}
function setupShot(name) {
  if (name === 'hangar') {
    career = { sortie: 24, score: 18400, gates: 171, aircraft: 3, refits: ['tanks', 'radio', 'lamp'] };
    screen = 'hangar';
    render(4.2);
    return;
  }
  if (name === 'cover') {
    // Sortie 24/36, Sable-7: just threaded gate 5, next gate ahead,
    // island terrain under the nose, Vesper on the left shoulder.
    st = flyToMoment(23, 3, 12400, (sim) => {
      if (sim.phase !== 'gates' || sim.gatesThreaded < 4 || sim.gatesThreaded > 5) return null;
      const g = sim.route.gates[sim.gateIndex];
      if (!g) return null;
      const dGate = Math.hypot(g.x - sim.x, g.y - sim.y);
      if (dGate < 560 || dGate > 920) return null;
      const bear = Math.atan2(g.y - sim.y, g.x - sim.x);
      let rel = bear - sim.heading;
      while (rel > Math.PI) rel -= 2 * Math.PI;
      while (rel < -Math.PI) rel += 2 * Math.PI;
      if (Math.abs(rel) > 0.22) return null;
      let relStorm = sim.route.stripHeading + 0.52 - sim.heading;
      while (relStorm > Math.PI) relStorm -= 2 * Math.PI;
      while (relStorm < -Math.PI) relStorm += 2 * Math.PI;
      const stormBonus = (Math.abs(relStorm) > 0.2 && Math.abs(relStorm) < 0.85) ? 600 : 0;
      const islDist = nearestIslandDist(sim);
      const islBonus = islDist < 0 ? Math.min(700, -islDist * 0.6) : -islDist * 0.8;
      return 2000 + stormBonus + islBonus - Math.abs(dGate - 760) - Math.max(0, Math.abs(sim.bank) - 0.4) * 900
        - Math.abs(sim.altFt - g.altFt) * 0.4;
    });
  } else if (name === 'storm') {
    // Sortie 35/36: Vesper close, rain shaft in frame, deadline healthy.
    st = flyToMoment(34, 4, 26100, (sim) => {
      if (sim.phase !== 'gates' || sim.gatesThreaded < 1 || sim.gatesThreaded > 5) return null;
      const g = sim.route.gates[sim.gateIndex];
      if (!g) return null;
      const dGate = Math.hypot(g.x - sim.x, g.y - sim.y);
      if (dGate < 520 || dGate > 1200) return null;
      let rel = Math.atan2(g.y - sim.y, g.x - sim.x) - sim.heading;
      while (rel > Math.PI) rel -= 2 * Math.PI;
      while (rel < -Math.PI) rel += 2 * Math.PI;
      if (Math.abs(rel) > 0.20) return null;
      let relStorm = sim.route.stripHeading + 0.52 - sim.heading;
      while (relStorm > Math.PI) relStorm -= 2 * Math.PI;
      while (relStorm < -Math.PI) relStorm += 2 * Math.PI;
      if (Math.abs(relStorm) < 0.10 || Math.abs(relStorm) > 0.85) return null;
      const islDist = nearestIslandDist(sim);
      const islBonus = islDist < 0 ? Math.min(700, -islDist * 0.6) : -islDist * 0.8;
      return 1600 + islBonus - Math.abs(dGate - 760)
        - Math.max(0, Math.abs(sim.bank) - 0.4) * 900;
    });
  } else if (name === 'approach') {
    st = flyToMoment(17, 2, 9800, (sim) => {
      if (sim.phase !== 'final') return null;
      const t = sim.route.touchdown;
      const d = Math.hypot(t.x - sim.x, t.y - sim.y);
      if (d < 950 || d > 1900) return null;
      return 1800 - Math.abs(d - 1350) - Math.abs(sim.altFt - 380) * 0.5;
    });
    st.event = 'FINAL — GRASS STRIP AHEAD, UNDER 96 KT';
    st.eventT = st.time;
    st.radio = 'Strip in sight. Grass is wet, speed is life — under 96.';
    st.radioWho = 'Mara Voss'; st.radioT = st.time;
  }
  if (st) {
    // Hold the event/radio banners fresh for the frame.
    if (name !== 'approach') { st.eventT = st.time; st.radioT = st.time; }
    screen = 'flying';
    render(7.7);
  }
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot) setupShot(shot);
else requestAnimationFrame(frame);
window.__threadTheStorm = { get state() { return st; }, get screen() { return screen; }, career: () => career };
