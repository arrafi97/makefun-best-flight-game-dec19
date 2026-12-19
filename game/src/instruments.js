// Lit instrument panel + HUD. The panel is a flown cockpit, not a menu:
// airspeed, attitude, altimeter, compass and vertical speed are real
// gauges with needles; the HUD repeats ALT / SPD / HDG big and readable.
import { W, H, clamp, headingDeg, DEG } from './config.js';
import { ISLANDS } from './world.js';

const AMBER = '#ffb35c', CREAM = '#fff1d6', GREEN = '#7dffb0', RED = '#ff6a5e';

function gauge(ctx, x, y, r, label, draw) {
  ctx.fillStyle = '#14121f'; ctx.beginPath(); ctx.arc(x, y, r + 5, 0, 7); ctx.fill();
  ctx.strokeStyle = '#8a7a5c'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(x, y, r + 4, 0, 7); ctx.stroke();
  const face = ctx.createRadialGradient(x, y - r * 0.4, 4, x, y, r);
  face.addColorStop(0, '#2c2c40'); face.addColorStop(1, '#101018');
  ctx.fillStyle = face; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  draw();
  ctx.fillStyle = AMBER; ctx.font = `bold ${Math.max(9, r * 0.26)}px system-ui`; ctx.textAlign = 'center';
  ctx.fillText(label, x, y + r * 0.72);
  ctx.fillStyle = 'rgba(255,255,255,.16)';
  ctx.beginPath(); ctx.ellipse(x - r * 0.36, y - r * 0.48, r * 0.34, r * 0.16, -0.6, 0, 7); ctx.fill();
}

function needle(ctx, x, y, r, angle, colour = CREAM) {
  ctx.strokeStyle = colour; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - Math.cos(angle) * r * 0.18, y - Math.sin(angle) * r * 0.18);
  ctx.lineTo(x + Math.cos(angle) * r * 0.82, y + Math.sin(angle) * r * 0.82); ctx.stroke();
  ctx.fillStyle = AMBER; ctx.beginPath(); ctx.arc(x, y, 4.4, 0, 7); ctx.fill();
}

function ticks(ctx, x, y, r, count, a0, a1, labels) {
  ctx.fillStyle = CREAM; ctx.strokeStyle = CREAM; ctx.textAlign = 'center';
  for (let i = 0; i <= count; i++) {
    const a = a0 + (a1 - a0) * i / count, big = i % 2 === 0;
    ctx.lineWidth = big ? 2.4 : 1.2;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8);
    ctx.lineTo(x + Math.cos(a) * r * (big ? 0.94 : 0.88), y + Math.sin(a) * r * (big ? 0.94 : 0.88));
    ctx.stroke();
    if (labels && labels[i] !== undefined) {
      ctx.font = `bold ${r * 0.27}px system-ui`;
      ctx.fillText(labels[i], x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62 + 4);
    }
  }
}

