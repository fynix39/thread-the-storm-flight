// hangar-screens.js — title, hangar (5 aircraft + 6 refits), briefing
// and debrief screens. Text is wrapped and measured inside its card:
// descriptions never run under buttons or off the frame.
import { AIRCRAFT, ISLANDS, REFITS, SORTIES } from './archipelago-data.js';
import { fitText, panel } from './render-plane-hud.js';

const F = (w, s) => `${w} ${s}px system-ui, sans-serif`;
function wrap(ctx, str, maxW) {
  const words = str.split(' '), lines = [];
  let line = '';
  for (const w of words) {
    if (ctx.measureText(line ? line + ' ' + w : w).width > maxW && line) { lines.push(line); line = w; }
    else line = line ? line + ' ' + w : w;
  }
  if (line) lines.push(line);
  return lines;
}
function drawWrapped(ctx, str, x, y, maxW, font, color, lh = 17, maxLines = 3) {
  ctx.font = font; ctx.textAlign = 'left'; ctx.fillStyle = color;
  wrap(ctx, str, maxW).slice(0, maxLines).forEach((l, i) => ctx.fillText(l, x, y + i * lh));
}
function backdrop(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, 480);
  g.addColorStop(0, '#123c58'); g.addColorStop(0.62, '#1d5f7a'); g.addColorStop(1, '#0b2c44');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, 480);
  // Hangar floor stripes + distant storm silhouette.
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let i = 0; i < 9; i++) ctx.fillRect(0, 392 + i * 11, 1280, 3);
  ctx.fillStyle = 'rgba(16,28,46,0.85)';
  for (let i = 0; i < 7; i++) {
    ctx.beginPath(); ctx.arc(90 + i * 62, 58 + Math.sin(i * 3 + t * 0.2) * 7, 58, 0, 7); ctx.fill();
  }
}

export function drawTitle(ctx, career, t) {
  backdrop(ctx, t);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166'; ctx.font = F(800, 17);
  ctx.fillText('THE SABLE REACH · 8 ISLANDS · ONE TYPHOON NAMED VESPER', 640, 92);
  ctx.fillStyle = '#ffffff'; ctx.font = F(900, 76);
  ctx.fillText('THREAD THE STORM', 640, 166);
  ctx.font = F(600, 21); ctx.fillStyle = '#cfeaf8';
  ctx.fillText('Every gate you thread pushes the typhoon back;', 640, 204);
  ctx.fillText('miss one and it eats the runway.', 640, 232);
  ctx.font = F(800, 19); ctx.fillStyle = '#ffb02e';
  ctx.fillText('36 SORTIES · 8 ISLANDS · 5 AIRCRAFT · 6 REFITS', 640, 272);
  panel(ctx, 340, 296, 600, 118);
  ctx.textAlign = 'left'; ctx.fillStyle = '#eaf6ff'; ctx.font = F(600, 16);
  const lines = [
    '← → / A D  bank (banking is turning)     ↑ ↓  pitch: trade speed for altitude',
    'W / S  throttle      Space  chop throttle      Mouse steers · touch drags',
    'Thread orange gates to shove Vesper back. Land the grass strip under 96 kt.',
    `Career: sortie ${Math.min(36, career.sortie + 1)}/36 · score ${career.score.toLocaleString('en-US')} · press ENTER to fly, H for hangar`,
  ];
  lines.forEach((l, i) => ctx.fillText(fitText(ctx, l, 564), 358, 326 + i * 24));
}

function drawPlaneCard(ctx, plane, x, y, w, unlocked, selected) {
  panel(ctx, x, y, w, 252, 14);
  if (selected) { ctx.strokeStyle = '#ffb02e'; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(x, y, w, 252, 14); ctx.stroke(); }
  // Side-profile silhouette in the aircraft colour.
  ctx.save(); ctx.translate(x + w / 2, y + 62);
  ctx.fillStyle = unlocked ? plane.color : '#5a6b78';
  ctx.beginPath();
  ctx.moveTo(-72, 14); ctx.quadraticCurveTo(-30, -4, 18, -8);
  ctx.quadraticCurveTo(66, -10, 78, 4); ctx.quadraticCurveTo(60, 16, 6, 18);
  ctx.lineTo(-58, 20); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-64, 12); ctx.lineTo(-84, -22); ctx.lineTo(-64, -24); ctx.lineTo(-44, 8); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-6, 14); ctx.lineTo(22, 40); ctx.lineTo(38, 40); ctx.lineTo(20, 12); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(190,233,255,0.95)';
  ctx.beginPath(); ctx.ellipse(34, -4, 17, 8, -0.12, 0, 7); ctx.fill();
  ctx.fillStyle = '#141c24';
  ctx.beginPath(); ctx.arc(30, 46, 8, 0, 7); ctx.arc(-46, 42, 6, 0, 7); ctx.fill();
  ctx.restore();
  drawWrapped(ctx, plane.name, x + 14, y + 126, w - 28, F(800, 16), '#ffffff', 19, 2);
  const stats = [
    `Cruise ${Math.round(plane.cruise * 1.94)} kt · stall ${plane.stall} kt`,
    `Fuel ${plane.fuel} L · cargo ${plane.cargo} kg`,
  ];
  stats.forEach((s, i) => {
    ctx.font = F(600, 13); ctx.textAlign = 'left'; ctx.fillStyle = '#9fd4ec';
    ctx.fillText(fitText(ctx, s, w - 28), x + 14, y + 168 + i * 18);
  });
  drawWrapped(ctx, unlocked ? plane.desc : `Unlocks at sortie ${plane.unlock + 1}. ${plane.desc}`,
    x + 14, y + 208, w - 28, F(600, 13), unlocked ? '#e6f2f8' : '#8fa5b3', 16, 2);
  ctx.font = F(800, 13); ctx.textAlign = 'center';
  ctx.fillStyle = selected ? '#ffb02e' : unlocked ? '#2fbf71' : '#7d93a3';
  ctx.fillText(selected ? '● SELECTED' : unlocked ? 'READY' : `🔒 SORTIE ${plane.unlock + 1}`, x + w / 2, y + 240);
}

