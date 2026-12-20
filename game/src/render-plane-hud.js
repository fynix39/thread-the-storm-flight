// render-plane-hud.js — the aircraft (big, detailed, chase 3/4 view)
// and the instrument HUD. Every panel is inset from the frame edge and
// every string is measured to fit: no clipped text, ever.
import { ISLANDS } from './archipelago-data.js';
import { KT } from './flight-model.js';

export function panel(ctx, x, y, w, h, r = 12) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = 'rgba(9,34,50,0.88)'; ctx.fill();
  ctx.strokeStyle = 'rgba(140,210,235,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
}
export function fitText(ctx, text, maxW) {
  if (ctx.measureText(text).width <= maxW) return text;
  let t = text;
  while (t.length > 4 && ctx.measureText(t + '…').width > maxW) t = t.slice(0, -1);
  return t + '…';
}
function text(ctx, str, x, y, font, color, align = 'left', maxW = 9999) {
  ctx.font = font; ctx.textAlign = align; ctx.fillStyle = color;
  ctx.fillText(fitText(ctx, str, maxW), x, y);
}
const F = (w, s) => `${w} ${s}px system-ui, sans-serif`;

export function drawAircraft(ctx, st, t) {
  const cx = 640, cy = 346;
  const bob = Math.sin(t * 2.1) * 3;
  ctx.save();
  ctx.translate(cx, cy + bob);
  ctx.rotate(st.bank * 0.85); ctx.scale(0.92, 0.92);
  const c = st.plane.color;
  // Soft shadow blob far below (reads as altitude).
  ctx.fillStyle = 'rgba(4,30,48,0.30)';
  ctx.beginPath(); ctx.ellipse(0, 96, 150, 17, 0, 0, 7); ctx.fill();
  // Tailplane + fin behind the fuselage.
  ctx.fillStyle = shade(c, -28);
  ctx.beginPath();
  ctx.moveTo(-118, 34); ctx.lineTo(-30, 16); ctx.lineTo(30, 16); ctx.lineTo(118, 34);
  ctx.lineTo(96, 48); ctx.lineTo(-96, 48); ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-9, 22); ctx.lineTo(0, -44); ctx.lineTo(15, 20); ctx.closePath();
  ctx.fillStyle = shade(c, -8); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.font = F(800, 13); ctx.textAlign = 'center';
  ctx.fillText('SABLE', 2, -8);
  // Main wing with dihedral, aileron lines, nav lights.
  const wing = (side) => {
    ctx.beginPath();
    ctx.moveTo(side * 26, -6);
    ctx.lineTo(side * 218, -34);
    ctx.lineTo(side * 226, -16);
    ctx.lineTo(side * 34, 22);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, -40, 0, 26);
    g.addColorStop(0, shade(c, 26)); g.addColorStop(1, shade(c, -22));
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(side * 120, -20); ctx.lineTo(side * 126, 4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(side * 176, -27); ctx.lineTo(side * 182, -6); ctx.stroke();
    // White tip stripe + nav light.
    ctx.fillStyle = '#f4f6f8';
    ctx.beginPath();
    ctx.moveTo(side * 196, -31); ctx.lineTo(side * 218, -34); ctx.lineTo(side * 226, -16); ctx.lineTo(side * 202, -12);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = side < 0 ? '#ff3b30' : '#2ee66b';
    ctx.beginPath(); ctx.arc(side * 222, -22, 6, 0, 7); ctx.fill();
  };
  wing(-1); wing(1);
  // Fuselage: tapered body, spine highlight, cargo pod, registration.
  const body = ctx.createLinearGradient(-34, 0, 34, 0);
  body.addColorStop(0, shade(c, -34)); body.addColorStop(0.42, shade(c, 30));
  body.addColorStop(0.62, c); body.addColorStop(1, shade(c, -38));
  ctx.beginPath();
  ctx.moveTo(0, -78);
  ctx.bezierCurveTo(30, -66, 38, -22, 34, 26);
  ctx.bezierCurveTo(31, 58, 16, 76, 0, 78);
  ctx.bezierCurveTo(-16, 76, -31, 58, -34, 26);
  ctx.bezierCurveTo(-38, -22, -30, -66, 0, -78);
  ctx.closePath(); ctx.fillStyle = body; ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 2; ctx.stroke();
  // Canopy glass with sky reflection + pilot silhouette.
  const glass = ctx.createLinearGradient(0, -72, 0, -18);
  glass.addColorStop(0, '#bfe9ff'); glass.addColorStop(0.5, '#2c6d96'); glass.addColorStop(1, '#123c58');
  ctx.beginPath(); ctx.ellipse(0, -44, 21, 30, 0, 0, 7); ctx.fillStyle = glass; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = 'rgba(10,24,36,0.85)';
  ctx.beginPath(); ctx.arc(0, -38, 9, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, -22, 13, 9, 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath(); ctx.ellipse(-8, -58, 6, 13, -0.4, 0, 7); ctx.fill();
  // Cargo pod + lettering, exhaust, antenna, beacon.
  ctx.fillStyle = 'rgba(12,30,44,0.92)';
  ctx.beginPath(); ctx.roundRect(-19, 12, 38, 30, 7); ctx.fill();
  ctx.fillStyle = '#ffd166'; ctx.font = F(800, 12); ctx.textAlign = 'center';
  ctx.fillText('MAIL', 0, 31);
  text(ctx, st.plane.name.split(' ')[0].toUpperCase(), 0, 64, F(800, 13), 'rgba(255,255,255,0.92)', 'center', 90);
  ctx.strokeStyle = 'rgba(20,30,40,0.8)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(0, -30); ctx.stroke();
  if (Math.sin(t * 6) > 0.4) { ctx.fillStyle = '#ff5147'; ctx.beginPath(); ctx.arc(0, 52, 4.5, 0, 7); ctx.fill(); }
  // Gear legs + wheels.
  ctx.strokeStyle = '#22303c'; ctx.lineWidth = 5;
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(side * 20, 44); ctx.lineTo(side * 44, 74); ctx.stroke();
    ctx.fillStyle = '#141c24';
    ctx.beginPath(); ctx.ellipse(side * 46, 82, 11, 15, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#c8d2da'; ctx.beginPath(); ctx.arc(side * 46, 82, 4.5, 0, 7); ctx.fill();
  }
  // Propeller blur disc at the nose (top of frame side).
  ctx.fillStyle = 'rgba(230,242,250,0.20)';
  ctx.beginPath(); ctx.ellipse(0, -80, 62, 10, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(240,248,252,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(0, -80, 62, 10, 0, 0, 7); ctx.stroke();
  ctx.restore();
  if (st.stall) {
    panel(ctx, 520, 120, 240, 40);
    text(ctx, '⚠ STALL — NOSE DOWN', 640, 147, F(800, 19), '#ff6b5e', 'center', 220);
  }
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (n & 255) + amt));
  return `rgb(${r},${g},${b})`;
}

