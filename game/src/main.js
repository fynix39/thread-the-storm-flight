// Thread the Storm — main loop, input (keyboard + mouse), screen flow,
// and the screenshot rig: ?shot=cover|storm|landing|hangar flies the real
// autopilot through a real sortie and freezes on the moment.
import { newFlight, stepFlight, autopilotInput, angleWrap } from './flight-model.js';
import { drawWorld, W, H } from './render-world.js';
import { drawPlane, drawHUD } from './render-plane-hud.js';
import { drawTitle, drawHangar, drawBriefing, drawDebrief, buttons, loadCareer, saveCareer }
  from './hangar-screens.js';
import { StormAudio } from './engine-audio.js';

const canvas = document.getElementById('game');
canvas.width = W; canvas.height = H;
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const audio = new StormAudio();

let career = loadCareer();
let screen = 'title'; // title | hangar | briefing | fly | debrief
let sortieIndex = Math.min(career.unlockedSortie, 11);
let flight = null;
let paused = false;
let lastRadioKey = '';
let stallBeepAt = 0;

const keys = new Set();
let mouse = { x: W / 2, y: H / 2, activeUntil: 0 };
addEventListener('keydown', (e) => {
  keys.add(e.code);
  audio.start();
  if (e.code === 'KeyM') audio.muted = !audio.muted;
  if (e.code === 'KeyP' && screen === 'fly') paused = !paused;
  if (e.code === 'Escape') screen = 'title';
  if (e.code === 'Enter' && screen === 'title') screen = 'briefing';
  if (e.code === 'Enter' && screen === 'briefing') startFlight();
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
});
addEventListener('keyup', (e) => keys.delete(e.code));
canvas.addEventListener('pointermove', (e) => {
  const r = canvas.getBoundingClientRect();
  mouse = { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height),
    activeUntil: performance.now() + 2600 };
});
canvas.addEventListener('pointerdown', (e) => {
  audio.start();
  const r = canvas.getBoundingClientRect();
  const x = (e.clientX - r.left) * (W / r.width);
  const y = (e.clientY - r.top) * (H / r.height);
  for (const b of buttons) {
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) { audio.click(); b.action(); return; }
  }
});

function go(next) {
  if (next === 'fly') { startFlight(); return; }
  if (next === 'briefing' && flight && flight.state === 'landed' && flight.sortieIndex < 11) {
    sortieIndex = flight.sortieIndex + 1;
  }
  screen = next;
}

function startFlight() {
  flight = newFlight(sortieIndex, (Date.now() % 90000) + 7, career.aircraft, career.refits);
  screen = 'fly';
  paused = false;
  lastRadioKey = 'start';
  audio.start(); audio.radio();
}

function playerInput() {
  let bankTarget = 0, pitchTarget = 0, throttleDelta = 0;
  if (keys.has('ArrowLeft') || keys.has('KeyA')) bankTarget -= 1;
  if (keys.has('ArrowRight') || keys.has('KeyD')) bankTarget += 1;
  if (keys.has('ArrowUp')) pitchTarget += 0.85;
  if (keys.has('ArrowDown')) pitchTarget -= 0.85;
  if (keys.has('KeyW')) throttleDelta += 0.9;
  if (keys.has('KeyS')) throttleDelta -= 0.9;
  if (keys.has('Space')) throttleDelta -= 1.6; // airbrake-ish throttle chop
  if (performance.now() < mouse.activeUntil && bankTarget === 0 && pitchTarget === 0) {
    bankTarget = Math.max(-1, Math.min(1, (mouse.x - W / 2) / 330));
    pitchTarget = Math.max(-1, Math.min(1, (H / 2 - mouse.y) / 190));
  }
  return { bankTarget, pitchTarget, throttleDelta };
}

function settleFlight() {
  career.totalScore += flight.score;
  career.bestCombo = Math.max(career.bestCombo, flight.bestCombo);
  if (flight.state === 'landed') {
    career.landings++;
    career.unlockedSortie = Math.max(career.unlockedSortie, Math.min(11, flight.sortieIndex + 1));
    audio.touchdown();
  } else audio.crash();
  saveCareer(career);
  screen = 'debrief';
}