export function drawPanel(ctx, plane, state) {
  const top = H - 118;
  const panel = ctx.createLinearGradient(0, top, 0, H);
  panel.addColorStop(0, '#3a3049'); panel.addColorStop(0.14, '#241d33'); panel.addColorStop(1, '#171222');
  ctx.fillStyle = panel;
  ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(0, top + 26);
  ctx.quadraticCurveTo(W / 2, top - 22, W, top + 26); ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,179,92,.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, top + 26); ctx.quadraticCurveTo(W / 2, top - 22, W, top + 26); ctx.stroke();

  const cy = top + 58, r = 44;
  const knots = plane.speed * 1.944, feet = plane.alt * 3.281, hdg = headingDeg(plane.heading);

  gauge(ctx, 300, cy, r, 'KNOTS', () => {
    ticks(ctx, 300, cy, r, 8, Math.PI * 0.75, Math.PI * 2.25, ['0', '', '60', '', '120', '', '180', '', '']);
    ctx.strokeStyle = GREEN; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(300, cy, r * 0.9, Math.PI * 1.02, Math.PI * 1.95); ctx.stroke();
    needle(ctx, 300, cy, r, Math.PI * 0.75 + clamp(knots / 180, 0, 1) * Math.PI * 1.5);
  });
  gauge(ctx, 430, cy, r, 'ATTITUDE', () => {
    ctx.save(); ctx.beginPath(); ctx.arc(430, cy, r - 2, 0, 7); ctx.clip();
    ctx.translate(430, cy); ctx.rotate(-plane.roll); ctx.translate(0, plane.pitch * 64);
    ctx.fillStyle = '#4a86c8'; ctx.fillRect(-r, -r * 1.6, r * 2, r * 1.6);
    ctx.fillStyle = '#8a5c33'; ctx.fillRect(-r, 0, r * 2, r * 1.6);
    ctx.fillStyle = '#fff'; ctx.fillRect(-r, -1.4, r * 2, 2.8);
    ctx.restore();
    ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(430 - 26, cy); ctx.lineTo(430 - 9, cy); ctx.lineTo(430, cy + 7);
    ctx.lineTo(430 + 9, cy); ctx.lineTo(430 + 26, cy); ctx.stroke();
  });
  gauge(ctx, 560, cy, r, 'ALT FT', () => {
    ticks(ctx, 560, cy, r, 10, -Math.PI / 2, Math.PI * 1.5, ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '']);
    needle(ctx, 560, cy, r, -Math.PI / 2 + (feet % 1000) / 1000 * Math.PI * 2);
    needle(ctx, 560, cy, r * 0.55, -Math.PI / 2 + (feet % 10000) / 10000 * Math.PI * 2, AMBER);
  });
  gauge(ctx, 690, cy, r, 'HEADING', () => {
    ctx.save(); ctx.translate(690, cy); ctx.rotate(-plane.heading);
    ticks(ctx, 0, 0, r, 12, -Math.PI / 2, Math.PI * 1.5, ['N', '', '', 'E', '', '', 'S', '', '', 'W', '', '', '']);
    ctx.restore();
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath(); ctx.moveTo(690, cy - r + 3); ctx.lineTo(683, cy - r + 15); ctx.lineTo(697, cy - r + 15); ctx.closePath(); ctx.fill();
    ctx.fillStyle = CREAM; ctx.font = 'bold 17px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(String(Math.round(hdg)).padStart(3, '0') + '°', 690, cy + 7);
  });
  gauge(ctx, 820, cy, r, 'VERT FT/M', () => {
    ticks(ctx, 820, cy, r, 8, Math.PI * 0.75, Math.PI * 2.25, ['-2', '', '-1', '', '0', '', '1', '', '2']);
    needle(ctx, 820, cy, r, Math.PI * 1.5 + clamp(plane.vspeed * 197 / 2000, -1, 1) * Math.PI * 0.75,
      plane.vspeed < -6 ? RED : CREAM);
  });

  // Throttle quadrant, fuel and warning lamps on the right of the panel.
  const qx = 950;
  ctx.fillStyle = '#100d1a'; roundRect(ctx, qx, top + 22, 118, 82, 10); ctx.fill();
  ctx.strokeStyle = '#8a7a5c'; ctx.lineWidth = 1.6; roundRect(ctx, qx, top + 22, 118, 82, 10); ctx.stroke();
  ctx.fillStyle = AMBER; ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'center';
  ctx.fillText('THROTTLE', qx + 59, top + 38);
  ctx.fillStyle = '#2c2c40'; roundRect(ctx, qx + 16, top + 48, 86, 14, 7); ctx.fill();
  ctx.fillStyle = plane.throttle > 0.85 ? RED : '#ffd23e';
  roundRect(ctx, qx + 16, top + 48, 86 * plane.throttle, 14, 7); ctx.fill();
  ctx.fillStyle = CREAM; ctx.font = 'bold 15px system-ui';
  ctx.fillText(`${Math.round(plane.throttle * 100)}%`, qx + 59, top + 84);
  ctx.fillStyle = AMBER; ctx.font = 'bold 11px system-ui'; ctx.fillText('FUEL', qx + 59, top + 100);
  ctx.fillStyle = '#2c2c40'; roundRect(ctx, qx + 16, top + 104, 86, 8, 4); ctx.fill();
  ctx.fillStyle = plane.fuel < 22 ? RED : GREEN;
  roundRect(ctx, qx + 16, top + 104, 86 * clamp(plane.fuel / 100, 0, 1), 8, 4); ctx.fill();

  const lamps = [
    ['STALL', plane.stall, RED], ['GEAR', plane.gear, GREEN],
    ['FUEL', plane.fuel < 22, RED], ['DAMAGE', plane.damage > 35, AMBER],
  ];
  lamps.forEach(([label, on, colour], i) => {
    const lx = 1120, ly = top + 30 + i * 23;
    ctx.fillStyle = on ? colour : '#2a2438';
    ctx.shadowColor = colour; ctx.shadowBlur = on ? 12 : 0;
    roundRect(ctx, lx, ly, 104, 18, 5); ctx.fill(); ctx.shadowBlur = 0;
    ctx.fillStyle = on ? '#1a1426' : '#6a6080'; ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(label, lx + 52, ly + 13);
  });
  // Cargo / objective counter on the left of the panel.
  ctx.fillStyle = '#100d1a'; roundRect(ctx, 44, top + 22, 196, 82, 10); ctx.fill();
  ctx.strokeStyle = '#8a7a5c'; roundRect(ctx, 44, top + 22, 196, 82, 10); ctx.stroke();
  ctx.fillStyle = AMBER; ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'center';
  ctx.fillText(state.cargoLabel, 142, top + 40);
  ctx.fillStyle = CREAM; ctx.font = 'bold 30px system-ui';
  ctx.fillText(state.cargoValue, 142, top + 74);
  ctx.font = 'bold 12px system-ui'; ctx.fillStyle = GREEN;
  ctx.fillText(state.cargoSub, 142, top + 94);
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

