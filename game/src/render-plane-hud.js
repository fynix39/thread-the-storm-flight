// Thread the Storm — the aircraft (rear three-quarter, instruments lit)
// and the HUD: altitude, speed, heading, Vesper gauge, Mara on the radio.
import { KT } from './flight-model.js';
import { W, H } from './render-world.js';
import { RADIO } from './archipelago-data.js';

export function drawPlane(ctx, f, cx = W / 2, cy = 336, scale = 1) {
  const plane = f.plane;
  // Shadow racing over the sea below.
  ctx.fillStyle = 'rgba(6,30,45,0.30)';
  ctx.beginPath();
  ctx.ellipse(cx + 26, Math.min(H - 26, cy + 96 + f.alt * 0.08), 118 * scale, 13 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(f.bank * 0.52);
  ctx.scale(scale, scale);
  const bob = Math.sin(f.time * 6.3) * 1.6 + (f.gustNow || 0) * 3;
  ctx.translate(0, bob);

  // Main wing with dihedral, ailerons deflected against the bank.
  const wing = (side) => {
    ctx.fillStyle = plane.color;
    ctx.beginPath();
    ctx.moveTo(side * 14, -34);
    ctx.lineTo(side * 168, -52 + (side * f.bank * -26));
    ctx.lineTo(side * 172, -38 + (side * f.bank * -26));
    ctx.lineTo(side * 16, -16);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = plane.trim;
    ctx.beginPath();
    ctx.moveTo(side * 118, -46 + (side * f.bank * -18));
    ctx.lineTo(side * 168, -52 + (side * f.bank * -26));
    ctx.lineTo(side * 172, -38 + (side * f.bank * -26));
    ctx.lineTo(side * 120, -33 + (side * f.bank * -18));
    ctx.closePath(); ctx.fill();
  };
  wing(-1); wing(1);
  // Registration painted on the right wing.
  ctx.save();
  ctx.translate(86, -38); ctx.rotate(-0.06);
  ctx.font = '900 17px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(20,30,40,0.85)';
  ctx.fillText('SABLE-7', 0, 0);
  ctx.restore();
  // Struts.
  ctx.strokeStyle = plane.trim; ctx.lineWidth = 4;
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(side * 16, 6); ctx.lineTo(side * 92, -34); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(side * 16, 14); ctx.lineTo(side * 92, -30); ctx.stroke();
  }
  // Fuselage, tapering to the tail.
  const body = ctx.createLinearGradient(-30, 0, 30, 0);
  body.addColorStop(0, plane.trim); body.addColorStop(0.35, plane.color);
  body.addColorStop(0.62, '#ffffff'); body.addColorStop(1, plane.color);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-17, -58); ctx.quadraticCurveTo(-30, -6, -19, 44);
  ctx.quadraticCurveTo(-9, 66, 0, 68);
  ctx.quadraticCurveTo(9, 66, 19, 44);
  ctx.quadraticCurveTo(30, -6, 17, -58);
  ctx.quadraticCurveTo(0, -70, -17, -58);
  ctx.closePath(); ctx.fill();
  // Cabin glass with lit instrument glow inside.
  ctx.fillStyle = '#17384a';
  ctx.beginPath(); ctx.ellipse(0, -40, 16, 15, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(140,230,255,0.75)';
  ctx.beginPath(); ctx.ellipse(-5, -45, 7, 5, -0.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd76a';
  for (const [ix, iy] of [[-7, -31], [0, -29], [7, -31]]) {
    ctx.beginPath(); ctx.arc(ix, iy, 2.1, 0, Math.PI * 2); ctx.fill();
  }
  // Cargo crate strapped behind the cabin — the reason for the flight.
  ctx.fillStyle = '#9a6a38'; ctx.fillRect(-15, -14, 30, 24);
  ctx.strokeStyle = '#6e4a22'; ctx.lineWidth = 2.4; ctx.strokeRect(-15, -14, 30, 24);
  ctx.beginPath(); ctx.moveTo(-15, -2); ctx.lineTo(15, -2); ctx.stroke();
  ctx.fillStyle = '#f6efdd'; ctx.font = '800 8.5px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('MAIL', 0, 6);
  // Tail fin + stabiliser.
  ctx.fillStyle = plane.trim;
  ctx.beginPath();
  ctx.moveTo(-4, 34); ctx.lineTo(-4, 2); ctx.quadraticCurveTo(10, 8, 12, 30);
  ctx.lineTo(10, 52); ctx.closePath(); ctx.fill();
  ctx.fillStyle = plane.color;
  ctx.beginPath();
  ctx.moveTo(-58, 52); ctx.lineTo(58, 52); ctx.lineTo(50, 63); ctx.lineTo(-50, 63);
  ctx.closePath(); ctx.fill();
  // Fixed gear + tundra tyres.
  ctx.strokeStyle = '#2b2f33'; ctx.lineWidth = 4.4;
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(side * 13, 34); ctx.lineTo(side * 27, 58); ctx.stroke();
    ctx.fillStyle = '#1d2126';
    ctx.beginPath(); ctx.ellipse(side * 29, 64, 8.5, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c9ced4';
    ctx.beginPath(); ctx.arc(side * 29, 64, 3.4, 0, Math.PI * 2); ctx.fill();
  }
  // Prop blur disc ahead of the nose + exhaust puffs.
  ctx.fillStyle = 'rgba(240,246,250,0.20)';
  ctx.beginPath(); ctx.ellipse(0, -64, 47, 12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(240,246,250,0.45)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(0, -64, 47, 12, 0, 0, Math.PI * 2); ctx.stroke();
  if (f.throttle > 0.55) {
    ctx.fillStyle = 'rgba(235,240,244,0.35)';
    for (let i = 0; i < 3; i++) {
      const puff = (f.time * 2.2 + i / 3) % 1;
      ctx.beginPath();
      ctx.arc(16 + puff * 12, 30 + puff * 34, 3 + puff * 7, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Nav lights: red left, green right, strobing tail.
  const blink = Math.sin(f.time * 7) > 0.55;
  ctx.fillStyle = '#ff4444'; ctx.beginPath(); ctx.arc(-170, -44, 4.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#37e08b'; ctx.beginPath(); ctx.arc(170, -44, 4.4, 0, Math.PI * 2); ctx.fill();
  if (blink) { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 60, 4, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(8,26,40,0.86)';
  ctx.strokeStyle = 'rgba(150,210,235,0.5)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 9); ctx.fill(); ctx.stroke();
}

function headingRibbon(ctx, f) {
  const cx = W / 2, y = 14, w = 380;
  panel(ctx, cx - w / 2, y, w, 40);
  const deg = ((f.heading * 180) / Math.PI % 360 + 360) % 360;
  ctx.save();
  ctx.beginPath(); ctx.rect(cx - w / 2 + 4, y + 3, w - 8, 34); ctx.clip();
  ctx.font = '800 15px system-ui, sans-serif'; ctx.textAlign = 'center';
  for (let d = -60; d <= 60; d += 10) {
    const hd = ((Math.round(deg / 10) * 10 + d) % 360 + 360) % 360;
    const x = cx + (d - (deg % 10)) * 3.1;
    if (hd % 30 !== 0) { ctx.fillStyle = '#9fd4ee'; ctx.fillRect(x - 1, y + 29, 2, 7); continue; }
    const label = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[hd]
      || String(hd / 10).padStart(2, '0');
    ctx.fillStyle = hd % 90 === 0 ? '#ffd76a' : '#cfe9f7';
    ctx.fillText(label, x, y + 27);
    ctx.fillRect(x - 1, y + 31, 2, 6);
  }
  ctx.restore();
  ctx.fillStyle = '#ffb13c';
  ctx.beginPath(); ctx.moveTo(cx - 7, y + 2); ctx.lineTo(cx + 7, y + 2); ctx.lineTo(cx, y + 12);
  ctx.closePath(); ctx.fill();
  ctx.font = '900 15px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`HDG ${String(Math.round(deg)).padStart(3, '0')}°`, cx + w / 2 + 12, y + 27);
}

function gauge(ctx, x, y, label, value, unit, sub, danger) {
  panel(ctx, x, y, 148, 86);
  ctx.textAlign = 'left';
  ctx.font = '800 13px system-ui, sans-serif'; ctx.fillStyle = '#9fd4ee';
  ctx.fillText(label, x + 12, y + 21);
  ctx.font = '900 37px system-ui, sans-serif';
  ctx.fillStyle = danger ? '#ff6a5e' : '#ffffff';
  ctx.fillText(value, x + 11, y + 59);
  const vw = ctx.measureText(value).width;
  ctx.font = '800 15px system-ui, sans-serif'; ctx.fillStyle = '#ffd76a';
  ctx.fillText(unit, x + 16 + vw, y + 59);
  ctx.font = '700 12.5px system-ui, sans-serif'; ctx.fillStyle = '#cfe9f7';
  ctx.fillText(sub, x + 12, y + 78);
}

function bar(ctx, x, y, w, frac, color, label, valueText) {
  ctx.font = '800 12px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillStyle = '#cfe9f7'; ctx.fillText(label, x, y - 4);
  ctx.textAlign = 'right'; ctx.fillStyle = '#ffffff'; ctx.fillText(valueText, x + w, y - 4);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath(); ctx.roundRect(x, y, w, 11, 5); ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.roundRect(x, y, Math.max(6, w * Math.max(0, Math.min(1, frac))), 11, 5); ctx.fill();
}

export function drawHUD(ctx, f, career) {
  const altFt = Math.max(0, Math.round(f.alt * 3.281));
  const spdKt = Math.round(f.speed / KT);
  const stalled = f.speed < f.stallSpeed + 2;
  const remain = Math.max(0, f.sortie.deadline - f.time);
  const mm = Math.floor(remain / 60), ss = String(Math.floor(remain % 60)).padStart(2, '0');

  // Top-left: sortie identity + route. Top-right: score + deadline.
  panel(ctx, 14, 12, 372, 62);
  ctx.textAlign = 'left';
  ctx.font = '900 20px system-ui, sans-serif'; ctx.fillStyle = '#ffffff';
  ctx.fillText(`SORTIE ${f.sortieIndex + 1}/12 — ${f.sortie.name.toUpperCase()}`, 26, 38);
  ctx.font = '700 13.5px system-ui, sans-serif'; ctx.fillStyle = '#ffd76a';
  ctx.fillText(`${f.sortie.from} → ${f.sortie.to} · cargo: ${f.sortie.cargoName} (${f.cargoKg} kg)`, 26, 59);

  panel(ctx, W - 300, 12, 286, 62);
  ctx.textAlign = 'right';
  ctx.font = '900 24px system-ui, sans-serif'; ctx.fillStyle = '#ffffff';
  ctx.fillText(`SCORE ${f.score.toLocaleString('en-US')}`, W - 26, 40);
  ctx.font = '800 14px system-ui, sans-serif';
  ctx.fillStyle = remain < 20 ? '#ff6a5e' : '#9fd4ee';
  ctx.fillText(`DEADLINE ${mm}:${ss} · COMBO ×${f.combo}`, W - 26, 61);

  headingRibbon(ctx, f);

  // Gate progress pips under the ribbon.
  const total = f.course.gates.length;
  const pipW = 26, x0 = W / 2 - (total * pipW) / 2;
  for (let i = 0; i < total; i++) {
    ctx.beginPath();
    ctx.arc(x0 + i * pipW + 10, 70, 8.5, 0, Math.PI * 2);
    ctx.fillStyle = i < f.gateIndex
      ? (i < f.gatesThreaded + f.gatesMissed && f.gatesMissed > 0 && i >= f.gatesThreaded ? '#8a4a42' : '#37c978')
      : i === f.gateIndex ? '#ff8a1e' : 'rgba(255,255,255,0.28)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(8,26,40,0.8)'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.font = '900 10px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = '#10222f'; ctx.fillText(String(i + 1), x0 + i * pipW + 10, 73.5);
  }
  ctx.font = '800 13px system-ui, sans-serif'; ctx.fillStyle = '#ffffff'; ctx.textAlign = 'left';
  ctx.fillText(f.onFinal ? 'FINAL — LAND < 96 KT' : `GATES ${f.gatesThreaded}/${total} THREADED`,
    x0 + total * pipW + 8, 75);

  gauge(ctx, 14, 150, 'ALTITUDE', String(altFt), 'FT',
    `${f.vspeed >= 0 ? '▲' : '▼'} ${Math.abs(Math.round(f.vspeed * 197))} FT/MIN`, f.alt < 45 && !f.onFinal);
  gauge(ctx, W - 162, 150, 'AIRSPEED', String(spdKt), 'KT',
    stalled ? '⚠ STALL — NOSE DOWN' : f.onFinal ? 'LAND BELOW 96 KT' : `STALL ${Math.round(f.stallSpeed / KT)} KT`,
    stalled || (f.onFinal && spdKt >= 96));

  // Bottom-left: throttle, fuel, wind.
  panel(ctx, 14, H - 108, 232, 94);
  bar(ctx, 26, H - 78, 208, f.throttle, '#ffb13c', 'THROTTLE', `${Math.round(f.throttle * 100)}%`);
  bar(ctx, 26, H - 48, 208, f.fuel / f.fuelMax, f.fuel / f.fuelMax < 0.22 ? '#ff6a5e' : '#37c978',
    'FUEL', `${Math.round(f.fuel)} L`);
  ctx.font = '700 12.5px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#cfe9f7';
  ctx.fillText(`CROSSWIND ${f.windKt} KT${Math.abs(f.gustNow || 0) > 0.45 ? ' · GUSTING' : ''} · ${f.plane.name}`, 26, H - 22);

  // Bottom-right: Vesper gauge — the heart of the game.
  panel(ctx, W - 262, H - 108, 248, 94);
  const vesperFrac = Math.max(0, Math.min(1, f.vesperNM / 13));
  bar(ctx, W - 250, H - 78, 224, vesperFrac, f.vesperNM < 4 ? '#ff4444' : f.vesperNM < 7 ? '#ff8a1e' : '#7ab8e8',
    'VESPER STORM WALL', `${f.vesperNM.toFixed(1)} NM`);
  ctx.font = '700 12.5px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#cfe9f7';
  ctx.fillText('Thread a gate → push Vesper back', W - 250, H - 48);
  ctx.fillText('Miss a gate → Vesper keeps the ground', W - 250, H - 29);
  void career;

  // Event banner (never over the aircraft: it sits high, plane sits low).
  if (f.time - f.eventTime < 3.4 && f.lastEvent) {
    ctx.font = '900 23px system-ui, sans-serif'; ctx.textAlign = 'center';
    const w = ctx.measureText(f.lastEvent).width + 44;
    panel(ctx, W / 2 - w / 2, 88, w, 40);
    ctx.fillStyle = f.lastEvent.includes('MISSED') ? '#ff8a7a' : '#a7f0bc';
    ctx.fillText(f.lastEvent, W / 2, 116);
  }

  // Mara on the radio, bottom centre.
  const lines = RADIO[f.radioKey] || RADIO.gate;
  const line = lines[Math.floor(f.radioTime) % lines.length];
  if (f.time - f.radioTime < 7) {
    ctx.font = '700 14.5px system-ui, sans-serif'; ctx.textAlign = 'center';
    const w = Math.min(760, ctx.measureText(line).width + 40);
    panel(ctx, W / 2 - w / 2, H - 52, w, 36);
    ctx.fillStyle = '#ffe9b8';
    ctx.fillText(line, W / 2, H - 29);
  }
}
