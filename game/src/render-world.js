// render-world.js — chase-view perspective renderer: sky, textured sea,
// big field-and-town islands, the Vesper storm wall with rain and
// lightning, gate rings on buoys, and the destination grass strip.
// World is metres (x east, y north, alt feet); camera sits behind the
// aircraft, so terrain fills the frame instead of floating as stickers.
import { ISLANDS, ISLETS } from './archipelago-data.js';
import { angleWrap } from './flight-model.js';

export const VIEW = { w: 1280, h: 480, horizon: 166, fx: 980, fy: 640 };

export function makeProjector(st) {
  const cosH = Math.cos(st.heading), sinH = Math.sin(st.heading);
  const horizon = VIEW.horizon - st.pitch * 150;
  return function project(wx, wy, altFt = 0) {
    const dx = wx - st.x, dy = wy - st.y;
    const fwd = dx * cosH + dy * sinH;
    const right = dx * sinH - dy * cosH;
    if (fwd < 25) return null;
    return {
      x: VIEW.w / 2 + (right / fwd) * VIEW.fx,
      y: horizon + ((st.altFt - altFt) * 0.3048 / fwd) * VIEW.fy,
      d: fwd, scale: VIEW.fx / fwd,
    };
  };
}

function blobPoints(cx, cy, r, seed, n = 26) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const wob = 1 + 0.16 * Math.sin(a * 3 + seed) + 0.10 * Math.sin(a * 5 + seed * 2.7) + 0.05 * Math.sin(a * 9 + seed);
    pts.push([cx + Math.cos(a) * r * wob, cy + Math.sin(a) * r * 0.82 * wob]);
  }
  return pts;
}

function drawPoly(ctx, project, pts, fill) {
  ctx.beginPath();
  let started = false, any = false;
  for (const [x, y] of pts) {
    const p = project(x, y);
    if (!p) { started = false; continue; }
    if (!started) { ctx.moveTo(p.x, p.y); started = true; } else ctx.lineTo(p.x, p.y);
    any = true;
  }
  if (any) { ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); }
  return any;
}

function drawSkyAndSea(ctx, st, project) {
  const horizon = VIEW.horizon - st.pitch * 150;
  const sky = ctx.createLinearGradient(0, -80, 0, horizon + 30);
  sky.addColorStop(0, '#1d4e6e'); sky.addColorStop(0.55, '#4f93b8');
  sky.addColorStop(0.88, '#cfe3d8'); sky.addColorStop(1, '#f6d9a8');
  ctx.fillStyle = sky; ctx.fillRect(-260, -160, VIEW.w + 520, horizon + 190);
  // Sun glow, fixed bearing so it parallaxes as you turn.
  const sunRel = angleWrap(2.4 - st.heading);
  if (Math.abs(sunRel) < 1.2) {
    const sx = 640 + sunRel * 760, sy = horizon - 92;
    const g = ctx.createRadialGradient(sx, sy, 4, sx, sy, 150);
    g.addColorStop(0, 'rgba(255,236,180,0.95)'); g.addColorStop(0.25, 'rgba(255,214,140,0.45)');
    g.addColorStop(1, 'rgba(255,214,140,0)');
    ctx.fillStyle = g; ctx.fillRect(sx - 160, sy - 160, 320, 320);
    ctx.fillStyle = '#fff3cf'; ctx.beginPath(); ctx.arc(sx, sy, 21, 0, 7); ctx.fill();
  }
  // Sea: deep at horizon, teal in the foreground — never flat pale.
  const sea = ctx.createLinearGradient(0, horizon, 0, VIEW.h + 120);
  sea.addColorStop(0, '#2b7d9b'); sea.addColorStop(0.35, '#17617f');
  sea.addColorStop(1, '#0b3d5c');
  ctx.fillStyle = sea; ctx.fillRect(-260, horizon, VIEW.w + 520, VIEW.h - horizon + 200);
  // Wave texture: world-anchored whitecap arcs on a jittered grid.
  ctx.strokeStyle = 'rgba(220,245,255,0.5)'; ctx.lineWidth = 2;
  const gx = Math.floor(st.x / 420), gy = Math.floor(st.y / 420);
  for (let i = -9; i <= 9; i++) for (let j = -2; j <= 11; j++) {
    const wx = (gx + i) * 420 + ((i * 137 + j * 89) % 180);
    const wy = (gy + j) * 420 + ((i * 71 + j * 113) % 180);
    const p = project(wx, wy);
    if (!p || p.x < -60 || p.x > VIEW.w + 60 || p.y < horizon || p.y > VIEW.h + 40) continue;
    const w = Math.max(4, 26 * p.scale * 0.09);
    ctx.beginPath(); ctx.arc(p.x, p.y, w, Math.PI * 1.08, Math.PI * 1.72); ctx.stroke();
  }
  // Cloud shadows drifting over the water.
  ctx.fillStyle = 'rgba(6,40,60,0.20)';
  for (let i = 0; i < 7; i++) {
    const wx = st.x + Math.cos(i * 2.4 + 1) * (900 + i * 650);
    const wy = st.y + Math.sin(i * 2.4 + 1) * (900 + i * 650);
    const p = project(wx, wy);
    if (!p) continue;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, 130 * p.scale * 0.35 + 30, 16 * p.scale * 0.35 + 5, 0, 0, 7); ctx.fill();
  }
}

