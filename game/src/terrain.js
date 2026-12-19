// Pseudo-3D dusk renderer: sky, sea, islands, volcano, harbour town,
// runway with lit thresholds, golden rings, mail pads and squall cells.
// Everything is projected from the aeroplane's own frame, then the whole
// scene rolls opposite the bank so the horizon behaves like a real one.
import { W, H, clamp, RUNWAY } from './config.js';
import { ISLANDS, TOWN, BOATS, PALMS, CLOUDS, STORM_CELLS, terrainHeight } from './world.js';

export function makeProjector(plane) {
  const sinH = Math.sin(plane.heading), cosH = Math.cos(plane.heading);
  const horizon = H * 0.46 + plane.pitch * 620;
  const f = 760;
  return {
    horizon,
    project(x, y, alt = 0) {
      const dx = x - plane.x, dy = y - plane.y;
      const fwd = dx * sinH + dy * cosH;
      const right = dx * cosH - dy * sinH;
      if (fwd < 14) return null;
      return {
        x: W / 2 + (right / fwd) * f,
        y: horizon + ((plane.alt - alt) / fwd) * f,
        fwd, scale: f / fwd,
      };
    },
  };
}

export function drawSky(ctx, plane, t, storm) {
  const g = ctx.createLinearGradient(0, 0, 0, H * 0.72);
  if (storm) { g.addColorStop(0, '#2c3550'); g.addColorStop(0.55, '#5d5a72'); g.addColorStop(1, '#c98a63'); }
  else { g.addColorStop(0, '#2e2a63'); g.addColorStop(0.42, '#7c4a86'); g.addColorStop(0.72, '#e2705e'); g.addColorStop(1, '#ffb35c'); }
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // Sun low over the bay, with a halo the sea will answer.
  const sunX = W * 0.72 - Math.sin(plane.heading) * 260, sunY = H * 0.40 + plane.pitch * 500;
  const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 260);
  halo.addColorStop(0, 'rgba(255,214,140,.95)'); halo.addColorStop(0.18, 'rgba(255,160,90,.55)');
  halo.addColorStop(1, 'rgba(255,140,90,0)');
  ctx.fillStyle = halo; ctx.fillRect(sunX - 280, sunY - 280, 560, 560);
  ctx.fillStyle = '#ffe3a3'; ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, 7); ctx.fill();
  // Early stars up top.
  ctx.fillStyle = 'rgba(255,255,255,.75)';
  for (let i = 0; i < 70; i++) {
    const sx = (i * 173) % W, sy = (i * 97) % 190;
    if ((i + Math.floor(t)) % 9) ctx.fillRect(sx, sy, 2, 2);
  }
}

export function drawSea(ctx, plane, proj, t) {
  const horizon = proj.horizon;
  const g = ctx.createLinearGradient(0, horizon, 0, H);
  g.addColorStop(0, '#e88a5e'); g.addColorStop(0.16, '#8a5f83'); g.addColorStop(0.5, '#2e4a7d'); g.addColorStop(1, '#17335f');
  ctx.fillStyle = g; ctx.fillRect(0, horizon, W, H - horizon);
  // Sun glitter path and moving wavelets give the water speed.
  ctx.fillStyle = 'rgba(255,190,110,.5)';
  for (let i = 0; i < 42; i++) {
    const yy = horizon + 14 + ((i * 47 + t * 26) % Math.max(60, H - horizon - 30));
    const spread = 26 + (yy - horizon) * 0.55;
    const xx = W * 0.72 - Math.sin(plane.heading) * 260 + Math.sin(i * 7.3 + t * 2) * spread;
    ctx.fillRect(xx - spread * 0.32, yy, spread * 0.64, 2.4);
  }
  ctx.strokeStyle = 'rgba(190,220,255,.16)'; ctx.lineWidth = 1.4;
  for (let i = 0; i < 26; i++) {
    const yy = horizon + 20 + ((i * 61 + t * (18 + plane.speed)) % Math.max(70, H - horizon - 40));
    const xx = (i * 211 + Math.floor(plane.x * 0.4)) % W;
    ctx.beginPath(); ctx.moveTo(xx, yy); ctx.lineTo(xx + 34 + (yy - horizon) * 0.14, yy); ctx.stroke();
  }
}

function poly(ctx, pts, fill) {
  if (pts.length < 3) return;
  ctx.fillStyle = fill; ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath(); ctx.fill();
}