let lastTs = performance.now();
function frame(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;
  if (screen === 'title') drawTitle(ctx, career, go);
  else if (screen === 'hangar') drawHangar(ctx, career, go, () => saveCareer(career));
  else if (screen === 'briefing') drawBriefing(ctx, career, sortieIndex, go);
  else if (screen === 'debrief' && flight) {
    drawWorld(ctx, flight); drawPlane(ctx, flight); drawDebrief(ctx, flight, career, go);
  } else if (screen === 'fly' && flight) {
    if (!paused) {
      const before = flight.gateIndex;
      stepFlight(flight, playerInput(), dt);
      if (flight.gateIndex > before) {
        if (flight.radioKey === 'gate') audio.gate(flight.combo); else audio.miss();
        audio.radio();
      }
      if (flight.speed < flight.stallSpeed && ts - stallBeepAt > 900) {
        audio.stall(); stallBeepAt = ts;
      }
      audio.update(flight);
      if (flight.state !== 'flying') settleFlight();
    }
    drawWorld(ctx, flight);
    drawPlane(ctx, flight);
    drawHUD(ctx, flight, career);
    if (paused) {
      ctx.font = '900 34px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff'; ctx.fillText('PAUSED — P TO RESUME', W / 2, 210);
    }
  }
  requestAnimationFrame(frame);
}

// --- Screenshot rig -----------------------------------------------------
// Flies the genuine autopilot (the same stepFlight the player uses) until
// the requested moment, then renders exactly one frame of the real game.
function shotFlight(sortie, seed, aircraft, missGates, stopWhen) {
  const f = newFlight(sortie, seed, aircraft, ['tanks', 'radar']);
  const dt = 1 / 30;
  let guard = 0;
  const missTargets = new Map();
  while (f.state === 'flying' && guard++ < 30 * 300) {
    let input = autopilotInput(f);
    const gate = f.course.gates[f.gateIndex];
    if (gate && missGates.includes(f.gateIndex)) {
      // Deliberately thread wide of this gate: Vesper keeps the ground.
      // The offset point is fixed when first seen, so the plane flies a
      // clean wide line instead of chasing a rotating target.
      if (!missTargets.has(f.gateIndex)) {
        missTargets.set(f.gateIndex, {
          x: gate.x - Math.sin(f.heading) * 320,
          y: gate.y + Math.cos(f.heading) * 320,
        });
      }
      const t = missTargets.get(f.gateIndex);
      const err = angleWrap(Math.atan2(t.y - f.y, t.x - f.x) - f.heading);
      input = { ...input, bankTarget: Math.max(-1, Math.min(1, err * 1.9)) };
    }
    const before = f.gateIndex;
    stepFlight(f, input, dt);
    if (stopWhen(f, before)) break;
  }
  return f;
}

function nextGateDist(f) {
  const g = f.course.gates[f.gateIndex];
  return g ? Math.hypot(g.x - f.x, g.y - f.y) : Infinity;
}

const shot = params.get('shot');
if (shot) {
  const seed = Number(params.get('seed') || 7);
  career = { totalScore: 18450, unlockedSortie: 11, aircraft: 2, refits: ['tanks', 'radar'],
    landings: 9, bestCombo: 8 };
  if (shot === 'hangar') {
    drawHangar(ctx, career, () => {}, () => {});
  } else if (shot === 'cover') {
    // Sortie 7, mid-course: freeze just after a threading, next gate ahead.
    flight = shotFlight(6, seed, 2, [], (f, before) =>
      f.gateIndex > before && f.gatesThreaded >= 5 && nextGateDist(f) < 980);
    drawWorld(ctx, flight); drawPlane(ctx, flight); drawHUD(ctx, flight, career);
  } else if (shot === 'storm') {
    // Sortie 11 with three deliberate misses: Vesper is at the door.
    flight = shotFlight(10, seed, 3, [1], (f, before) =>
      f.gateIndex > before && f.gateIndex >= 5 && f.gatesThreaded >= 4 && nextGateDist(f) < 980);
    drawWorld(ctx, flight); drawPlane(ctx, flight); drawHUD(ctx, flight, career);
  } else if (shot === 'landing') {
    flight = shotFlight(3, seed, 1, [], (f) =>
      f.onFinal && f.distToStrip < 780 && f.distToStrip > 560);
    flight.radioKey = 'final'; flight.radioTime = flight.time;
    flight.lastEvent = 'FINAL — GRASS STRIP AHEAD, LAND UNDER 96 KT';
    flight.eventTime = flight.time;
    drawWorld(ctx, flight); drawPlane(ctx, flight); drawHUD(ctx, flight, career);
  }
  document.title = 'SHOT-READY';
  window.__shotFlight = flight;
} else {
  requestAnimationFrame(frame);
}
