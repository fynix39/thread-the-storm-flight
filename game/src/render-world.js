// Thread the Storm — world renderer. Chase camera over the Sable Reach:
// sea, six named islands with palms and huts, glowing thread-gates, the
// grass strip, and Vesper's storm wall eating the left horizon.
import { mulberry } from './archipelago-data.js';

export const W = 1280, H = 480;
const FOCAL = 580;

export function makeCamera(f) {
  const horizon = 196 + f.pitch * 130;
  const camAlt = f.alt + 16;
  const cos = Math.cos(-f.heading), sin = Math.sin(-f.heading);
  return {
    horizon,
    project(x, y, alt) {
      const dx = x - f.x, dy = y - f.y;
      const fwd = dx * Math.cos(f.heading) + dy * Math.sin(f.heading);
      const right = -dx * Math.sin(f.heading) + dy * Math.cos(f.heading);
      const depth = fwd + 55;
      if (depth < 12) return null;
      return {
        sx: W / 2 + (right * FOCAL) / depth,
        sy: horizon - ((alt - camAlt) * FOCAL) / depth,
        depth, scale: FOCAL / depth,
      };
    },
    cos, sin,
  };
}

function skyAndSea(ctx, f, cam) {
  const storm = Math.max(0, 1 - f.vesperNM / 12); // 0 calm .. 1 wall on top of us
  const sky = ctx.createLinearGradient(0, 0, 0, cam.horizon + 60);
  sky.addColorStop(0, storm > 0.55 ? '#33455e' : '#3d7ab8');
  sky.addColorStop(0.55, storm > 0.55 ? '#5d7186' : '#79b5d9');
  sky.addColorStop(1, '#f2c98a'); // late light over the Reach
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, cam.horizon + 2);
  // Sun low over the water, right of the nose.
  const sunX = W * 0.78, sunY = cam.horizon - 64;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 130);
  glow.addColorStop(0, 'rgba(255,236,180,0.95)');
  glow.addColorStop(0.25, 'rgba(255,205,120,0.55)');
  glow.addColorStop(1, 'rgba(255,205,120,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 140, sunY - 140, 280, 280);
  ctx.fillStyle = '#fff3cf';
  ctx.beginPath(); ctx.arc(sunX, sunY, 21, 0, Math.PI * 2); ctx.fill();

  const sea = ctx.createLinearGradient(0, cam.horizon, 0, H);
  sea.addColorStop(0, '#2e7d9b');
  sea.addColorStop(0.35, '#1f6a8c');
  sea.addColorStop(1, '#144a6b');
  ctx.fillStyle = sea;
  ctx.fillRect(0, cam.horizon, W, H - cam.horizon);
  // Sun glitter path + wave sparkle on a ground grid.
  ctx.fillStyle = 'rgba(255,220,150,0.20)';
  ctx.beginPath();
  ctx.moveTo(sunX - 26, cam.horizon); ctx.lineTo(sunX + 26, cam.horizon);
  ctx.lineTo(sunX + 150, H); ctx.lineTo(sunX - 150, H); ctx.closePath(); ctx.fill();
  const rnd = mulberry(4242);
  ctx.strokeStyle = 'rgba(210,240,255,0.35)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 130; i++) {
    const gx = Math.floor(f.x / 260) * 260 + (rnd() - 0.5) * 5200;
    const gy = Math.floor(f.y / 260) * 260 + (rnd() - 0.5) * 5200;
    const p = cam.project(gx, gy, 0);
    if (!p || p.sy < cam.horizon + 3 || p.sy > H) continue;
    const len = Math.max(2, 26 * p.scale);
    ctx.beginPath(); ctx.moveTo(p.sx - len / 2, p.sy); ctx.lineTo(p.sx + len / 2, p.sy); ctx.stroke();
  }
}