export function fmtClock(sec) {
  const s = Math.max(0, Math.ceil(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function drawHud(ctx, st) {
  const sortie = st.sortie;
  const from = ISLANDS[sortie.from].name, to = ISLANDS[sortie.to].name;
  // Top-left: sortie identity + route + cargo.
  panel(ctx, 14, 12, 424, 62);
  text(ctx, `SORTIE ${sortie.index + 1}/36 — ${sortie.chapter.toUpperCase()}`, 28, 38, F(800, 17.5), '#ffffff', 'left', 398);
  text(ctx, `${from} → ${to} · ${sortie.cargo}`, 28, 62, F(600, 14), '#ffd166', 'left', 398);
  // Top-centre: heading ribbon, clipped inside its panel.
  panel(ctx, 452, 12, 376, 44);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(458, 16, 364, 36, 8); ctx.clip();
  const hdgDeg = ((st.heading * 180 / Math.PI) % 360 + 360) % 360;
  for (let d = -60; d <= 60; d += 10) {
    const deg = Math.round((hdgDeg + d) / 10) * 10;
    const x = 640 + (deg - hdgDeg) * 5.6;
    if (x < 462 || x > 818) continue;
    ctx.strokeStyle = 'rgba(200,230,245,0.7)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, 44); ctx.lineTo(x, deg % 30 === 0 ? 34 : 39); ctx.stroke();
    if (deg % 30 === 0) {
      const label = deg % 360 === 0 ? 'N' : deg % 360 === 90 ? 'E' : deg % 360 === 180 ? 'S'
        : deg % 360 === 270 ? 'W' : String(((deg % 360) + 360) % 360 / 10).padStart(2, '0');
      text(ctx, label, x, 30, F(800, 15), label === 'N' ? '#ffd166' : '#d9eef8', 'center', 40);
    }
  }
  ctx.restore();
  ctx.fillStyle = '#ffb02e';
  ctx.beginPath(); ctx.moveTo(632, 14); ctx.lineTo(648, 14); ctx.lineTo(640, 26); ctx.closePath(); ctx.fill();
  text(ctx, `HDG ${String(Math.round(hdgDeg)).padStart(3, '0')}°`, 640, 74, F(800, 14), '#ffffff', 'center', 120);
  // Gate pips under the ribbon.
  const total = st.route.gates.length;
  const pipW = 26, startX = 640 - (total * pipW) / 2;
  for (let i = 0; i < total; i++) {
    const x = startX + i * pipW + 11;
    ctx.beginPath(); ctx.arc(x, 94, 10, 0, 7);
    ctx.fillStyle = i < st.gateIndex ? (i < st.gatesThreaded + st.gatesMissed && st.combo >= 0 ? '#2fbf71' : '#2fbf71')
      : i === st.gateIndex ? '#ff7a2f' : 'rgba(16,52,72,0.9)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.5; ctx.stroke();
    text(ctx, String(i + 1), x, 98, F(800, 11), '#ffffff', 'center', 18);
  }
  // Top-right: score, deadline, combo.
  panel(ctx, 894, 12, 372, 62);
  text(ctx, `SCORE ${st.score.toLocaleString('en-US')}`, 1252, 38, F(800, 21), '#ffffff', 'right', 346);
  const dlColor = st.deadline < 30 ? '#ff6b5e' : '#8fd8ff';
  text(ctx, `DEADLINE ${fmtClock(st.deadline)} · COMBO ×${Math.max(1, st.combo)}`, 1252, 62, F(700, 15), dlColor, 'right', 346);
  // Event banner: the live mechanic, centre frame.
  if (st.event && st.time - st.eventT < 4.5) {
    ctx.font = F(800, 20);
    const w = Math.min(760, ctx.measureText(st.event).width + 44);
    panel(ctx, 640 - w / 2, 388, w, 40);
    text(ctx, st.event, 640, 415, F(800, 19), '#a7f3c9', 'center', w - 30);
  }
  // Left: altitude. Right: airspeed. Lit instruments, big numerals.
  panel(ctx, 14, 168, 168, 92);
  text(ctx, 'ALTITUDE', 28, 192, F(700, 13), '#8fd8ff', 'left', 140);
  text(ctx, `${Math.round(st.altFt).toLocaleString('en-US')} FT`, 28, 228, F(800, 30), '#ffffff', 'left', 142);
  const vsi = Math.round(st.vsiFpm || 0);
  text(ctx, `${vsi >= 0 ? '▲' : '▼'} ${Math.abs(vsi).toLocaleString('en-US')} FT/MIN`, 28, 250, F(600, 13), '#bfe3f5', 'left', 142);
  panel(ctx, 1098, 168, 168, 92);
  text(ctx, 'AIRSPEED', 1112, 192, F(700, 13), '#8fd8ff', 'left', 140);
  text(ctx, `${Math.round(st.speed * KT)} KT`, 1112, 228, F(800, 30), st.stall ? '#ff6b5e' : '#ffffff', 'left', 142);
  text(ctx, `STALL ${Math.round(st.plane.stall + sortie.cargoKg / 90)} KT`, 1112, 250, F(600, 13), '#bfe3f5', 'left', 142);
  // Bottom-left: throttle, fuel, wind — short lines that fit.
  panel(ctx, 14, 384, 252, 84);
  text(ctx, 'THROTTLE', 28, 406, F(700, 12), '#8fd8ff', 'left', 120);
  text(ctx, `${Math.round(st.throttle * 100)}%`, 252, 406, F(700, 13), '#ffffff', 'right', 60);
  bar(ctx, 28, 412, 224, 9, st.throttle, '#ffb02e');
  text(ctx, 'FUEL', 28, 442, F(700, 12), '#8fd8ff', 'left', 80);
  text(ctx, `${Math.round(st.fuel)} L`, 252, 442, F(700, 13), '#ffffff', 'right', 70);
  bar(ctx, 28, 448, 224, 9, st.fuel / st.plane.fuel, '#2fbf71');
  // Bottom-right: Vesper gauge.
  panel(ctx, 1014, 384, 252, 84);
  text(ctx, 'VESPER STORM WALL', 1028, 406, F(700, 12), '#ffb3a7', 'left', 150);
  text(ctx, `${st.stormNm.toFixed(1)} NM`, 1252, 406, F(800, 15), '#ffffff', 'right', 80);
  bar(ctx, 1028, 412, 224, 10, Math.min(1, st.stormNm / 16), st.stormNm < 6 ? '#ff5147' : '#5ec8e6');
  text(ctx, 'Thread a gate → push her back', 1028, 442, F(600, 13), '#d9eef8', 'left', 226);
  text(ctx, 'Miss → she keeps the ground', 1028, 460, F(600, 13), '#d9eef8', 'left', 226);
  // Wind + aircraft strip above bottom panels.
  text(ctx, `CROSSWIND ${sortie.windKt} KT · GUST ${sortie.gustKt} · ${st.plane.name.split(' ')[0]}`, 14, 376, F(700, 13), 'rgba(255,255,255,0.95)', 'left', 520);
  // Radio line, bottom centre, measured to fit.
  if (st.radio && st.time - st.radioT < 6) {
    const line = `${st.radioWho.toUpperCase()}: ${st.radio}`;
    ctx.font = F(600, 15);
    const w = Math.min(700, ctx.measureText(line).width + 36);
    panel(ctx, 640 - w / 2, 430, w, 38);
    text(ctx, line, 640, 455, F(600, 15), '#ffe9b8', 'center', w - 24);
  }
}

function bar(ctx, x, y, w, h, frac, color) {
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.roundRect(x, y, Math.max(h, w * Math.max(0, Math.min(1, frac))), h, h / 2); ctx.fill();
}
