// Thread the Storm — title, hangar (4 aircraft + 4 refits), briefing and
// debrief screens, plus the localStorage career. Buttons are registered
// into a shared list the main loop hit-tests for mouse and touch.
import { AIRCRAFT, REFITS, SORTIES } from './archipelago-data.js';
import { W, H } from './render-world.js';
import { drawPlane } from './render-plane-hud.js';

export const buttons = [];
export function button(ctx, x, y, w, h, label, action, opts = {}) {
  const { fill = '#ff8a1e', text = '#20140a', font = 17, disabled = false } = opts;
  ctx.fillStyle = disabled ? 'rgba(120,130,140,0.55)' : fill;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 9); ctx.fill();
  ctx.strokeStyle = 'rgba(10,30,45,0.55)'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.font = `900 ${font}px system-ui, sans-serif`; ctx.textAlign = 'center';
  ctx.fillStyle = disabled ? '#d7dee4' : text;
  ctx.fillText(label, x + w / 2, y + h / 2 + font * 0.36);
  if (!disabled) buttons.push({ x, y, w, h, action });
}

function backdrop(ctx, title, subtitle) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#274b63'); g.addColorStop(0.55, '#1f6a8c'); g.addColorStop(1, '#123a52');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // Storm wall silhouette eating the left edge, sun glow on the right.
  ctx.fillStyle = 'rgba(24,36,54,0.9)';
  for (let i = 0; i < 22; i++) {
    const x = (i * 67) % 300 - 60, y = 30 + ((i * 89) % 300);
    ctx.beginPath(); ctx.arc(x, y, 44 + (i % 4) * 15, 0, Math.PI * 2); ctx.fill();
  }
  const glow = ctx.createRadialGradient(W - 170, 92, 6, W - 170, 92, 220);
  glow.addColorStop(0, 'rgba(255,220,150,0.8)'); glow.addColorStop(1, 'rgba(255,220,150,0)');
  ctx.fillStyle = glow; ctx.fillRect(W - 400, 0, 400, 320);
  ctx.textAlign = 'center';
  ctx.font = '900 54px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(8,24,38,0.8)'; ctx.fillText(title, W / 2 + 3, 75);
  ctx.fillStyle = '#fff7e0'; ctx.fillText(title, W / 2, 72);
  ctx.font = '700 18px system-ui, sans-serif'; ctx.fillStyle = '#ffd76a';
  ctx.fillText(subtitle, W / 2, 104);
}

export function drawTitle(ctx, career, go) {
  buttons.length = 0;
  backdrop(ctx, 'THREAD THE STORM',
    'Every gate you thread pushes the typhoon back — miss one and it eats the runway');
  // Hero plane + gate ring composition.
  ctx.strokeStyle = '#ff8a1e'; ctx.lineWidth = 13;
  ctx.shadowColor = '#ff8a1e'; ctx.shadowBlur = 26;
  ctx.beginPath(); ctx.arc(W / 2, 252, 118, 0, Math.PI * 2); ctx.stroke();
  ctx.shadowBlur = 0;
  const fake = { plane: AIRCRAFT[career.aircraft], bank: 0.16, pitch: 0, throttle: 0.8,
    time: performance.now() / 1000, alt: 260, gustNow: 0 };
  drawPlane(ctx, fake, W / 2, 292, 0.92);
  ctx.font = '800 16.5px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#eaf6ff';
  ctx.fillText('12 sorties · 6 islands · 4 aircraft · one storm named Vesper · Mara Voss on the tower radio', W / 2, 402);
  ctx.font = '700 14px system-ui, sans-serif'; ctx.fillStyle = '#bfe0f2';
  ctx.fillText('← → or A/D bank · ↑ ↓ pitch · W/S throttle · mouse steers too · land the grass strip under 96 kt', W / 2, 426);
  const next = Math.min(career.unlockedSortie, 11);
  button(ctx, W / 2 - 330, 438, 300, 36, `▶ FLY SORTIE ${next + 1}: ${SORTIES[next].name.toUpperCase()}`, () => go('briefing'), { font: 15 });
  button(ctx, W / 2 + 30, 438, 300, 36, 'HANGAR — AIRCRAFT & REFITS', () => go('hangar'),
    { fill: '#ffd76a', font: 15 });
  if (career.totalScore > 0) {
    ctx.font = '800 14px system-ui, sans-serif'; ctx.fillStyle = '#ffd76a';
    ctx.fillText(`Career score ${career.totalScore.toLocaleString('en-US')} · ${career.landings} landings · best combo ×${career.bestCombo}`, W / 2, 128);
  }
}