function hudBox(ctx, x, label, value, colour = CREAM) {
  ctx.fillStyle = 'rgba(18,14,32,.78)'; roundRect(ctx, x, 16, 168, 62, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,179,92,.65)'; ctx.lineWidth = 1.6; roundRect(ctx, x, 16, 168, 62, 12); ctx.stroke();
  ctx.fillStyle = AMBER; ctx.font = 'bold 12px system-ui'; ctx.textAlign = 'center';
  ctx.fillText(label, x + 84, 36);
  ctx.fillStyle = colour; ctx.font = 'bold 30px system-ui';
  ctx.fillText(value, x + 84, 68);
}

export function drawHud(ctx, plane, state) {
  const feet = Math.round(plane.alt * 3.281), knots = Math.round(plane.speed * 1.944);
  const hdg = String(Math.round(headingDeg(plane.heading)) % 360).padStart(3, '0');
  hudBox(ctx, 24, 'ALTITUDE', `${feet.toLocaleString('en-US')} FT`);
  hudBox(ctx, 206, 'AIRSPEED', `${knots} KT`, plane.stall ? RED : CREAM);
  hudBox(ctx, 388, 'HEADING', `${hdg}°`);
  // Mission strip across the top centre-right.
  ctx.fillStyle = 'rgba(18,14,32,.78)'; roundRect(ctx, 570, 16, 430, 62, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,179,92,.65)'; roundRect(ctx, 570, 16, 430, 62, 12); ctx.stroke();
  ctx.fillStyle = AMBER; ctx.font = 'bold 12px system-ui'; ctx.textAlign = 'center';
  ctx.fillText(state.missionName.toUpperCase(), 785, 36);
  ctx.fillStyle = CREAM; ctx.font = 'bold 23px system-ui';
  ctx.fillText(state.objective, 785, 66);
  drawRadar(ctx, plane, state);
  if (state.banner) {
    ctx.fillStyle = 'rgba(18,14,32,.82)';
    const w = Math.max(360, state.banner.length * 15);
    roundRect(ctx, W / 2 - w / 2, 96, w, 46, 14); ctx.fill();
    ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 2; roundRect(ctx, W / 2 - w / 2, 96, w, 46, 14); ctx.stroke();
    ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 25px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(state.banner, W / 2, 128);
  }
  if (state.warning) {
    ctx.fillStyle = Math.floor(state.t * 3) % 2 ? RED : '#fff';
    ctx.font = 'bold 30px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(state.warning, W / 2, 176);
  }
  // Off-screen target arrow: always know where the next objective lives.
  if (state.targetBearing !== null && Math.abs(state.targetBearing) > 0.5) {
    const side = state.targetBearing > 0 ? 1 : -1;
    ctx.save(); ctx.translate(W / 2 + side * 470, 250); ctx.rotate(side * Math.PI / 2);
    ctx.fillStyle = '#ffd23e'; ctx.shadowColor = '#ffd23e'; ctx.shadowBlur = 16;
    ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(20, 16); ctx.lineTo(-20, 16); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

function drawRadar(ctx, plane, state) {
  const cx = 1176, cy = 92, r = 76;
  ctx.fillStyle = 'rgba(10,24,30,.85)'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(125,240,255,.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke();
  ctx.strokeStyle = 'rgba(125,240,255,.25)';
  for (const rr of [r * 0.38, r * 0.68]) { ctx.beginPath(); ctx.arc(cx, cy, rr, 0, 7); ctx.stroke(); }
  const scale = r / 4200;
  const plot = (x, y) => [cx + (x - plane.x) * scale, cy - (y - plane.y) * scale];
  ctx.fillStyle = 'rgba(110,190,120,.8)';
  for (const isle of ISLANDS) {
    const [x, y] = plot(isle.cx, isle.cy);
    if (Math.hypot(x - cx, y - cy) < r - 6) { ctx.beginPath(); ctx.ellipse(x, y, isle.rx * scale, isle.ry * scale, 0, 0, 7); ctx.fill(); }
  }
  const [rx, ry] = plot(0, 50);
  ctx.fillStyle = '#fff'; ctx.fillRect(rx - 2, ry - 9, 4, 18);
  if (state.target) {
    const [tx, ty] = plot(state.target.x, state.target.y);
    const d = Math.hypot(tx - cx, ty - cy), max = r - 10;
    const px = d > max ? cx + (tx - cx) * max / d : tx, py = d > max ? cy + (ty - cy) * max / d : ty;
    ctx.fillStyle = '#ffd23e'; ctx.shadowColor = '#ffd23e'; ctx.shadowBlur = 10;
    ctx.beginPath(); ctx.arc(px, py, 6, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
  }
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(plane.heading);
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(8, 10); ctx.lineTo(0, 5); ctx.lineTo(-8, 10); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#7df0ff'; ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'center';
  ctx.fillText('N', cx, cy - r + 14);
  ctx.fillStyle = CREAM; ctx.font = 'bold 13px system-ui';
  ctx.fillText(state.clock, cx, cy + r + 20);
}
export { DEG };