export function drawStormWall(ctx, st) {
  // Vesper sits off the route's left shoulder; closer = wider, darker.
  const bearing = st.route.stripHeading + 0.52;
  const rel = angleWrap(bearing - st.heading);
  const closeness = Math.max(0, 1 - st.stormNm / 15);
  const cx = 640 + rel * 780;
  const width = 430 + closeness * 540;
  if (cx + width < -80 || cx - width > VIEW.w + 80) return;
  const horizon = VIEW.horizon - st.pitch * 150;
  ctx.save();
  // Rain shaft under the wall.
  const rain = ctx.createLinearGradient(cx - width / 2, 0, cx + width / 2, 0);
  rain.addColorStop(0, 'rgba(30,45,70,0)');
  rain.addColorStop(0.5, `rgba(26,42,66,${0.35 + closeness * 0.4})`);
  rain.addColorStop(1, 'rgba(30,45,70,0)');
  ctx.fillStyle = rain;
  ctx.beginPath();
  ctx.moveTo(cx - width * 0.34, horizon - 130);
  ctx.lineTo(cx + width * 0.34, horizon - 130);
  ctx.lineTo(cx + width * 0.52, VIEW.h + 60);
  ctx.lineTo(cx - width * 0.52, VIEW.h + 60);
  ctx.closePath(); ctx.fill();
  // Towering cloud mass: layered dark puffs with lit rims.
  for (let layer = 0; layer < 3; layer++) {
    for (let i = 0; i < 9; i++) {
      const px = cx + (i - 4) * width * 0.115 + Math.sin(i * 7 + layer) * 16;
      const py = horizon - 118 + layer * 44 + Math.cos(i * 5 + layer * 2) * 13;
      const r = width * (0.16 - layer * 0.022) * (1 + 0.18 * Math.sin(i * 3.1));
      const g = ctx.createRadialGradient(px - r * 0.3, py - r * 0.45, r * 0.1, px, py, r);
      const dark = layer === 2 ? '38,52,78' : '52,68,96';
      g.addColorStop(0, `rgba(${dark},0.96)`);
      g.addColorStop(0.78, `rgba(24,34,54,0.97)`);
      g.addColorStop(1, 'rgba(24,34,54,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(px, py, r, 0, 7); ctx.fill();
    }
  }
  // Rain streaks.
  ctx.strokeStyle = 'rgba(190,220,245,0.4)'; ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i < 46; i++) {
    const rx = cx + Math.sin(i * 39.7) * width * 0.42;
    const ry = horizon - 40 + ((i * 67 + Math.floor(st.time * 260)) % 300);
    ctx.moveTo(rx, ry); ctx.lineTo(rx - 7, ry + 26);
  }
  ctx.stroke();
  // Lightning: deterministic flashes.
  const flash = Math.sin(st.time * 2.3) + Math.sin(st.time * 7.7);
  if (flash > 1.55) {
    ctx.strokeStyle = 'rgba(255,244,190,0.95)'; ctx.lineWidth = 3;
    ctx.beginPath();
    let lx = cx + width * 0.12, ly = horizon - 96;
    ctx.moveTo(lx, ly);
    for (let k = 0; k < 5; k++) { lx += (k % 2 ? -16 : 20); ly += 34; ctx.lineTo(lx, ly); }
    ctx.stroke();
  }
  ctx.restore();
}