export function drawIslands(ctx, plane, proj) {
  const sorted = [...ISLANDS].sort((a, b) =>
    Math.hypot(b.cx - plane.x, b.cy - plane.y) - Math.hypot(a.cx - plane.x, a.cy - plane.y));
  for (const isle of sorted) {
    const shore = [], inner = [];
    for (const [x, y] of isle.pts) {
      const p = proj.project(x, y, 0); if (p) shore.push(p);
      const q = proj.project(isle.cx + (x - isle.cx) * 0.62, isle.cy + (y - isle.cy) * 0.62, isle.peak * 0.55);
      if (q) inner.push(q);
    }
    if (shore.length > 5) { poly(ctx, shore, '#e8c98f'); }           // sand rim
    const mid = [];
    for (const [x, y] of isle.pts) {
      const p = proj.project(isle.cx + (x - isle.cx) * 0.9, isle.cy + (y - isle.cy) * 0.9, isle.peak * 0.16);
      if (p) mid.push(p);
    }
    if (mid.length > 5) poly(ctx, mid, isle.tone);
    if (inner.length > 5) poly(ctx, inner, shade(isle.tone));
    // Field stripes on Home Island read as farmland from the air.
    if (isle.name === 'Home Island') {
      const cols = ['#6fae4e', '#c9a94e', '#55883f', '#8fbf57'];
      for (let i = 0; i < 4; i++) {
        const x0 = -760 + i * 180, quad = [
          proj.project(x0, -900, 8), proj.project(x0 + 150, -900, 8),
          proj.project(x0 + 150, 60, 8), proj.project(x0, 60, 8)].filter(Boolean);
        if (quad.length === 4) poly(ctx, quad, cols[i]);
      }
    }
    if (isle.peak > 300) drawVolcano(ctx, isle, proj);               // cone + smoke
  }
  drawTown(ctx, proj); drawPalms(ctx, plane, proj); drawBoats(ctx, proj);
}

function shade(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, (n >> 16) + 34), g = Math.min(255, ((n >> 8) & 255) + 30), b = Math.min(255, (n & 255) + 22);
  return `rgb(${r},${g},${b})`;
}

function drawVolcano(ctx, isle, proj) {
  const baseL = proj.project(isle.cx - 620, isle.cy, 0), baseR = proj.project(isle.cx + 620, isle.cy, 0);
  const peak = proj.project(isle.cx, isle.cy, isle.peak);
  if (!baseL || !baseR || !peak) return;
  ctx.fillStyle = '#5d6470'; ctx.beginPath();
  ctx.moveTo(baseL.x, baseL.y); ctx.lineTo(peak.x, peak.y); ctx.lineTo(baseR.x, baseR.y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#79828e'; ctx.beginPath();
  ctx.moveTo(peak.x, peak.y); ctx.lineTo(baseR.x, baseR.y); ctx.lineTo(peak.x + (baseR.x - peak.x) * 0.24, peak.y + (baseR.y - peak.y) * 0.55);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,120,60,.9)';
  ctx.beginPath(); ctx.ellipse(peak.x, peak.y + 3, Math.max(3, peak.scale * 60), Math.max(2, peak.scale * 16), 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(240,230,235,.55)';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.ellipse(peak.x + i * peak.scale * 90, peak.y - 14 - i * peak.scale * 70,
      Math.max(6, peak.scale * (90 + i * 60)), Math.max(4, peak.scale * 34), 0, 0, 7); ctx.fill();
  }
}

function drawTown(ctx, proj) {
  for (const b of TOWN) {
    const base = proj.project(b.x, b.y, 4), top = proj.project(b.x, b.y, 4 + b.h);
    if (!base || !top || base.fwd > 4200) continue;
    const w = Math.max(2, base.scale * 26);
    ctx.fillStyle = '#4a3a52'; ctx.fillRect(base.x - w / 2, top.y, w, base.y - top.y);
    ctx.fillStyle = '#ffd98a';
    if (w > 4) { ctx.fillRect(base.x - w / 4, top.y + 3, 2.4, 2.4); ctx.fillRect(base.x + w / 8, top.y + 7, 2.4, 2.4); }
  }
}

function drawPalms(ctx, plane, proj) {
  ctx.strokeStyle = '#2e6b3e'; ctx.lineWidth = 2;
  for (const palm of PALMS) {
    const base = proj.project(palm.x, palm.y, terrainHeight(palm.x, palm.y));
    if (!base || base.fwd > 2600 || base.fwd < 60) continue;
    const hgt = clamp(base.scale * 26 * palm.s, 3, 44);
    ctx.beginPath(); ctx.moveTo(base.x, base.y); ctx.lineTo(base.x + hgt * 0.16, base.y - hgt); ctx.stroke();
    ctx.beginPath();
    for (let i = -2; i <= 2; i++) {
      ctx.moveTo(base.x + hgt * 0.16, base.y - hgt);
      ctx.quadraticCurveTo(base.x + i * hgt * 0.34, base.y - hgt * 1.24, base.x + i * hgt * 0.52, base.y - hgt * 0.92);
    }
    ctx.stroke();
  }
}