function drawCloud(ctx, x, y, s, dark) {
  ctx.fillStyle = dark ? 'rgba(52,64,84,0.92)' : 'rgba(255,252,246,0.92)';
  for (const [ox, oy, r] of [[0, 0, 34], [-34, 8, 24], [36, 9, 26], [-12, -14, 24], [16, -12, 22]]) {
    ctx.beginPath(); ctx.arc(x + ox * s, y + oy * s, r * s, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = dark ? 'rgba(30,40,58,0.55)' : 'rgba(190,215,235,0.55)';
  ctx.beginPath(); ctx.ellipse(x, y + 16 * s, 52 * s, 13 * s, 0, 0, Math.PI * 2); ctx.fill();
}

function clouds(ctx, f, cam) {
  const rnd = mulberry(777);
  for (let i = 0; i < 26; i++) {
    const gx = (rnd() - 0.3) * 15000, gy = (rnd() - 0.5) * 9000;
    const p = cam.project(gx, gy, 620 + rnd() * 260);
    if (!p || p.depth > 9000) continue;
    drawCloud(ctx, p.sx, p.sy, Math.max(0.25, 90 * p.scale), f.vesperNM < 7 && p.sx < W * 0.45);
  }
}

function palm(ctx, x, y, s, lean) {
  ctx.strokeStyle = '#6b4a2b';
  ctx.lineWidth = Math.max(1.2, 3.4 * s);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + lean * 8 * s, y - 20 * s, x + lean * 15 * s, y - 34 * s);
  ctx.stroke();
  const tx = x + lean * 15 * s, ty = y - 34 * s;
  ctx.strokeStyle = '#2e7d46';
  ctx.lineWidth = Math.max(1, 2.6 * s);
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI * (0.08 + i * 0.17);
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.quadraticCurveTo(tx + Math.cos(a) * 17 * s, ty + Math.sin(a) * 13 * s - 5 * s,
      tx + Math.cos(a) * 26 * s, ty + Math.sin(a) * 17 * s + 6 * s);
    ctx.stroke();
  }
}