export function drawHangar(ctx, career, t) {
  backdrop(ctx, t);
  ctx.textAlign = 'left'; ctx.fillStyle = '#ffffff'; ctx.font = F(900, 34);
  ctx.fillText('SABLE HANGAR — 5 AIRCRAFT, 6 REFITS', 28, 48);
  ctx.font = F(600, 16); ctx.fillStyle = '#ffd166';
  ctx.fillText(fitText(ctx,
    `Career score ${career.score.toLocaleString('en-US')} · sortie ${Math.min(36, career.sortie + 1)}/36 · gates threaded ${career.gates} · Mara Voss on tower, Old Benn on spanners`,
    1224), 28, 74);
  AIRCRAFT.forEach((plane, i) => {
    drawPlaneCard(ctx, plane, 24 + i * 250, 92, 234,
      career.sortie >= plane.unlock, career.aircraft === i);
  });
  // Refit strip: six compact chips, name + cost only (desc in briefing).
  REFITS.forEach((refit, i) => {
    const x = 24 + i * 208;
    panel(ctx, x, 362, 196, 62, 10);
    ctx.textAlign = 'left'; ctx.font = F(700, 13.5); ctx.fillStyle = '#ffffff';
    ctx.fillText(fitText(ctx, refit.name, 172), x + 12, 386);
    ctx.font = F(600, 12.5); ctx.fillStyle = career.refits.includes(refit.id) ? '#2fbf71' : '#ffd166';
    ctx.fillText(career.refits.includes(refit.id) ? 'FITTED' : `${refit.cost} pts · key ${i + 1}`, x + 12, 408);
  });
  ctx.textAlign = 'center'; ctx.font = F(600, 14.5); ctx.fillStyle = '#cfeaf8';
  ctx.fillText('← → choose aircraft · 1–6 buy refit · ENTER fly next sortie · ESC title', 640, 456);
}

export function drawBriefing(ctx, career, t) {
  backdrop(ctx, t);
  const sortie = SORTIES[Math.min(35, career.sortie)];
  panel(ctx, 290, 62, 700, 356, 16);
  ctx.textAlign = 'left'; ctx.fillStyle = '#ffd166'; ctx.font = F(800, 16);
  ctx.fillText(`SORTIE ${sortie.index + 1}/36 — ${sortie.leg.toUpperCase()}`, 330, 104);
  ctx.fillStyle = '#ffffff'; ctx.font = F(900, 34);
  ctx.fillText(fitText(ctx, sortie.title, 620), 330, 146);
  ctx.font = F(600, 18); ctx.fillStyle = '#eaf6ff';
  const rows = [
    `${ISLANDS[sortie.from].name} → ${ISLANDS[sortie.to].name} (${ISLANDS[sortie.to].strip})`,
    `Cargo: ${sortie.cargo}, ${sortie.cargoKg} kg`,
    `${sortie.gates} gates · crosswind ${sortie.windKt} kt gusting ${sortie.gustKt}`,
    `Vesper starts ${sortie.stormNm.toFixed(1)} NM out and creeps closer.`,
    'Each gate threaded pushes her back +0.8 NM. A miss keeps her ground.',
    `Land under 96 kt before the deadline. Aircraft: ${AIRCRAFT[career.aircraft].name}`,
  ];
  rows.forEach((r, i) => ctx.fillText(fitText(ctx, r, 620), 330, 192 + i * 32));
  ctx.fillStyle = '#ffb02e'; ctx.font = F(800, 19); ctx.textAlign = 'center';
  ctx.fillText('ENTER — TAKE OFF', 640, 402);
}

export function drawDebrief(ctx, st, career, t) {
  backdrop(ctx, t);
  panel(ctx, 340, 84, 600, 312, 16);
  const landed = st.phase === 'landed';
  ctx.textAlign = 'center';
  ctx.fillStyle = landed ? '#2fbf71' : '#ff6b5e'; ctx.font = F(900, 40);
  ctx.fillText(landed ? 'RUNWAY SAVED' : 'VESPER WINS THIS ONE', 640, 148);
  ctx.fillStyle = '#ffffff'; ctx.font = F(600, 19);
  const rows = [
    `Gates threaded ${st.gatesThreaded}/${st.route.gates.length} · missed ${st.gatesMissed}`,
    landed ? `Touchdown ${Math.round(st.touchdownKt)} kt on ${ISLANDS[st.sortie.to].strip}` : st.event,
    `Vesper held at ${st.stormNm.toFixed(1)} NM · score ${st.score.toLocaleString('en-US')}`,
    `Career: sortie ${Math.min(36, career.sortie + 1)}/36 · gates ${career.gates}`,
  ];
  rows.forEach((r, i) => ctx.fillText(fitText(ctx, r, 540), 640, 200 + i * 38));
  ctx.fillStyle = '#ffb02e'; ctx.font = F(800, 18);
  ctx.fillText(landed ? 'ENTER — NEXT SORTIE · H — HANGAR' : 'ENTER — FLY IT AGAIN · H — HANGAR', 640, 368);
}