function drawBoats(ctx, proj) {
  for (const boat of BOATS) {
    const p = proj.project(boat.x, boat.y, 0);
    if (!p || p.fwd > 3800) continue;
    const s = clamp(p.scale * 60, 3, 46);
    ctx.fillStyle = 'rgba(255,255,255,.4)';
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - s * 1.7, p.y + s * 0.34); ctx.lineTo(p.x + s * 0.4, p.y + s * 0.4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#7a4a3a'; ctx.fillRect(p.x - s * 0.5, p.y - s * 0.16, s, s * 0.2);
    ctx.fillStyle = '#fff4e0'; ctx.beginPath();
    ctx.moveTo(p.x, p.y - s * 1.05); ctx.lineTo(p.x, p.y - s * 0.14); ctx.lineTo(p.x + s * 0.55, p.y - s * 0.14); ctx.closePath(); ctx.fill();
  }
}

export function drawRunway(ctx, proj, t) {
  const c = [
    proj.project(RUNWAY.x - RUNWAY.halfWidth, RUNWAY.y0, 3), proj.project(RUNWAY.x + RUNWAY.halfWidth, RUNWAY.y0, 3),
    proj.project(RUNWAY.x + RUNWAY.halfWidth, RUNWAY.y1, 3), proj.project(RUNWAY.x - RUNWAY.halfWidth, RUNWAY.y1, 3)];
  if (c.some((p) => !p)) {
    // On the strip itself: draw the near half from the threshold corners.
    const near = [proj.project(RUNWAY.x - RUNWAY.halfWidth, RUNWAY.y0 + 900, 3), proj.project(RUNWAY.x + RUNWAY.halfWidth, RUNWAY.y0 + 900, 3)];
    if (near[0] && near[1]) poly(ctx, [{ x: W * 0.06, y: H }, { x: W * 0.94, y: H }, near[1], near[0]], '#33363f');
    return;
  }
  poly(ctx, c, '#33363f');
  // Centreline dashes, threshold bars and the big 36.
  ctx.fillStyle = '#f4f6f8';
  for (let y = RUNWAY.y0 + 70; y < RUNWAY.y1 - 40; y += 92) {
    const a = proj.project(RUNWAY.x - 1.6, y, 3), b = proj.project(RUNWAY.x + 1.6, y, 3);
    const d = proj.project(RUNWAY.x + 1.6, y + 42, 3), e = proj.project(RUNWAY.x - 1.6, y + 42, 3);
    if (a && b && d && e) poly(ctx, [a, b, d, e], '#f4f6f8');
  }
  for (let i = -3; i <= 3; i++) {
    const a = proj.project(RUNWAY.x + i * 6.4 - 1.8, RUNWAY.y0 + 16, 3), b = proj.project(RUNWAY.x + i * 6.4 + 1.8, RUNWAY.y0 + 16, 3);
    const d = proj.project(RUNWAY.x + i * 6.4 + 1.8, RUNWAY.y0 + 74, 3), e = proj.project(RUNWAY.x + i * 6.4 - 1.8, RUNWAY.y0 + 74, 3);
    if (a && b && d && e) poly(ctx, [a, b, d, e], '#ffffff');
  }
  // Edge lights chase toward the far end — the strip glows at dusk.
  for (let y = RUNWAY.y0; y <= RUNWAY.y1; y += 78) {
    for (const side of [-1, 1]) {
      const p = proj.project(RUNWAY.x + side * (RUNWAY.halfWidth + 4), y, 5);
      if (!p) continue;
      const on = Math.floor(t * 3 + y / 78) % 3 === 0;
      ctx.fillStyle = on ? '#ffe9a8' : '#ffb35c';
      ctx.beginPath(); ctx.arc(p.x, p.y, clamp(p.scale * 7, 1.6, 6), 0, 7); ctx.fill();
    }
  }
  // PAPI lights beside the threshold: two red, two white = on glidepath.
  for (let i = 0; i < 4; i++) {
    const p = proj.project(RUNWAY.x - RUNWAY.halfWidth - 16 - i * 7, RUNWAY.y0 + 150, 6);
    if (p) { ctx.fillStyle = i < 2 ? '#ff5a4e' : '#ffffff'; ctx.beginPath(); ctx.arc(p.x, p.y, clamp(p.scale * 8, 2, 7), 0, 7); ctx.fill(); }
  }
}

