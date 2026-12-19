// Title, mission briefing and debrief screens, drawn over the live dusk
// scene so even the menus look like flying.
import { W, H, MISSIONS, gradeFor } from './config.js';
import { roundRect } from './instruments.js';

export function drawTitle(ctx, selected, t) {
  ctx.fillStyle = 'rgba(16,10,30,.42)'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e'; ctx.font = 'bold 20px system-ui';
  ctx.fillText('✦  THE ARCHIPELAGO MAIL SERVICE  ✦', W / 2, 74);
  ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 5;
  ctx.fillStyle = '#fff4e0'; ctx.font = '900 96px system-ui';
  ctx.fillText('SAYAP SENJA', W / 2, 164);
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.fillStyle = '#ffb35c'; ctx.font = 'bold 30px system-ui';
  ctx.fillText('D U S K   W I N G   C O U R I E R', W / 2, 206);
  ctx.fillStyle = '#ffe9d2'; ctx.font = '19px system-ui';
  ctx.fillText('Take off at golden hour. Thread the rings, drop the mail, beat the squall — then bring her home to runway 36.', W / 2, 240);

  MISSIONS.forEach((mission, i) => {
    const x = 120 + i * 368, y = 282, w = 336, h = 196, active = i === selected;
    ctx.fillStyle = active ? 'rgba(58,34,66,.94)' : 'rgba(22,16,40,.88)';
    roundRect(ctx, x, y, w, h, 18); ctx.fill();
    ctx.strokeStyle = active ? '#ffd23e' : 'rgba(255,179,92,.4)'; ctx.lineWidth = active ? 3.4 : 1.6;
    roundRect(ctx, x, y, w, h, 18); ctx.stroke();
    ctx.fillStyle = active ? '#ffd23e' : '#ffb35c'; ctx.font = 'bold 21px system-ui';
    ctx.fillText(mission.name, x + w / 2, y + 42);
    ctx.fillStyle = '#fff4e0'; ctx.font = '16.5px system-ui';
    wrap(ctx, mission.brief, x + w / 2, y + 76, w - 44, 23);
    ctx.fillStyle = '#7df0ff'; ctx.font = 'bold 13.5px system-ui';
    wrap(ctx, mission.pay, x + w / 2, y + 146, w - 36, 18);
    ctx.fillStyle = '#cdbfe8'; ctx.font = '14px system-ui';
    ctx.fillText(`${Math.floor(mission.time / 60)} min · fuel ${mission.fuel}% · land to finish`, x + w / 2, y + 176);
  });

  const pulse = 0.72 + Math.sin(t * 3.4) * 0.28;
  ctx.fillStyle = `rgba(255,210,62,${pulse})`; ctx.font = '900 30px system-ui';
  ctx.fillText('PRESS ENTER OR CLICK TO FLY', W / 2, 548);
  ctx.fillStyle = 'rgba(18,14,32,.86)'; roundRect(ctx, 190, 574, 900, 104, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,179,92,.5)'; roundRect(ctx, 190, 574, 900, 104, 16); ctx.stroke();
  ctx.fillStyle = '#ffe9d2'; ctx.font = 'bold 17px system-ui';
  ctx.fillText('W / S throttle · ↑ ↓ pitch · ← → or A / D bank · mouse steers · SPACE drop crate', W / 2, 606);
  ctx.fillText('G gear · B brake · SHIFT full power · P pause · M mute · R restart · 1–3 choose sortie', W / 2, 636);
  ctx.fillStyle = '#ffb35c'; ctx.font = '15px system-ui';
  ctx.fillText('Slow flight stalls. Banked flight sinks. Fuel is a decision. Landings are graded.', W / 2, 662);
}

function wrap(ctx, text, cx, y, maxWidth, lineHeight) {
  const words = text.split(' '); let line = '', yy = y;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxWidth && line) { ctx.fillText(line, cx, yy); yy += lineHeight; line = ''; }
    line += word + ' ';
  }
  if (line) ctx.fillText(line.trim(), cx, yy);
}

export function drawDebrief(ctx, result) {
  ctx.fillStyle = 'rgba(14,9,28,.62)'; ctx.fillRect(0, 0, W, H);
  const x = 330, y = 68, w = 620, h = 566;
  ctx.fillStyle = 'rgba(30,22,52,.96)'; roundRect(ctx, x, y, w, h, 24); ctx.fill();
  ctx.strokeStyle = result.won ? '#ffd23e' : '#ff6a5e'; ctx.lineWidth = 3.4;
  roundRect(ctx, x, y, w, h, 24); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = result.won ? '#ffd23e' : '#ff8a7a'; ctx.font = '900 46px system-ui';
  ctx.fillText(result.title, W / 2, y + 70);
  ctx.fillStyle = '#ffe9d2'; ctx.font = '19px system-ui';
  wrap(ctx, result.story, W / 2, y + 108, w - 90, 26);
  const rows = [
    ['Objectives', result.objectives], ['Centre hits / bullseyes', String(result.perfect)],
    ['Landing', result.landing], ['Time remaining', result.timeLeft],
    ['Fuel remaining', `${Math.round(result.fuel)}%`], ['Airframe damage', `${Math.round(result.damage)}%`],
  ];
  rows.forEach(([label, value], i) => {
    const ry = y + 196 + i * 42;
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(255,255,255,.10)';
    roundRect(ctx, x + 52, ry - 27, w - 104, 36, 9); ctx.fill();
    ctx.fillStyle = '#cdbfe8'; ctx.font = 'bold 17px system-ui'; ctx.textAlign = 'left';
    ctx.fillText(label, x + 76, ry);
    ctx.fillStyle = '#fff4e0'; ctx.textAlign = 'right';
    ctx.fillText(value, x + w - 76, ry);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#7dffb0'; ctx.font = 'bold 20px system-ui';
  ctx.fillText(gradeFor(result.score), W / 2, y + 452);
  ctx.fillStyle = '#ffb35c'; ctx.font = 'bold 15px system-ui';
  ctx.fillText('SCORE', W / 2, y + 478);
  ctx.fillStyle = '#fff4e0'; ctx.font = '900 44px system-ui';
  ctx.fillText(result.score.toLocaleString('en-US'), W / 2, y + 516);
  ctx.fillStyle = '#ffd23e'; ctx.font = 'bold 17px system-ui';
  ctx.fillText('ENTER fly again · 1–3 change sortie · ESC title', W / 2, y + h - 14);
}

export function drawPause(ctx) {
  ctx.fillStyle = 'rgba(14,9,28,.58)'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center'; ctx.fillStyle = '#fff4e0'; ctx.font = '900 54px system-ui';
  ctx.fillText('PAUSED', W / 2, H / 2 - 18);
  ctx.fillStyle = '#ffb35c'; ctx.font = 'bold 20px system-ui';
  ctx.fillText('The dusk waits for no one — except you. P to resume.', W / 2, H / 2 + 24);
}