function island(ctx, isle, cam, seed) {
  const p = cam.project(isle.x, isle.y, 0);
  if (!p) return;
  const r = isle.r * 0.62 * p.scale;
  if (r < 6 || p.sx < -r * 1.6 || p.sx > W + r * 1.6) return;
  const squash = 0.30;
  const blob = (rr, dy, color) => {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.ellipse(p.sx, p.sy + dy, rr, rr * squash, 0, 0, Math.PI * 2); ctx.fill();
  };
  blob(r * 1.12, 3, 'rgba(120,220,225,0.55)');      // lagoon shallows
  blob(r, 0, '#e8d29a');                              // sand rim
  blob(r * 0.86, -r * 0.05, `hsl(${isle.hue} 42% 38%)`);
  blob(r * 0.6, -r * 0.13, `hsl(${isle.hue} 46% 30%)`); // jungle hill
  blob(r * 0.34, -r * 0.2, `hsl(${isle.hue} 40% 24%)`);
  const rnd = mulberry(seed * 131 + isle.name.length * 17);
  const palmScale = Math.min(1.5, r / 240);
  if (r > 42) {
    for (let i = 0; i < isle.palms; i++) {
      const a = rnd() * Math.PI * 2, d = (0.35 + rnd() * 0.55) * r;
      palm(ctx, p.sx + Math.cos(a) * d, p.sy - r * 0.06 + Math.sin(a) * d * squash,
        palmScale * (0.7 + rnd() * 0.6), rnd() > 0.5 ? 1 : -1);
    }
    for (let i = 0; i < isle.huts; i++) {
      const hx = p.sx + (rnd() - 0.5) * r * 1.1;
      const hy = p.sy + (rnd() - 0.5) * r * squash * 0.9;
      const hs = Math.min(13, Math.max(2.5, r * 0.04));
      ctx.fillStyle = '#f0e3c8'; ctx.fillRect(hx - hs, hy - hs, hs * 2, hs * 1.4);
      ctx.fillStyle = '#a8542f';
      ctx.beginPath(); ctx.moveTo(hx - hs * 1.3, hy - hs); ctx.lineTo(hx, hy - hs * 2);
      ctx.lineTo(hx + hs * 1.3, hy - hs); ctx.closePath(); ctx.fill();
    }
  }
  if (isle.name === 'Vesper Watch' && r > 60) {
    const lx = p.sx + r * 0.3, ly = p.sy - r * 0.18, lh = r * 0.34;
    ctx.fillStyle = '#f4f1e6'; ctx.fillRect(lx - 4, ly - lh, 8, lh);
    ctx.fillStyle = '#c73e33'; ctx.fillRect(lx - 4, ly - lh * 0.62, 8, lh * 0.2);
    ctx.fillRect(lx - 5, ly - lh - 7, 10, 8);
    ctx.fillStyle = 'rgba(255,240,170,0.9)';
    ctx.beginPath(); ctx.arc(lx, ly - lh - 3, 3.4, 0, Math.PI * 2); ctx.fill();
  }
  if (r > 90) {
    ctx.font = `700 ${Math.min(19, Math.max(11, r * 0.07))}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(10,40,55,0.75)';
    ctx.fillText(isle.name.toUpperCase(), p.sx + 1, p.sy + r * squash + 17);
    ctx.fillStyle = '#fff7e0';
    ctx.fillText(isle.name.toUpperCase(), p.sx, p.sy + r * squash + 16);
  }
}

function runway(ctx, f, cam) {
  const rw = f.course.runway;
  const c = Math.cos(rw.heading), s = Math.sin(rw.heading);
  const corner = (along, across) => cam.project(
    rw.x + c * along - s * across, rw.y + s * along + c * across, 0);
  const pts = [corner(-rw.length / 2, -rw.width / 2), corner(rw.length / 2, -rw.width / 2),
    corner(rw.length / 2, rw.width / 2), corner(-rw.length / 2, rw.width / 2)];
  if (pts.some((p) => !p)) return;
  const poly = (list, color) => {
    ctx.fillStyle = color; ctx.beginPath();
    list.forEach((p, i) => (i ? ctx.lineTo(p.sx, p.sy) : ctx.moveTo(p.sx, p.sy)));
    ctx.closePath(); ctx.fill();
  };
  poly(pts, '#a8bf6a'); // pale mown grass, readable against the jungle
  ctx.strokeStyle = '#f7f3df'; ctx.lineWidth = Math.max(1.6, 4.5 * pts[0].scale);
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.sx, p.sy) : ctx.moveTo(p.sx, p.sy)));
  ctx.closePath(); ctx.stroke();
  // Threshold stripes + centreline dashes.
  ctx.strokeStyle = '#f7f3df'; ctx.lineWidth = Math.max(1.5, 5 * pts[0].scale);
  for (let i = -2; i <= 2; i++) {
    const a = corner(-rw.length / 2 + 26, i * 11), b = corner(-rw.length / 2 + 96, i * 11);
    if (a && b) { ctx.beginPath(); ctx.moveTo(a.sx, a.sy); ctx.lineTo(b.sx, b.sy); ctx.stroke(); }
  }
  ctx.setLineDash([14, 12]);
  const m1 = corner(-rw.length / 2 + 120, 0), m2 = corner(rw.length / 2 - 40, 0);
  if (m1 && m2) { ctx.beginPath(); ctx.moveTo(m1.sx, m1.sy); ctx.lineTo(m2.sx, m2.sy); ctx.stroke(); }
  ctx.setLineDash([]);
  // Edge markers + windsock.
  ctx.fillStyle = '#ffb13c';
  for (let i = 0; i <= 6; i++) {
    for (const side of [-1, 1]) {
      const p = corner(-rw.length / 2 + (i * rw.length) / 6, side * rw.width / 2);
      if (p) { ctx.beginPath(); ctx.arc(p.sx, p.sy, Math.max(1.6, 4 * p.scale), 0, Math.PI * 2); ctx.fill(); }
    }
  }
  const sockBase = corner(-rw.length / 2 + 60, rw.width * 0.95);
  if (sockBase && sockBase.scale > 0.06) {
    const sh = Math.min(54, 120 * sockBase.scale);
    ctx.strokeStyle = '#e8e4d8'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(sockBase.sx, sockBase.sy); ctx.lineTo(sockBase.sx, sockBase.sy - sh); ctx.stroke();
    ctx.fillStyle = '#ff7a2f';
    ctx.beginPath();
    ctx.moveTo(sockBase.sx, sockBase.sy - sh);
    ctx.lineTo(sockBase.sx + sh * 0.85, sockBase.sy - sh + 5);
    ctx.lineTo(sockBase.sx, sockBase.sy - sh + 11);
    ctx.closePath(); ctx.fill();
  }
  const label = corner(0, rw.width * 1.5);
  if (label && label.scale > 0.16) {
    ctx.font = '800 16px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(10,40,55,0.8)';
    ctx.fillText(`${f.sortie.to.toUpperCase()} GRASS STRIP`, label.sx + 1, label.sy + 1);
    ctx.fillStyle = '#fff7e0';
    ctx.fillText(`${f.sortie.to.toUpperCase()} GRASS STRIP`, label.sx, label.sy);
  }
}

function gateRing(ctx, gate, cam, kind, time) {
  const p = cam.project(gate.x, gate.y, gate.alt);
  if (!p || p.depth > 5200) return;
  const r = Math.max(5, gate.r * p.scale);
  const pulse = kind === 'next' ? 1 + Math.sin(time * 4) * 0.035 : 1;
  const colors = { next: '#ff8a1e', later: 'rgba(64,200,205,0.75)', done: 'rgba(110,220,130,0.5)' };
  ctx.save();
  if (kind === 'next') { ctx.shadowColor = '#ff8a1e'; ctx.shadowBlur = 22; }
  ctx.strokeStyle = colors[kind];
  ctx.lineWidth = Math.max(2.5, r * 0.085);
  ctx.beginPath(); ctx.arc(p.sx, p.sy, r * pulse, 0, Math.PI * 2); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = kind === 'next' ? '#ffd9a0' : 'rgba(255,255,255,0.35)';
  ctx.lineWidth = Math.max(1.2, r * 0.028);
  ctx.beginPath(); ctx.arc(p.sx, p.sy, r * pulse * 0.93, 0, Math.PI * 2); ctx.stroke();
  // Buoy lights around the ring.
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + time * (kind === 'next' ? 0.7 : 0.15);
    ctx.fillStyle = kind === 'next' ? '#fff1cf' : 'rgba(255,255,255,0.6)';
    ctx.beginPath();
    ctx.arc(p.sx + Math.cos(a) * r * pulse, p.sy + Math.sin(a) * r * pulse,
      Math.max(1.6, r * 0.035), 0, Math.PI * 2);
    ctx.fill();
  }
  if (kind === 'next' && r > 34) {
    ctx.font = `900 ${Math.min(30, r * 0.34)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    const labelY = Math.max(122, p.sy - r - 12);
    ctx.fillStyle = 'rgba(90,40,0,0.85)';
    ctx.fillText(`GATE ${gate.index + 1}`, p.sx + 2, labelY + 2);
    ctx.fillStyle = '#ffb13c';
    ctx.fillText(`GATE ${gate.index + 1}`, p.sx, labelY);
  }
  ctx.restore();
}

function stormWall(ctx, f, cam) {
  // Vesper: a towering wall of storm cloud on the left horizon. The
  // closer it gets (vesperNM small), the more of the sky it eats.
  const closeness = Math.max(0.12, Math.min(1, 1 - f.vesperNM / 13));
  const wallW = W * (0.16 + closeness * 0.42);
  const rnd = mulberry(99);
  for (let i = 0; i < 46; i++) {
    const x = (rnd() - 0.25) * wallW;
    const y = cam.horizon - rnd() * (120 + closeness * 190);
    const s = 0.9 + rnd() * 1.7 * (0.5 + closeness);
    drawCloud(ctx, x, y, s, true);
  }
  // Rain veil under the wall.
  const rain = ctx.createLinearGradient(0, cam.horizon - 60, 0, H);
  rain.addColorStop(0, 'rgba(70,90,115,0)');
  rain.addColorStop(1, `rgba(70,90,115,${0.18 + closeness * 0.3})`);
  ctx.fillStyle = rain;
  ctx.fillRect(0, cam.horizon - 60, wallW * 0.92, H - cam.horizon + 60);
  ctx.strokeStyle = 'rgba(200,225,245,0.4)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 60 * closeness; i++) {
    const x = rnd() * wallW * 0.9, y = cam.horizon + rnd() * (H - cam.horizon);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 7, y + 17); ctx.stroke();
  }
  // Lightning flicker deep in the wall.
  if (Math.sin(f.time * 1.7) > 0.93) {
    ctx.strokeStyle = 'rgba(255,246,190,0.95)'; ctx.lineWidth = 2.6;
    let lx = wallW * 0.42, ly = cam.horizon - 120;
    ctx.beginPath(); ctx.moveTo(lx, ly);
    for (let i = 0; i < 5; i++) { lx += (rnd() - 0.5) * 34; ly += 26; ctx.lineTo(lx, ly); }
    ctx.stroke();
  }
  ctx.font = '900 17px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(8,18,32,0.85)';
  ctx.fillText(`VESPER ${f.vesperNM.toFixed(1)} NM`, 15, cam.horizon - 148 - closeness * 60 + 1);
  ctx.fillStyle = '#cfe4ff';
  ctx.fillText(`VESPER ${f.vesperNM.toFixed(1)} NM`, 14, cam.horizon - 148 - closeness * 60);
}

