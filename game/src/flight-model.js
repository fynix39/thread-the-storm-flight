// Thread the Storm — flight model. Pure simulation, no DOM: the same
// step() flies the player's plane, the autopilot in the screenshot rig,
// and the headless landing test. Units: metres, seconds, m/s, radians.
import { AIRCRAFT, SORTIES, buildCourse } from './archipelago-data.js';

export const KT = 0.514444; // m/s per knot
export const LANDING_MAX_KT = 96;

export function newFlight(sortieIndex, seed, aircraftIndex = 0, refits = []) {
  const sortie = SORTIES[sortieIndex];
  const plane = AIRCRAFT[aircraftIndex];
  const course = buildCourse(sortieIndex, seed);
  const has = (id) => refits.includes(id);
  return {
    sortieIndex, seed, plane, sortie, course,
    x: course.start.x, y: course.start.y, alt: course.start.alt,
    heading: course.start.heading, speed: plane.cruise * 0.92,
    bank: 0, pitch: 0, vspeed: 0, throttle: 0.72,
    fuel: plane.fuel * (has('tanks') ? 1.35 : 1),
    fuelMax: plane.fuel * (has('tanks') ? 1.35 : 1),
    stallSpeed: (plane.stall - (has('flaps') ? 2 : 0)) * KT,
    powerMul: has('turbo') ? 1.18 : 1,
    cargoKg: sortie.cargo,
    gateIndex: 0, gatesThreaded: 0, gatesMissed: 0,
    vesperNM: sortie.vesper, combo: 0, bestCombo: 0,
    score: 0, time: 0, state: 'flying', // flying | landed | crashed | storm | dry
    lastEvent: '', eventTime: -99, radioKey: 'start', radioTime: 0,
    gustPhase: seed * 1.7, windKt: sortie.wind,
    touchdownKt: 0, minAlt: 9999,
  };
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export function angleWrap(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

// input: { bankTarget (-1..1), pitchTarget (-1..1, + = climb), throttleDelta }
export function stepFlight(f, input, dt) {
  if (f.state !== 'flying') return f;
  f.time += dt;
  const heavy = 1 + f.cargoKg / 1400; // cargo weight dulls everything a little
  const bankMax = 0.62;
  const bankWanted = clamp(input.bankTarget, -1, 1) * bankMax;
  f.bank += (bankWanted - f.bank) * Math.min(1, dt * 2.6);
  const pitchWanted = clamp(input.pitchTarget, -1, 1) * 0.30;
  f.pitch += (pitchWanted - f.pitch) * Math.min(1, dt * 2.2);
  f.throttle = clamp(f.throttle + (input.throttleDelta || 0) * dt, 0, 1);

  const stalled = f.speed < f.stallSpeed;
  // Bank turns the plane; a stalled wing barely answers.
  const turnRate = (9.81 * Math.tan(f.bank)) / Math.max(18, f.speed)
    * f.plane.turn * (stalled ? 0.35 : 1) / heavy;
  f.heading = angleWrap(f.heading + turnRate * dt);

  // Pitch trades speed for altitude; throttle and drag settle the rest.
  const thrust = f.throttle * 15.5 * f.powerMul / heavy;
  const drag = 0.0038 * f.speed * f.speed + Math.abs(f.bank) * 1.6;
  const gravityAlong = 9.81 * Math.sin(f.pitch);
  f.speed = clamp(f.speed + (thrust - drag - gravityAlong) * dt, 8, 115);

  const climbCap = f.plane.climb * f.powerMul;
  let vs = clamp(f.speed * Math.sin(f.pitch) * 1.55, -climbCap * 1.7, climbCap);
  if (stalled) vs -= (f.stallSpeed - f.speed) * 0.85 + 2.5; // mush and sink
  f.vspeed += (vs - f.vspeed) * Math.min(1, dt * 1.9);
  f.alt += f.vspeed * dt;
  f.minAlt = Math.min(f.minAlt, f.alt);

  // Crosswind + gusts shove the airframe sideways; crabbing is the cure.
  const gust = Math.sin(f.time * 0.9 + f.gustPhase) * 0.45
    + Math.sin(f.time * 2.7 + f.gustPhase * 2) * 0.22;
  const windMs = f.windKt * KT * (1 + gust * 0.55);
  const windFrom = f.course.runway.heading + Math.PI / 2; // across the course
  const vx = Math.cos(f.heading) * f.speed + Math.cos(windFrom) * windMs * 0.38;
  const vy = Math.sin(f.heading) * f.speed + Math.sin(windFrom) * windMs * 0.38;
  f.x += vx * dt;
  f.y += vy * dt;
  f.gustNow = gust;

  // Fuel: throttle is thirst.
  f.fuel -= dt * (0.09 + f.throttle * f.throttle * 0.52) * heavy;
  if (f.fuel <= 0) { f.fuel = 0; f.throttle = 0; }

  // Vesper creeps closer every second. Only threaded gates push it back.
  f.vesperNM -= dt * 0.0115;
  if (f.vesperNM <= 0) { f.state = 'storm'; f.lastEvent = 'VESPER TOOK THE RUNWAY'; return f; }

  // Gate threading: generous ring, checked against the next gate only.
  const gate = f.course.gates[f.gateIndex];
  if (gate) {
    const dx = f.x - gate.x, dy = f.y - gate.y;
    const dist = Math.hypot(dx, dy);
    const along = dx * Math.cos(f.heading) + dy * Math.sin(f.heading);
    if (dist < gate.r && Math.abs(f.alt - gate.alt) < 95) {
      f.gatesThreaded++; f.combo++; f.bestCombo = Math.max(f.bestCombo, f.combo);
      const push = 0.55 + f.combo * 0.05;
      f.vesperNM = Math.min(12.9, f.vesperNM + push);
      f.score += 400 + f.combo * 120;
      f.lastEvent = `GATE ${f.gateIndex + 1} THREADED — VESPER PUSHED BACK +${push.toFixed(1)} NM`;
      f.eventTime = f.time; f.radioKey = 'gate'; f.radioTime = f.time;
      f.gateIndex++;
    } else if (along > 160 && dist > gate.r && dist < 750) {
      // Flew past it: Vesper keeps that ground.
      f.gatesMissed++; f.combo = 0;
      f.lastEvent = `GATE ${f.gateIndex + 1} MISSED — VESPER KEEPS THE GROUND`;
      f.eventTime = f.time; f.radioKey = 'miss'; f.radioTime = f.time;
      f.gateIndex++;
    }
  }

  // Landing: over the grass strip, low, slow, roughly aligned.
  const rw = f.course.runway;
  const rx = f.x - rw.x, ry = f.y - rw.y;
  const alongRw = rx * Math.cos(rw.heading) + ry * Math.sin(rw.heading);
  const acrossRw = -rx * Math.sin(rw.heading) + ry * Math.cos(rw.heading);
  f.distToStrip = Math.hypot(rx, ry);
  f.onFinal = f.gateIndex >= f.course.gates.length;
  if (f.alt <= 2) {
    f.alt = 0;
    const kt = f.speed / KT;
    const aligned = Math.abs(angleWrap(f.heading - rw.heading)) < 0.55;
    if (Math.abs(alongRw) < rw.length / 2 && Math.abs(acrossRw) < rw.width
        && kt < LANDING_MAX_KT && aligned && f.vspeed > -7) {
      f.state = 'landed'; f.touchdownKt = kt;
      const timeBonus = Math.max(0, Math.round((f.sortie.deadline - f.time) * 12));
      f.score += 1500 + timeBonus + Math.round(f.fuel * 4)
        + (f.gatesMissed === 0 ? 1000 : 0);
      f.lastEvent = `TOUCHDOWN ${kt.toFixed(0)} KT — CARGO DELIVERED`;
      f.radioKey = 'landed'; f.radioTime = f.time;
    } else {
      f.state = 'crashed';
      f.lastEvent = kt >= LANDING_MAX_KT ? `TOO FAST — ${kt.toFixed(0)} KT INTO THE FENCE`
        : 'HARD ARRIVAL — THE GRASS WINS';
    }
    return f;
  }
  if (f.time > f.sortie.deadline + 45) { f.state = 'dry'; f.lastEvent = 'OUT OF DAYLIGHT — VESPER OWNS THE SKY'; }
  return f;
}

// The autopilot: a disciplined bush pilot. Aims at the next gate (or the
// strip), banks proportionally, holds altitude with pitch, manages speed
// with throttle, and glides the final below the 96 kt limit.
export function autopilotInput(f) {
  const gate = f.course.gates[f.gateIndex];
  let tx, ty, tAlt, tSpeed;
  if (gate) {
    tx = gate.x; ty = gate.y; tAlt = gate.alt; tSpeed = f.plane.cruise;
    // Anticipate the next gate when close, so turns start early.
    const next = f.course.gates[f.gateIndex + 1];
    const dGate = Math.hypot(gate.x - f.x, gate.y - f.y);
    if (next && dGate < 420) {
      const blend = (420 - dGate) / 420 * 0.45;
      tx += (next.x - tx) * blend; ty += (next.y - ty) * blend;
      tAlt += (next.alt - tAlt) * blend;
    }
  } else {
    const rw = f.course.runway;
    const dist = Math.hypot(rw.x - f.x, rw.y - f.y);
    // Aim at a point short of the threshold until lined up, then the strip.
    // Pure pursuit on the extended centreline: aim 700 m ahead of the
    // plane's own projection, so the nose settles onto the strip heading.
    const relX = f.x - rw.x, relY = f.y - rw.y;
    const along = relX * Math.cos(rw.heading) + relY * Math.sin(rw.heading);
    const aimAlong = Math.max(along + 430, -1100);
    tx = rw.x + Math.cos(rw.heading) * aimAlong;
    ty = rw.y + Math.sin(rw.heading) * aimAlong;
    // Glide slope keyed to distance-to-threshold along the strip, so it
    // reaches the grass before the centre and never climbs away past it.
    tAlt = clamp((-along - 40) * 0.13, 0, 300);
    tSpeed = dist > 1600 ? f.plane.cruise * 0.85 : 40; // ~78 kt on final
  }
  const wantHeading = Math.atan2(ty - f.y, tx - f.x);
  const err = angleWrap(wantHeading - f.heading);
  const bankTarget = clamp(err * 1.9, -1, 1);
  const altErr = tAlt - f.alt;
  let pitchTarget = clamp(altErr / (gate ? 90 : 52), -1, 1);
  if (f.speed < f.stallSpeed + 6) pitchTarget = Math.min(pitchTarget, -0.35);
  const speedErr = tSpeed - f.speed;
  // Feedforward: throttle that holds tSpeed against drag + climb, then trim.
  const dragAtTarget = 0.0038 * tSpeed * tSpeed;
  const climbLoad = 9.81 * Math.sin(clamp((tAlt - f.alt) / 90, -1, 1) * 0.3);
  const throttleWanted = clamp((dragAtTarget + climbLoad) / 15.5, 0.05, 1);
  const throttleDelta = clamp((throttleWanted - f.throttle) * 3 + speedErr * 0.05, -1.6, 1.6);
  return { bankTarget, pitchTarget, throttleDelta };
}

export function flyAutopilot(sortieIndex, seed, aircraftIndex = 0, maxSeconds = 400) {
  const f = newFlight(sortieIndex, seed, aircraftIndex);
  const dt = 1 / 30;
  while (f.state === 'flying' && f.time < maxSeconds) {
    stepFlight(f, autopilotInput(f), dt);
  }
  return f;
}