export function drawHangar(ctx, career, go, save) {
  buttons.length = 0;
  backdrop(ctx, 'SABLE REACH HANGAR',
    `Career score ${career.totalScore.toLocaleString('en-US')} · spend it on refits · aircraft unlock as sorties fall`);
  AIRCRAFT.forEach((plane, i) => {
    const x = 36 + i * 312, y = 126, w = 292, h = 218;
    const unlocked = career.unlockedSortie >= plane.unlock;
    const selected = career.aircraft === i;
    ctx.fillStyle = selected ? 'rgba(255,177,60,0.92)' : 'rgba(10,34,52,0.78)';
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill();
    ctx.strokeStyle = selected ? '#fff2cf' : 'rgba(150,210,235,0.45)'; ctx.lineWidth = selected ? 3 : 1.5;
    ctx.stroke();
    const fake = { plane, bank: 0, pitch: 0, throttle: 0.4, time: performance.now() / 1000 + i, alt: 900, gustNow: 0 };
    ctx.save();
    ctx.beginPath(); ctx.rect(x + 4, y + 4, w - 8, 118); ctx.clip();
    if (!unlocked) ctx.globalAlpha = 0.45;
    drawPlane(ctx, fake, x + w / 2, y + 86, 0.62);
    ctx.restore();
    ctx.textAlign = 'center';
    ctx.font = '900 17px system-ui, sans-serif';
    ctx.fillStyle = selected ? '#20140a' : '#ffffff';
    ctx.fillText(plane.name, x + w / 2, y + 140);
    ctx.font = '700 12.5px system-ui, sans-serif';
    ctx.fillStyle = selected ? '#4a3418' : '#bfe0f2';
    const stats = `${Math.round(plane.cruise / 0.514)} kt · stall ${plane.stall} kt · ${plane.cargo} kg · ${plane.fuel} L`;
    ctx.fillText(stats, x + w / 2, y + 159);
    ctx.font = '700 11.5px system-ui, sans-serif';
    wrapText(ctx, plane.blurb, x + w / 2, y + 175, w - 30, 13.5);
    if (!unlocked) {
      ctx.font = '900 15px system-ui, sans-serif'; ctx.fillStyle = '#ffb13c';
      ctx.fillText(`🔒 UNLOCKS AT SORTIE ${plane.unlock + 1}`, x + w / 2, y + 204);
    } else if (!selected) {
      button(ctx, x + 66, y + 186, w - 132, 26, 'FLY THIS ONE', () => { career.aircraft = i; save(); }, { font: 13 });
    } else {
      ctx.font = '900 15px system-ui, sans-serif'; ctx.fillStyle = '#20140a';
      ctx.fillText('✓ YOUR AIRCRAFT', x + w / 2, y + 204);
    }
  });
  REFITS.forEach((refit, i) => {
    const x = 36 + i * 312, y = 356, w = 292, h = 74;
    const owned = career.refits.includes(refit.id);
    ctx.fillStyle = 'rgba(10,34,52,0.78)';
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(150,210,235,0.4)'; ctx.stroke();
    ctx.textAlign = 'left';
    ctx.font = '900 15px system-ui, sans-serif'; ctx.fillStyle = '#ffffff';
    ctx.fillText(refit.name, x + 14, y + 24);
    ctx.font = '700 12.5px system-ui, sans-serif'; ctx.fillStyle = '#bfe0f2';
    ctx.fillText(refit.desc, x + 14, y + 43);
    if (owned) {
      ctx.font = '900 13px system-ui, sans-serif'; ctx.fillStyle = '#37c978';
      ctx.fillText('✓ FITTED', x + 14, y + 63);
    } else {
      button(ctx, x + 14, y + 50, 150, 20, `BUY — ${refit.cost} PTS`, () => {
        if (career.totalScore >= refit.cost) {
          career.totalScore -= refit.cost; career.refits.push(refit.id); save();
        }
      }, { font: 11.5, disabled: career.totalScore < refit.cost });
    }
  });
  button(ctx, W / 2 - 150, 440, 300, 32, '← BACK TO THE FLIGHT LINE', () => go('title'), { font: 14 });
}

function wrapText(ctx, text, cx, y, maxW, lh) {
  const words = text.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    if (ctx.measureText(`${line} ${word}`).width > maxW && line) {
      ctx.fillText(line, cx, yy); line = word; yy += lh;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line) ctx.fillText(line, cx, yy);
}