function boatsAndBirds(ctx, f, cam) {
  const rnd = mulberry(31337);
  for (let i = 0; i < 7; i++) {
    const gx = rnd() * 13000 - 500, gy = (rnd() - 0.5) * 7000;
    const p = cam.project(gx, gy, 0);
    if (!p || p.scale < 0.03 || p.sy < cam.horizon + 4) continue;
    const s = Math.min(2.2, p.scale * 3);
    ctx.fillStyle = '#5d3a22';
    ctx.beginPath();
    ctx.moveTo(p.sx - 16 * s, p.sy); ctx.lineTo(p.sx + 16 * s, p.sy);
    ctx.lineTo(p.sx + 10 * s, p.sy + 6 * s); ctx.lineTo(p.sx - 10 * s, p.sy + 6 * s);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f6efdd';
    ctx.beginPath();
    ctx.moveTo(p.sx, p.sy - 30 * s); ctx.lineTo(p.sx, p.sy - 2 * s);
    ctx.lineTo(p.sx + 15 * s, p.sy - 2 * s); ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(20,45,65,0.8)'; ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    const bx = W * 0.55 + ((i * 173 + f.time * 22) % 520) - 120;
    const by = 74 + (i % 4) * 26 + Math.sin(f.time * 3 + i) * 4;
    const flap = Math.sin(f.time * 7 + i * 1.7) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 11, by - flap); ctx.quadraticCurveTo(bx - 4, by + 3, bx, by);
    ctx.quadraticCurveTo(bx + 4, by + 3, bx + 11, by - flap);
    ctx.stroke();
  }
}

export function drawWorld(ctx, f) {
  const cam = makeCamera(f);
  ctx.save();
  // Roll the whole world gently against the bank — the camera stays calm.
  ctx.translate(W / 2, H / 2);
  ctx.rotate(-f.bank * 0.34);
  ctx.translate(-W / 2, -H / 2);
  skyAndSea(ctx, f, cam);
  clouds(ctx, f, cam);
  const islands = [...f.course.islands]
    .map((isle) => ({ isle, d: Math.hypot(isle.x - f.x, isle.y - f.y) }))
    .sort((a, b) => b.d - a.d);
  for (const { isle } of islands) island(ctx, isle, cam, f.seed);
  runway(ctx, f, cam);
  boatsAndBirds(ctx, f, cam);
  const gates = f.course.gates
    .map((g, i) => ({ g, i, d: Math.hypot(g.x - f.x, g.y - f.y) }))
    .sort((a, b) => b.d - a.d);
  for (const { g, i } of gates) {
    gateRing(ctx, g, cam, i < f.gateIndex ? 'done' : i === f.gateIndex ? 'next' : 'later', f.time);
  }
  stormWall(ctx, f, cam);
  ctx.restore();
  return cam;
}
