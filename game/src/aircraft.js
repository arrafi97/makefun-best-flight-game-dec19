// The aeroplane itself: a built-looking dusk courier in chase view —
// tapered wings with ailerons, striped tail, lit canopy, spinning prop
// disc, nav lights, gear and exhaust. Bank and pitch move the airframe.
import { W, H, clamp } from './config.js';

export function drawAircraft(ctx, plane, t) {
  const cx = W / 2, cy = H * 0.615 - plane.pitch * 130;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(plane.roll * 0.82);
  const s = 0.88 + clamp(plane.speed / 900, 0, 0.08);
  ctx.scale(s, s);

  // Exhaust puffs trail behind when the throttle is up.
  if (plane.throttle > 0.25) {
    for (let i = 0; i < 5; i++) {
      const k = ((t * 2.4 + i / 5) % 1);
      ctx.fillStyle = `rgba(235,225,235,${0.30 * (1 - k)})`;
      ctx.beginPath(); ctx.ellipse((i % 2 ? 26 : -26) + Math.sin(t * 9 + i) * 6, 92 + k * 120, 10 + k * 30, 7 + k * 18, 0, 0, 7); ctx.fill();
    }
  }

  const wing = (side) => {
    const lift = side * Math.sin(plane.roll) * 6;
    ctx.fillStyle = '#c73e4e';
    ctx.beginPath();
    ctx.moveTo(side * 26, 6);
    ctx.lineTo(side * 268, -34 + lift);
    ctx.quadraticCurveTo(side * 292, -30 + lift, side * 288, -12 + lift);
    ctx.lineTo(side * 44, 44);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e4575f';                                   // top skin light
    ctx.beginPath();
    ctx.moveTo(side * 30, 2); ctx.lineTo(side * 262, -34 + lift);
    ctx.lineTo(side * 266, -22 + lift); ctx.lineTo(side * 40, 26); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd23e';                                   // tip stripe
    ctx.beginPath();
    ctx.moveTo(side * 228, -28 + lift); ctx.lineTo(side * 288, -14 + lift);
    ctx.lineTo(side * 284, -2 + lift); ctx.lineTo(side * 224, -14 + lift); ctx.closePath(); ctx.fill();
    // Aileron hinge line + a roundel so the wing reads as built, not drawn.
    ctx.strokeStyle = 'rgba(70,20,30,.55)'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(side * 120, 12); ctx.lineTo(side * 272, -18 + lift); ctx.stroke();
    ctx.fillStyle = '#fff4e0'; ctx.beginPath(); ctx.arc(side * 188, -4 + lift * 0.6, 17, 0, 7); ctx.fill();
    ctx.fillStyle = '#2e6f8e'; ctx.beginPath(); ctx.arc(side * 188, -4 + lift * 0.6, 11, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffd23e'; ctx.beginPath(); ctx.arc(side * 188, -4 + lift * 0.6, 5, 0, 7); ctx.fill();
    // Nav light: red port, green starboard, blinking.
    const blink = Math.floor(t * 1.6) % 2 === 0;
    ctx.fillStyle = side < 0 ? '#ff4b4b' : '#3dff7a';
    ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = blink ? 18 : 4;
    ctx.beginPath(); ctx.arc(side * 290, -14 + lift, 5, 0, 7); ctx.fill();
    ctx.shadowBlur = 0;
  };
  wing(-1); wing(1);

  // Horizontal tailplane and striped fin.
  ctx.fillStyle = '#b23444';
  ctx.beginPath(); ctx.moveTo(-96, 96); ctx.lineTo(-30, 78); ctx.lineTo(30, 78); ctx.lineTo(96, 96);
  ctx.lineTo(88, 112); ctx.lineTo(-88, 112); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd23e'; ctx.fillRect(-96, 96, 192, 6);

  // Fuselage: teardrop body with a cream belly and cheatline.
  const body = ctx.createLinearGradient(0, -78, 0, 118);
  body.addColorStop(0, '#f2e6d8'); body.addColorStop(0.45, '#d94f5c'); body.addColorStop(1, '#8e2b3c');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -92);
  ctx.quadraticCurveTo(40, -70, 42, -6);
  ctx.quadraticCurveTo(40, 62, 20, 104);
  ctx.quadraticCurveTo(0, 120, -20, 104);
  ctx.quadraticCurveTo(-40, 62, -42, -6);
  ctx.quadraticCurveTo(-40, -70, 0, -92);
  ctx.fill();
  ctx.fillStyle = '#ffd23e'; ctx.fillRect(-42, 30, 84, 7);
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  ctx.font = 'bold 17px system-ui'; ctx.textAlign = 'center';
  ctx.fillText('SENJA', 0, 66);

  // Fin rises behind the canopy with a sun disc.
  ctx.fillStyle = '#c73e4e';
  ctx.beginPath(); ctx.moveTo(-7, 58); ctx.lineTo(0, -6); ctx.lineTo(9, 58); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd23e'; ctx.beginPath(); ctx.arc(1, 30, 8, 0, 7); ctx.fill();

  // Canopy glass with a warm instrument glow inside — instruments lit.
  const glass = ctx.createLinearGradient(0, -84, 0, -18);
  glass.addColorStop(0, '#bfe8ff'); glass.addColorStop(0.5, '#3d7ea6'); glass.addColorStop(1, '#173d5c');
  ctx.fillStyle = glass;
  ctx.beginPath(); ctx.ellipse(0, -48, 27, 40, 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,190,90,.95)';
  for (const [gx, gy] of [[-13, -30], [0, -26], [13, -30], [-7, -40], [8, -40]]) {
    ctx.beginPath(); ctx.arc(gx, gy, 3.4, 0, 7); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,.75)';
  ctx.beginPath(); ctx.ellipse(-11, -66, 7, 16, -0.4, 0, 7); ctx.fill();
  // Pilot silhouette, scarf streaming.
  ctx.fillStyle = '#2b2438'; ctx.beginPath(); ctx.arc(0, -56, 10, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffd23e'; ctx.beginPath(); ctx.arc(0, -60, 10.5, Math.PI, 0); ctx.fill();
  ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 5; ctx.beginPath();
  ctx.moveTo(8, -50); ctx.quadraticCurveTo(30 + Math.sin(t * 11) * 5, -34, 24 + Math.sin(t * 13) * 7, -14); ctx.stroke();

  // Propeller disc at the nose, blurred by speed.
  const propA = t * (14 + plane.throttle * 60);
  ctx.strokeStyle = 'rgba(240,240,255,.20)'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.ellipse(0, -96, 74, 13, 0, 0, 7); ctx.stroke();
  ctx.strokeStyle = 'rgba(40,32,48,.85)'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const a = propA + i * Math.PI * 2 / 3;
    ctx.beginPath(); ctx.moveTo(0, -96);
    ctx.lineTo(Math.cos(a) * 72, -96 + Math.sin(a) * 12); ctx.stroke();
  }
  ctx.fillStyle = '#ffd23e'; ctx.beginPath(); ctx.arc(0, -96, 8, 0, 7); ctx.fill();

  // Gear legs and spats when the wheels are down.
  if (plane.gear) {
    ctx.strokeStyle = '#3a3348'; ctx.lineWidth = 6;
    for (const side of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(side * 30, 42); ctx.lineTo(side * 52, 92); ctx.stroke();
      ctx.fillStyle = '#c73e4e';
      ctx.beginPath(); ctx.ellipse(side * 54, 96, 13, 20, side * 0.2, 0, 7); ctx.fill();
      ctx.fillStyle = '#22202c'; ctx.beginPath(); ctx.arc(side * 54, 110, 10, 0, 7); ctx.fill();
      ctx.fillStyle = '#cfd6e4'; ctx.beginPath(); ctx.arc(side * 54, 110, 4, 0, 7); ctx.fill();
    }
  }
  ctx.restore();

  // Speed streaks at the frame edges sell velocity.
  if (plane.speed > 55) {
    ctx.strokeStyle = `rgba(255,255,255,${clamp((plane.speed - 55) / 160, 0, 0.3)})`;
    ctx.lineWidth = 2;
    for (let i = 0; i < 14; i++) {
      const side = i % 2 ? 1 : -1, yy = (i * 131 + t * 900) % H;
      const xx = side < 0 ? (i * 37) % 150 : W - (i * 41) % 150;
      ctx.beginPath(); ctx.moveTo(xx, yy); ctx.lineTo(xx + side * -34, yy + 60); ctx.stroke();
    }
  }
}