export function drawBriefing(ctx, career, sortieIndex, go) {
  buttons.length = 0;
  const s = SORTIES[sortieIndex];
  backdrop(ctx, `SORTIE ${sortieIndex + 1} — ${s.name.toUpperCase()}`,
    `${s.from} → ${s.to} · the thread is yours to pull`);
  const rows = [
    ['CARGO', `${s.cargoName} — ${s.cargo} kg (heavy planes climb and turn slower)`],
    ['GATES', `${s.gates} orange thread-gates. Each one threaded shoves Vesper +0.55 NM back.`],
    ['VESPER', `Storm wall starts ${s.vesper} NM out and creeps closer every second. Misses feed it.`],
    ['WIND', `${s.wind} kt crosswind with gusts — crab into it, especially on final.`],
    ['DEADLINE', `${Math.floor(s.deadline / 60)}:${String(s.deadline % 60).padStart(2, '0')} before the light goes. Fuel is finite; throttle is thirst.`],
    ['LANDING', `Grass strip at ${s.to}. Touch down under 96 kt, aligned, gentle — or the fence collects you.`],
    ['AIRCRAFT', `${AIRCRAFT[career.aircraft].name}${career.refits.length ? ` · refits: ${career.refits.join(', ')}` : ''}`],
  ];
  ctx.textAlign = 'left';
  rows.forEach(([k, v], i) => {
    const y = 152 + i * 34;
    ctx.font = '900 15px system-ui, sans-serif'; ctx.fillStyle = '#ffb13c';
    ctx.fillText(k, 250, y);
    ctx.font = '700 15.5px system-ui, sans-serif'; ctx.fillStyle = '#eaf6ff';
    ctx.fillText(v, 370, y);
  });
  ctx.font = 'italic 700 15px system-ui, sans-serif'; ctx.fillStyle = '#ffe9b8'; ctx.textAlign = 'center';
  ctx.fillText('MARA (tower): “Thread every gate, pilot. Each one buys the Reach another hour.”', W / 2, 404);
  button(ctx, W / 2 - 320, 424, 300, 38, '▶ TAKE OFF', () => go('fly'), { font: 17 });
  button(ctx, W / 2 + 20, 424, 300, 38, 'HANGAR', () => go('hangar'), { fill: '#ffd76a', font: 15 });
}

export function drawDebrief(ctx, f, career, go) {
  buttons.length = 0;
  const won = f.state === 'landed';
  backdrop(ctx, won ? 'CARGO DELIVERED' : 'THE REACH KEEPS ITS OWN',
    won ? `Touchdown ${f.touchdownKt.toFixed(0)} kt at ${f.sortie.to} — Mara is already pouring tea`
      : f.lastEvent);
  const rows = [
    ['Gates threaded', `${f.gatesThreaded} / ${f.course.gates.length} (missed ${f.gatesMissed})`],
    ['Best combo', `×${f.bestCombo}`],
    ['Vesper held at', `${Math.max(0, f.vesperNM).toFixed(1)} NM from the runway`],
    ['Flight time', `${Math.floor(f.time / 60)}:${String(Math.floor(f.time % 60)).padStart(2, '0')} of ${Math.floor(f.sortie.deadline / 60)}:${String(f.sortie.deadline % 60).padStart(2, '0')}`],
    ['Fuel remaining', `${Math.max(0, Math.round(f.fuel))} L`],
    ['Sortie score', f.score.toLocaleString('en-US')],
    ['Career score', career.totalScore.toLocaleString('en-US')],
  ];
  rows.forEach(([k, v], i) => {
    const y = 158 + i * 33;
    ctx.textAlign = 'right'; ctx.font = '800 16px system-ui, sans-serif'; ctx.fillStyle = '#9fd4ee';
    ctx.fillText(k, W / 2 - 18, y);
    ctx.textAlign = 'left'; ctx.font = '900 17px system-ui, sans-serif'; ctx.fillStyle = '#ffffff';
    ctx.fillText(v, W / 2 + 18, y);
  });
  const next = Math.min(career.unlockedSortie, 11);
  button(ctx, W / 2 - 470, 424, 300, 38, won && f.sortieIndex < 11 ? `▶ SORTIE ${f.sortieIndex + 2}` : '▶ FLY IT AGAIN',
    () => go('briefing'), { font: 15 });
  button(ctx, W / 2 - 150, 424, 300, 38, 'HANGAR', () => go('hangar'), { fill: '#ffd76a', font: 15 });
  button(ctx, W / 2 + 170, 424, 300, 38, 'TITLE', () => go('title'), { fill: '#bfe0f2', font: 15 });
  void next;
}

const CAREER_KEY = 'thread-the-storm-career-v1';
export function loadCareer() {
  const fresh = { totalScore: 0, unlockedSortie: 0, aircraft: 0, refits: [], landings: 0, bestCombo: 0 };
  try {
    const raw = localStorage.getItem(CAREER_KEY);
    return raw ? { ...fresh, ...JSON.parse(raw) } : fresh;
  } catch { return fresh; }
}
export function saveCareer(career) {
  try { localStorage.setItem(CAREER_KEY, JSON.stringify(career)); } catch { /* private mode */ }
}
