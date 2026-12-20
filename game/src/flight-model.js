// flight-model.js — pure flight physics + sortie state + autopilot.
// No DOM: the same stepFlight flies the player, the autopilot test in
// Node, and the screenshot flights. Bank is turning; pitch trades
// speed for altitude; throttle, fuel, stall, crosswind and gusts bite.
import { AIRCRAFT, ISLANDS, SORTIES, buildRoute } from './archipelago-data.js';

export const KT = 1.94384; // m/s -> knots
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function angleWrap(a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }

export function createSortieState(sortieIndex, aircraftIndex = 0, opts = {}) {
  const sortie = SORTIES[sortieIndex];
  const plane = AIRCRAFT[aircraftIndex];
  const route = buildRoute(sortie);
  const A = ISLANDS[sortie.from];
  const heading = Math.atan2(route.gates[0].y - A.y, route.gates[0].x - A.x);
  return {
    sortie, sortieIndex, plane, route,
    x: A.x - Math.cos(heading) * 400, y: A.y - Math.sin(heading) * 400,
    altFt: 1150, heading, bank: 0, pitch: 0,
    speed: plane.cruise * 0.92, throttle: 0.82,
    fuel: plane.fuel * (opts.longTanks ? 1.3 : 1),
    gateIndex: 0, gatesThreaded: 0, gatesMissed: 0, combo: 0,
    score: opts.careerScore || 0, time: 0,
    stormNm: sortie.stormNm, deadline: sortie.deadlineSec,
    phase: 'gates', // gates -> approach -> final -> landed | crashed
    event: '', eventT: -99, radio: '', radioWho: 'Mara Voss', radioT: -99,
    windDir: heading + 1.2, touchdownKt: 0, stall: false,
    seed: sortie.seed,
  };
}

function setEvent(st, text) { st.event = text; st.eventT = st.time; }
function setRadio(st, who, text) { st.radioWho = who; st.radio = text; st.radioT = st.time; }

// input: {bank:-1..1, pitch:-1..1, throttle:-1..1} (throttle is a rate)
export function stepFlight(st, input, dt) {
  if (st.phase === 'landed' || st.phase === 'crashed') return st;
  const plane = st.plane;
  const cargoFactor = 1 + st.sortie.cargoKg / 1400;
  st.time += dt;
  st.phaseT = (st._lastPhase === st.phase ? (st.phaseT || 0) + dt : 0);
  st._lastPhase = st.phase;
  if (st.phase === 'final' && st.phaseT > 80) { st.phase = 'approach'; setRadio(st, 'Mara Voss', 'Go around. Climb, breathe, come back at the strip.'); }
  st.deadline -= dt;
  st.stormNm = Math.max(0, st.stormNm - dt * 0.0045); // Vesper creeps

  // Bank -> turn. Heavier cargo, lazier roll.
  const targetBank = clamp(input.bank, -1, 1) * 0.85;
  st.bank += (targetBank - st.bank) * Math.min(1, dt * 3.2 / cargoFactor);
  const turnRate = Math.tan(st.bank) * 9.81 / Math.max(18, st.speed);
  st.heading = angleWrap(st.heading + turnRate * dt);

  // Pitch trades speed for altitude; throttle and drag settle speed.
  st.pitch += (clamp(input.pitch, -1, 1) * 0.30 - st.pitch) * Math.min(1, dt * 2.6);
  st.throttle = clamp(st.throttle + input.throttle * dt * 0.55, 0, 1);
  if (st.fuel <= 0) st.throttle = 0;
  st.fuel = Math.max(0, st.fuel - dt * (0.07 + st.throttle * 0.30));
  const thrust = st.throttle * plane.climb * 0.52;
  const drag = ((st.speed - plane.cruise * 0.55) * 0.13 + Math.max(0, st.speed - 34) * 0.11) * cargoFactor; // flap/gear drag bleeds final speed
  st.speed = clamp(st.speed + (thrust - drag - Math.sin(st.pitch) * 26) * dt, 8, 105);

  const stallKt = plane.stall + st.sortie.cargoKg / 90;
  st.stall = st.speed * KT < stallKt;
  let climbFt = Math.sin(st.pitch) * st.speed * 3.281 * 0.92;
  if (st.stall) climbFt -= 14; // nose drops, altitude bleeds
  st.altFt = Math.max(0, st.altFt + climbFt * dt);

  // Crosswind + deterministic gusts push the ground track sideways.
  const gust = Math.sin(st.time * 1.7 + st.seed) * st.sortie.gustKt
             + Math.sin(st.time * 4.3) * st.sortie.gustKt * 0.4;
  const windMs = (st.sortie.windKt + gust) / KT;
  const vx = Math.cos(st.heading) * st.speed + Math.cos(st.windDir) * windMs;
  const vy = Math.sin(st.heading) * st.speed + Math.sin(st.windDir) * windMs;
  st.x += vx * dt; st.y += vy * dt;
  st.vsiFpm = climbFt * 60;

  // Gate threading: pass within the ring (horizontal + altitude window).
  if (st.phase === 'gates') {
    const g = st.route.gates[st.gateIndex];
    const d = Math.hypot(g.x - st.x, g.y - st.y);
    if (d < g.r && Math.abs(st.altFt - g.altFt) < 430) {
      st.gatesThreaded++; st.combo++;
      st.stormNm += 0.8; // every gate pushes the typhoon back
      st.score += 400 + st.combo * 100;
      setEvent(st, `GATE ${st.gateIndex + 1} THREADED — VESPER PUSHED BACK +0.8 NM`);
      if (st.gatesThreaded % 2 === 1) setRadio(st, 'Mara Voss',
        ['Clean through. The wall flinched — I saw it from the tower.',
         'Threaded. Vesper just lost ground, keep her coming.',
         'That gate bought the Reach another breath.'][st.gatesThreaded % 3]);
      st.gateIndex++;
      if (st.gateIndex >= st.route.gates.length) { st.phase = 'approach'; setRadio(st, 'Mara Voss', 'Strip in sight. Grass is wet — under 96 knots.'); }
    } else if (d < g.r * 0.55 && Math.abs(st.altFt - g.altFt) >= 430) {
      missGate(st);
    } else {
      // Passed abeam the gate without threading it: Vesper keeps ground.
      const toGate = Math.atan2(g.y - st.y, g.x - st.x);
      if (d < 260 && Math.abs(angleWrap(toGate - st.heading)) > 1.85) missGate(st);
    }
  } else if (st.phase === 'approach') {
    const a = st.route.approach;
    const ad=Math.hypot(a.x-st.x,a.y-st.y); const aBear=Math.atan2(a.y-st.y,a.x-st.x); if (ad < 750 || (ad<1400 && Math.abs(angleWrap(aBear-st.heading))>1.9)) st.phase='final';
  } else if (st.phase === 'final') {
    const t = st.route.touchdown;
    const d = Math.hypot(t.x - st.x, t.y - st.y);
    if (st.altFt <= 48 && d < 950) {
      st.touchdownKt = st.speed * KT;
      if (st.touchdownKt <= 96 && d < 750) {
        st.phase = 'landed';
        st.score += 1200 + Math.max(0, Math.floor(st.deadline)) * 4 + Math.floor(st.stormNm * 60);
        setEvent(st, `LANDED ${Math.round(st.touchdownKt)} KT — RUNWAY SAVED`);
        setRadio(st, 'Mara Voss', 'Down and rolling. The runway survives another hour.');
      } else {
        st.phase = 'crashed';
        setEvent(st, st.touchdownKt > 96 ? 'TOO FAST — GEAR COLLAPSED IN THE MUD' : 'SHORT OF THE STRIP');
      }
    }
  }
  if (st.altFt <= 2 && st.phase !== 'final' && st.phase !== 'landed') {
    st.phase = 'crashed'; setEvent(st, 'DITCHED IN THE SABLE REACH');
  }
  return st;
}