export function drawRing(ctx, ring, proj, state, t) {
  const p = proj.project(ring.x, ring.y, ring.alt);
  if (!p) return null;
  const r = clamp(p.scale * 46, 4, 340);
  const colours = { next: '#ffd23e', later: 'rgba(255,190,90,.55)', done: 'rgba(120,255,170,.5)' };
  ctx.save();
  ctx.strokeStyle = colours[state]; ctx.lineWidth = clamp(r * 0.09, 2, 16);
  ctx.shadowColor = colours[state]; ctx.shadowBlur = state === 'next' ? 26 : 8;
  ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * 0.94, 0, 0, 7); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = clamp(r * 0.03, 1, 5);
  ctx.beginPath(); ctx.ellipse(p.x, p.y, r * 0.9, r * 0.85, 0, 0, 7); ctx.stroke();
  if (state === 'next') {
    // Beacon pips orbit the live ring so the eye finds it at a glance.
    for (let i = 0; i < 6; i++) {
      const a = t * 2.2 + i * Math.PI / 3;
      ctx.fillStyle = '#fff3c4';
      ctx.beginPath(); ctx.arc(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r * 0.94, clamp(r * 0.055, 2, 8), 0, 7); ctx.fill();
    }
  }
  ctx.restore();
  return p;
}

export function drawMailPad(ctx, pad, proj, state, t) {
  const ground = terrainHeight(pad.x, pad.y);
  const p = proj.project(pad.x, pad.y, ground + 2);
  if (!p) return null;
  const r = clamp(p.scale * 52, 3, 220);
  ctx.strokeStyle = state === 'next' ? '#7df0ff' : 'rgba(125,240,255,.45)';
  ctx.lineWidth = clamp(r * 0.07, 2, 10);
  ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * 0.36, 0, 0, 7); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(p.x, p.y, r * 0.55, r * 0.2, 0, 0, 7); ctx.stroke();
  // Light pillar so the pad is findable from altitude.
  const top = proj.project(pad.x, pad.y, ground + 190);
  if (top && state === 'next') {
    const g = ctx.createLinearGradient(0, top.y, 0, p.y);
    g.addColorStop(0, 'rgba(125,240,255,0)'); g.addColorStop(1, 'rgba(125,240,255,.34)');
    ctx.fillStyle = g; ctx.fillRect(p.x - r * 0.16, top.y, r * 0.32, p.y - top.y);
  }
  return p;
}

export function drawClouds(ctx, plane, proj, storm) {
  const sorted = [...CLOUDS].sort((a, b) => Math.hypot(b.x - plane.x, b.y - plane.y) - Math.hypot(a.x - plane.x, a.y - plane.y));
  for (const cloud of sorted) {
    const p = proj.project(cloud.x, cloud.y, cloud.alt);
    if (!p || p.fwd > 6500) continue;
    const s = clamp(p.scale * cloud.s, 8, 420);
    ctx.fillStyle = storm ? 'rgba(70,74,96,.82)' : 'rgba(255,196,170,.78)';
    for (const [ox, oy, r] of [[0, 0, 0.52], [-0.45, 0.1, 0.38], [0.45, 0.08, 0.4], [0.1, -0.2, 0.36]]) {
      ctx.beginPath(); ctx.ellipse(p.x + ox * s, p.y + oy * s * 0.4, s * r, s * r * 0.42, 0, 0, 7); ctx.fill();
    }
    ctx.fillStyle = storm ? 'rgba(50,54,76,.8)' : 'rgba(214,120,130,.5)';
    ctx.beginPath(); ctx.ellipse(p.x, p.y + s * 0.16, s * 0.55, s * 0.17, 0, 0, 7); ctx.fill();
  }
  if (storm) for (const cell of STORM_CELLS) {
    const p = proj.project(cell.x, cell.y, 760);
    if (!p) continue;
    const s = clamp(p.scale * cell.r, 30, 560);
    ctx.fillStyle = 'rgba(44,48,70,.88)';
    ctx.beginPath(); ctx.ellipse(p.x, p.y, s, s * 0.34, 0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(160,190,230,.28)';                       // rain veil
    ctx.beginPath(); ctx.moveTo(p.x - s * 0.7, p.y + s * 0.2); ctx.lineTo(p.x + s * 0.7, p.y + s * 0.2);
    ctx.lineTo(p.x + s * 0.45, p.y + s * 1.5); ctx.lineTo(p.x - s * 0.45, p.y + s * 1.5); ctx.closePath(); ctx.fill();
  }
}