function drawIsland(ctx, st, project, isl, named) {
  const c = project(isl.x, isl.y);
  const distC = Math.hypot(isl.x - st.x, isl.y - st.y);
  if (distC > 15000) return;
  const seed = isl.x * 0.001 + isl.y * 0.002;
  // Shoal, sand, grass — three stacked shorelines.
  drawPoly(ctx, project, blobPoints(isl.x, isl.y, isl.r * 1.22, seed), 'rgba(64,178,190,0.55)');
  drawPoly(ctx, project, blobPoints(isl.x, isl.y, isl.r * 1.07, seed), '#e8d29a');
  drawPoly(ctx, project, blobPoints(isl.x, isl.y, isl.r, seed), `hsl(${isl.hue},46%,34%)`);
  if (!named) { // islet: a few palms' worth of darker green
    drawPoly(ctx, project, blobPoints(isl.x, isl.y, isl.r * 0.62, seed + 2), `hsl(${isl.hue},52%,27%)`);
    return;
  }
  // Field patchwork: wedge sectors in crop colours.
  const crops = ['#7fae3f', '#c9b458', '#5d9440', '#a8bf4a', '#8a6f3c', '#6aa84f'];
  for (let i = 0; i < 8; i++) {
    const a0 = (i / 8) * Math.PI * 2 + seed, a1 = a0 + Math.PI / 4.4;
    const pts = [[isl.x, isl.y]];
    for (let k = 0; k <= 4; k++) {
      const a = a0 + (a1 - a0) * (k / 4);
      pts.push([isl.x + Math.cos(a) * isl.r * 0.88, isl.y + Math.sin(a) * isl.r * 0.72]);
    }
    drawPoly(ctx, project, pts, crops[i % crops.length]);
  }
  // Forest clumps.
  ctx.fillStyle = 'rgba(24,74,38,0.85)';
  for (let i = 0; i < 26; i++) {
    const a = i * 2.399 + seed, rr = isl.r * (0.35 + 0.55 * ((i * 37) % 10) / 10);
    const p = project(isl.x + Math.cos(a) * rr, isl.y + Math.sin(a) * rr * 0.8);
    if (!p) continue;
    const s = Math.max(2, 46 * p.scale * 0.14);
    ctx.beginPath(); ctx.arc(p.x, p.y, s, 0, 7); ctx.fill();
  }
  // Town: clustered rooftops near the strip, harbour dots on the coast.
  const townX = isl.x + Math.cos(isl.heading + 1.4) * isl.r * 0.42;
  const townY = isl.y + Math.sin(isl.heading + 1.4) * isl.r * 0.34;
  const roofs = ['#c65b3f', '#e0e4e8', '#b8452f', '#d9a05b', '#7d8fa3'];
  for (let i = 0; i < 30; i++) {
    const hx = townX + Math.sin(i * 12.9) * isl.r * 0.20;
    const hy = townY + Math.cos(i * 7.7) * isl.r * 0.15;
    const p = project(hx, hy);
    if (!p) continue;
    const w = Math.max(2.5, 34 * p.scale * 0.13), h = w * 0.72;
    ctx.fillStyle = '#e8e2d4'; ctx.fillRect(p.x - w / 2, p.y - h, w, h);
    ctx.fillStyle = roofs[i % roofs.length];
    ctx.beginPath(); ctx.moveTo(p.x - w * 0.62, p.y - h); ctx.lineTo(p.x, p.y - h * 1.65);
    ctx.lineTo(p.x + w * 0.62, p.y - h); ctx.closePath(); ctx.fill();
  }
  // Lighthouse on the headland.
  const lh = project(isl.x + Math.cos(seed) * isl.r * 0.92, isl.y + Math.sin(seed) * isl.r * 0.74);
  if (lh) {
    const h = Math.max(8, 120 * lh.scale * 0.16);
    ctx.fillStyle = '#f2f2ee'; ctx.fillRect(lh.x - h * 0.14, lh.y - h, h * 0.28, h);
    ctx.fillStyle = '#c63a2e'; ctx.fillRect(lh.x - h * 0.14, lh.y - h * 0.72, h * 0.28, h * 0.2);
    ctx.fillStyle = '#ffe9a3'; ctx.beginPath(); ctx.arc(lh.x, lh.y - h * 1.04, h * 0.13, 0, 7); ctx.fill();
  }
  // Grass strip through the middle, threshold marks, windsock.
  const hd = isl.heading, L = 620, W = 46;
  const corner = (along, side) => [
    isl.x + Math.cos(hd) * along - Math.sin(hd) * side,
    isl.y + Math.sin(hd) * along + Math.cos(hd) * side];
  drawPoly(ctx, project, [corner(-L, -W), corner(L, -W), corner(L, W), corner(-L, W)], '#b9c46a');
  drawPoly(ctx, project, [corner(-L, -W * 0.55), corner(L, -W * 0.55), corner(L, W * 0.55), corner(-L, W * 0.55)], '#d3da8e');
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  for (const end of [-L + 40, L - 90]) {
    for (let k = -2; k <= 2; k++) {
      const p = project(...corner(end, k * 16));
      if (p) ctx.fillRect(p.x - 3, p.y - 2, 6, 4);
    }
  }
  if (c && distC < 6800 && c.x > 110 && c.x < 1170 && c.y > 90 && c.y < 420) {
    ctx.font = '700 13px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(8,32,44,0.55)';
    const label = isl.name.toUpperCase();
    const tw = ctx.measureText(label).width;
    ctx.fillRect(c.x - tw / 2 - 7, c.y - 11, tw + 14, 20);
    ctx.fillStyle = '#eaf6ff'; ctx.fillText(label, c.x, c.y + 4);
  }
}