function missGate(st) {
  st.gatesMissed++; st.combo = 0;
  setEvent(st, `GATE ${st.gateIndex + 1} MISSED — VESPER KEEPS THE GROUND`);
  setRadio(st, 'Mara Voss', 'Missed. Vesper keeps that ground. Next gate, pilot.');
  st.gateIndex++;
  if (st.gateIndex >= st.route.gates.length) st.phase = 'approach';
}

// Autopilot: pure pursuit of gate / approach / touchdown with a glide
// slope on final. Used by tests and by the screenshot flights.
export function autopilotInput(st) {
  let tx, ty, targetAlt, targetSpeed;
  if (st.phase === 'gates') {
    const g = st.route.gates[st.gateIndex];
    tx = g.x; ty = g.y; targetAlt = g.altFt; targetSpeed = st.plane.cruise;
  } else if (st.phase === 'approach') {
    tx = st.route.approach.x; ty = st.route.approach.y;
    targetAlt = st.route.approach.altFt; targetSpeed = st.plane.cruise * 0.60;
  } else {
    const d0 = Math.hypot(st.route.touchdown.x - st.x, st.route.touchdown.y - st.y);
    // Aim through the touchdown point so the nose never flips abeam it.
    const through = d0 < 800 ? 900 : 0;
    tx = st.route.touchdown.x + Math.cos(st.route.stripHeading) * through;
    ty = st.route.touchdown.y + Math.sin(st.route.stripHeading) * through;
    targetAlt = clamp((d0 - 180) * 0.26, 0, 850);
    targetSpeed = 28; // ~66 kt, safely under the 96 kt grass limit
  }
  const desired = Math.atan2(ty - st.y, tx - st.x);
  const err = angleWrap(desired - st.heading);
  const bank = clamp(err * 2.7, -1, 1);
  const altErr = targetAlt - st.altFt;
  let pitch = clamp(altErr / 300, -1, 1);
  if (st.phase === 'final') pitch = clamp(altErr / 180, -1, 0.4);
  const throttle = clamp((targetSpeed - st.speed) / 9, -1, 1);
  return { bank, pitch, throttle };
}

export function flyAutopilot(sortieIndex, aircraftIndex, maxSec = 420, stopWhen = null) {
  const st = createSortieState(sortieIndex, aircraftIndex);
  const dt = 1 / 30;
  while (st.time < maxSec && st.phase !== 'landed' && st.phase !== 'crashed') {
    stepFlight(st, autopilotInput(st), dt);
    if (stopWhen && stopWhen(st)) break;
  }
  return st;
}