export function drawGates(ctx, st, project) {
  const gates = st.route.gates;
  // Farthest first so the next gate draws on top, one clear orange ring.
  for (let i = Math.min(gates.length - 1, st.gateIndex + 1); i >= st.gateIndex; i--) {
    const g = gates[i];
    const p = project(g.x, g.y, g.altFt);
    if (!p) continue;
    const isNext = i === st.gateIndex;
    const r = Math.max(14, Math.min(132, 72 * p.scale)) * (isNext ? 1 : 0.8); // visual ring; threading window is wider
    // Buoy line down to the sea anchors the ring in the world.
    const sea = project(g.x, g.y, 0);
    if (sea && isNext) {
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
      ctx.setLineDash([5, 7]);
      ctx.beginPath(); ctx.moveTo(p.x, p.y + r); ctx.lineTo(sea.x, sea.y); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#ff7847';
      ctx.beginPath(); ctx.arc(sea.x, sea.y, Math.max(3, r * 0.07), 0, 7); ctx.fill();
    }
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7);
    ctx.strokeStyle = isNext ? 'rgba(255,110,40,0.35)' : 'rgba(64,200,210,0.30)';
    ctx.lineWidth = isNext ? 22 : 10; ctx.stroke();
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7);
    ctx.strokeStyle = isNext ? '#ff7a2f' : 'rgba(64,200,210,0.85)';
    ctx.lineWidth = isNext ? 11 : 5; ctx.stroke();
    ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.9, 0, 7);
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2.5; ctx.stroke();
    // Gate number chip inside the top of the ring — never clipped.
    const label = isNext ? `GATE ${i + 1}` : `${i + 1}`;
    ctx.font = `800 ${isNext ? 17 : 13}px system-ui, sans-serif`; ctx.textAlign = 'center';
    const tw = ctx.measureText(label).width;
    const cy = Math.max(20, p.y - r + 16);
    ctx.fillStyle = isNext ? '#ff7a2f' : 'rgba(10,60,80,0.8)';
    ctx.beginPath(); ctx.roundRect(p.x - tw / 2 - 8, cy - 13, tw + 16, 24, 7); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.fillText(label, p.x, cy + 5);
  }
  // Final-approach chevrons pointing at the strip.
  if (st.phase === 'approach' || st.phase === 'final') {
    const t = st.route.touchdown, hd = st.route.stripHeading;
    for (let k = 1; k <= 4; k++) {
      const p = project(t.x - Math.cos(hd) * k * 420, t.y - Math.sin(hd) * k * 420, k * 130);
      if (!p) continue;
      const s = Math.max(7, 60 * p.scale * 0.2);
      ctx.strokeStyle = 'rgba(120,255,170,0.9)'; ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(p.x - s, p.y - s * 0.6); ctx.lineTo(p.x, p.y + s * 0.5); ctx.lineTo(p.x + s, p.y - s * 0.6);
      ctx.stroke();
    }
  }
}

export function drawWorld(ctx, st) {
  const project = makeProjector(st);
  ctx.save();
  // Camera roll follows bank (damped) — horizon tilts, never fights.
  ctx.translate(640, 260); ctx.rotate(-st.bank * 0.34); ctx.translate(-640, -260);
  drawSkyAndSea(ctx, st, project);
  drawStormWall(ctx, st);
  const land = [...ISLETS.map(i => ({ ...i, named: false })), ...ISLANDS.map(i => ({ ...i, named: true }))]
    .sort((a, b) => Math.hypot(b.x - st.x, b.y - st.y) - Math.hypot(a.x - st.x, a.y - st.y));
  for (const isl of land) drawIsland(ctx, st, project, isl, isl.named);
  // Puffy trade-wind clouds between camera and ground.
  for (let i = 0; i < 10; i++) {
    const wx = st.x + Math.cos(i * 2.51 + 0.7) * (1400 + i * 620);
    const wy = st.y + Math.sin(i * 2.51 + 0.7) * (1400 + i * 620);
    const p = project(wx, wy, 1750);
    if (!p || p.y < -40) continue;
    const s = Math.max(16, 320 * p.scale * 0.22);
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    for (const [ox, oy, rr] of [[0, 0, 1], [-0.8, 0.16, 0.7], [0.8, 0.14, 0.75], [0.1, -0.3, 0.66]]) {
      ctx.beginPath(); ctx.ellipse(p.x + ox * s, p.y + oy * s * 0.4, s * rr, s * rr * 0.42, 0, 0, 7); ctx.fill();
    }
  }
  drawGates(ctx, st, project);
  ctx.restore();
}
