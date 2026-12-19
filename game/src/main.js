// Sayap Senja — Dusk Wing Courier. Game state, missions, input and the
// frame loop. Rendering lives in terrain/aircraft/instruments/screens;
// flying lives in physics.js. Keyboard and mouse both fly the aeroplane.
import { W, H, clamp, wrapAngle, MISSIONS, headingDeg } from './config.js';
import { RING_COURSE, STORM_COURSE, MAIL_PADS, RING_RADIUS, terrainHeight } from './world.js';
import { newPlane, stepFlight } from './physics.js';
import { makeProjector, drawSky, drawSea, drawIslands, drawRunway, drawRing, drawMailPad, drawClouds } from './terrain.js';
import { drawAircraft } from './aircraft.js';
import { drawPanel, drawHud } from './instruments.js';
import { drawTitle, drawDebrief, drawPause } from './screens.js';
import { FlightAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const audio = new FlightAudio();
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const S = {
  mode: 'title', selected: 0, mission: MISSIONS[0], plane: newPlane(),
  t: 0, timeLeft: 300, score: 0, done: 0, perfect: 0, crates: [], particles: [],
  banner: '', bannerUntil: 0, warning: '', result: null, paused: false,
  landed: false, tookOff: false, alarmAt: 0, message: 'Sayap Senja ready',
};
const keys = new Set();
const mouse = { x: W / 2, y: H / 2, active: false, down: false };

function objectives() {
  if (S.mission.goal === 'drops') return MAIL_PADS.map((p) => ({ ...p, alt: terrainHeight(p.x, p.y) }));
  return (S.mission.storm ? STORM_COURSE : RING_COURSE).map((r) => ({ ...r }));
}
function currentTarget() {
  const list = objectives();
  return S.done < list.length ? list[S.done] : { x: 0, y: 50, alt: 0, name: 'runway 36' };
}
function say(text, seconds = 3) { S.banner = text; S.bannerUntil = S.t + seconds; S.message = text; statusEl.textContent = text; }

function startMission(index) {
  S.selected = index; S.mission = MISSIONS[index];
  S.plane = newPlane(); S.plane.fuel = S.mission.fuel;
  S.mode = 'fly'; S.timeLeft = S.mission.time; S.score = 0; S.done = 0; S.perfect = 0;
  S.crates = []; S.particles = []; S.result = null; S.paused = false;
  S.landed = false; S.tookOff = false;
  say(`${S.mission.short}: throttle up with W, rotate at 65 kt`, 4.5);
  audio.start();
}

function finish(won, title, story, landing) {
  if (S.mode === 'debrief') return;
  const timeBonus = won ? Math.round(S.timeLeft * 2) : 0;
  const fuelBonus = won ? Math.round(S.plane.fuel * 4) : 0;
  const damagePenalty = Math.round(S.plane.damage * 6);
  S.score = Math.max(0, S.score + timeBonus + fuelBonus - damagePenalty);
  S.result = {
    won, title, story, landing, score: S.score, perfect: S.perfect,
    objectives: `${S.done} / ${S.mission.target}`, fuel: S.plane.fuel,
    damage: S.plane.damage,
    timeLeft: `${Math.max(0, Math.floor(S.timeLeft / 60))}:${String(Math.max(0, Math.floor(S.timeLeft % 60))).padStart(2, '0')}`,
  };
  S.mode = 'debrief';
  statusEl.textContent = `${title}. Score ${S.score}.`;
  if (won) audio.fanfare(); else audio.thud(true);
}

function burst(x, y, alt, colour, count = 26) {
  for (let i = 0; i < count; i++) {
    const a = i * 2.39996;
    S.particles.push({ x, y, alt, vx: Math.cos(a) * (8 + i % 7 * 3), vy: Math.sin(a) * (8 + i % 5 * 3), vz: 6 + i % 9, life: 1.4, colour });
  }
}

function dropCrate() {
  if (S.mission.goal !== 'drops' || !S.plane.airborne || S.mode !== 'fly') return;
  if (S.crates.some((c) => !c.landed)) { say('Wait for the last crate to land', 1.6); return; }
  const p = S.plane;
  S.crates.push({
    x: p.x, y: p.y, alt: p.alt - 4,
    vx: Math.sin(p.heading) * p.speed * 0.82, vy: Math.cos(p.heading) * p.speed * 0.82,
    vz: p.vspeed, landed: false, chute: false,
  });
  audio.drop(); say('Crate away — watch the drift', 1.8);
}

function updateCrates(dt) {
  for (const crate of S.crates) {
    if (crate.landed) continue;
    crate.chute = crate.alt < 190;
    crate.vz = Math.max(crate.vz - 9.8 * dt, crate.chute ? -7.5 : -46);
    const drift = S.mission.wind * 2.4;
    crate.x += (crate.vx + drift) * dt; crate.y += crate.vy * dt; crate.alt += crate.vz * dt;
    crate.vx *= 1 - dt * (crate.chute ? 0.9 : 0.08);
    crate.vy *= 1 - dt * (crate.chute ? 0.9 : 0.08);
    const ground = terrainHeight(crate.x, crate.y);
    if (crate.alt <= ground + 2) {
      crate.alt = ground + 2; crate.landed = true;
      const pad = MAIL_PADS[S.done];
      const dist = pad ? Math.hypot(crate.x - pad.x, crate.y - pad.y) : 9999;
      burst(crate.x, crate.y, crate.alt + 6, dist < 95 ? '#7df0ff' : '#ffb35c', 20);
      if (pad && dist < 95) {
        const bullseye = dist < 34;
        S.done++; if (bullseye) S.perfect++;
        S.score += bullseye ? 420 : 260;
        audio.chime(bullseye);
        say(bullseye ? `BULLSEYE at ${pad.name} +420` : `Delivered to ${pad.name} +260`, 3);
        if (S.done >= S.mission.target) say('All mail delivered — land on runway 36', 4);
      } else {
        S.score = Math.max(0, S.score - 40);
        say(`Crate down ${Math.round(dist)} m from the pad — line up again`, 3);
      }
    }
  }
}

function checkRing() {
  if (S.mission.goal !== 'rings' || S.done >= S.mission.target) return;
  const ring = objectives()[S.done], p = S.plane;
  const dist = Math.hypot(p.x - ring.x, p.y - ring.y, (p.alt - ring.alt) * 1.15);
  if (dist < RING_RADIUS) {
    const centre = dist < 17;
    S.done++; if (centre) S.perfect++;
    S.score += centre ? 360 : 180;
    burst(ring.x, ring.y, ring.alt, centre ? '#ffd23e' : '#ffe9a8', centre ? 40 : 24);
    audio.chime(centre);
    say(centre ? `CENTRE HIT +360 · ring ${S.done}/${S.mission.target}` : `Ring ${S.done}/${S.mission.target} +180`,
      2.6);
    if (S.done >= S.mission.target) say('Course complete — bring her home to runway 36', 4);
  }
}

function readInput() {
  const input = { pitch: 0, roll: 0, throttle: 0, brake: false, fullThrottle: false, cutThrottle: false };
  if (keys.has('arrowup')) input.pitch += 1;
  if (keys.has('arrowdown')) input.pitch -= 1;
  if (keys.has('arrowleft') || keys.has('a')) input.roll -= 1;
  if (keys.has('arrowright') || keys.has('d')) input.roll += 1;
  if (keys.has('w')) input.throttle += 1;
  if (keys.has('s')) input.throttle -= 1;
  if (keys.has('shift')) input.fullThrottle = true;
  if (keys.has('control')) input.cutThrottle = true;
  if (keys.has('b')) input.brake = true;
  if (mouse.active && S.mode === 'fly') {
    // Mouse is a yoke: offset from centre banks and pitches the aeroplane.
    input.roll += clamp((mouse.x - W / 2) / 330, -1, 1);
    input.pitch += clamp((H * 0.52 - mouse.y) / 260, -1, 1) * 0.85;
  }
  input.pitch = clamp(input.pitch, -1, 1);
  input.roll = clamp(input.roll, -1, 1);
  return input;
}

function update(dt) {
  S.t += dt;
  for (const particle of S.particles) {
    particle.x += particle.vx * dt; particle.y += particle.vy * dt;
    particle.alt += particle.vz * dt; particle.vz -= 7 * dt; particle.life -= dt;
  }
  S.particles = S.particles.filter((p) => p.life > 0);
  if (S.mode !== 'fly' || S.paused) { audio.update(S.plane, false); return; }

  S.timeLeft -= dt;
  const env = { t: S.t, wind: S.mission.wind, storm: S.mission.storm, edgeWarn: false };
  const event = stepFlight(S.plane, readInput(), dt, env);
  const p = S.plane;
  if (env.edgeWarn) S.warning = 'TURN BACK — OPEN SEA';
  else if (p.stall) S.warning = '⚠ STALL — NOSE DOWN, POWER UP';
  else if (p.fuel <= 0 && p.airborne) S.warning = 'ENGINE STARVED — GLIDE HOME';
  else if (p.fuel < 18) S.warning = 'LOW FUEL';
  else if (!p.gear && p.alt < 120 && p.vspeed < -2) S.warning = 'GEAR UP — PRESS G';
  else S.warning = '';
  if ((p.stall || p.fuel < 12) && S.t - S.alarmAt > 1.1) { audio.alarm(); S.alarmAt = S.t; }

  if (event === 'liftoff' && !S.tookOff) { S.tookOff = true; say('Airborne! Gear up with G, chase the gold ring', 3.4); }
  if (event === 'rough') { p.damage = Math.min(100, p.damage + dt * 9); if (p.damage > 70) finish(false, 'BOGGED DOWN', 'The courier bogged down off the strip, mail undelivered and pride dented.', 'Off-strip'); }
  if (event === 'hard-landing') { p.damage = Math.min(100, p.damage + 22); audio.thud(true); say('Hard arrival — the airframe felt that', 3); }
  if (event === 'landing' || event === 'hard-landing') {
    audio.thud(event === 'hard-landing');
    if (S.done >= S.mission.target && S.tookOff) {
      const smooth = event === 'landing';
      S.score += smooth ? 500 : 220;
      finish(true, 'MAIL DELIVERED', smooth
        ? 'A greased touchdown on runway 36 as the lamps come on. The islands will eat, read and celebrate tonight.'
        : 'Home in one piece, if not exactly in one bounce. The mail is through and the lamps are lit.',
        smooth ? 'Greased +500' : 'Firm +220');
    } else if (S.tookOff) say('Down safe — objectives remain, take off again', 3);
  }
  if (event === 'field-landing') { p.damage = Math.min(100, p.damage + 14); audio.thud(true); say('Field landing. Taxi back or press R to restart', 3.4); }
  if (event === 'ditch') finish(false, 'DITCHED IN THE BAY', 'The Senja settled into the warm bay water. Boats are coming; the mail is swimming.', 'Water landing');
  if (event === 'belly') finish(false, 'BELLY LANDING', 'Sparks, then silence. She slid to a stop on her belly — gear checks save aeroplanes.', 'Gear-up');
  if (event === 'crash') {
    burst(p.x, p.y, p.alt + 8, '#ff8a5e', 46);
    finish(false, 'CRASHED AT DUSK', 'Too fast, too steep or too banked — the terrain always wins an argument. Fly the numbers next time.', 'Crashed');
  }
  if (p.damage >= 100 && S.mode === 'fly') finish(false, 'AIRFRAME GAVE UP', 'Too many hard knocks. The courier limped out of the sky and the sortie ended early.', 'Written off');
  if (S.timeLeft <= 0 && S.mode === 'fly') {
    finish(S.done >= S.mission.target, S.done >= S.mission.target ? 'HOME AFTER DARK' : 'DARKNESS WINS',
      S.done >= S.mission.target ? 'The course was flown; night caught the landing.' : 'The lamps came on and the route went unfinished. Dawn brings another sortie.',
      'Time expired');
  }
  checkRing(); updateCrates(dt);
  audio.update(p, true);
}

function drawScene() {
  const p = S.plane, proj = makeProjector(p);
  ctx.save();
  // Roll the world opposite the bank around the view centre.
  ctx.translate(W / 2, H * 0.46); ctx.rotate(-p.roll * 0.72); ctx.translate(-W / 2, -H * 0.46);
  ctx.save(); ctx.translate(-90, -90); ctx.scale((W + 180) / W, (H + 180) / H);
  drawSky(ctx, p, S.t, S.mission.storm);
  drawSea(ctx, p, proj, S.t);
  drawIslands(ctx, p, proj);
  drawRunway(ctx, proj, S.t);
  const list = objectives();
  list.forEach((obj, i) => {
    const state = i < S.done ? 'done' : i === S.done ? 'next' : 'later';
    if (S.mission.goal === 'drops') drawMailPad(ctx, obj, proj, state, S.t);
    else drawRing(ctx, obj, proj, state, S.t);
  });
  for (const crate of S.crates) drawCrate(ctx, crate, proj);
  for (const particle of S.particles) {
    const pp = proj.project(particle.x, particle.y, particle.alt);
    if (!pp) continue;
    ctx.globalAlpha = clamp(particle.life, 0, 1);
    ctx.fillStyle = particle.colour;
    ctx.beginPath(); ctx.arc(pp.x, pp.y, clamp(pp.scale * 9, 2, 9), 0, 7); ctx.fill();
    ctx.globalAlpha = 1;
  }
  drawClouds(ctx, p, proj, S.mission.storm);
  ctx.restore(); ctx.restore();
  drawAircraft(ctx, p, S.t);
}

function drawCrate(ctx2, crate, proj) {
  const p = proj.project(crate.x, crate.y, crate.alt);
  if (!p) return;
  const s = clamp(p.scale * 22, 4, 54);
  if (crate.chute && !crate.landed) {
    ctx2.fillStyle = '#ff8a5e';
    ctx2.beginPath(); ctx2.ellipse(p.x, p.y - s * 1.15, s * 0.95, s * 0.42, 0, Math.PI, 0); ctx2.fill();
    ctx2.strokeStyle = 'rgba(255,255,255,.8)'; ctx2.lineWidth = 1.6;
    ctx2.beginPath(); ctx2.moveTo(p.x - s * 0.9, p.y - s * 1.1); ctx2.lineTo(p.x, p.y);
    ctx2.moveTo(p.x + s * 0.9, p.y - s * 1.1); ctx2.lineTo(p.x, p.y); ctx2.stroke();
  }
  ctx2.fillStyle = '#b07a3e'; ctx2.fillRect(p.x - s / 2, p.y - s / 2, s, s * 0.82);
  ctx2.strokeStyle = '#6e4a22'; ctx2.lineWidth = 2; ctx2.strokeRect(p.x - s / 2, p.y - s / 2, s, s * 0.82);
  ctx2.fillStyle = '#fff4e0'; ctx2.font = `bold ${Math.max(8, s * 0.42)}px system-ui`; ctx2.textAlign = 'center';
  ctx2.fillText('✉', p.x, p.y + s * 0.18);
}

function hudState() {
  const target = currentTarget(), p = S.plane;
  const bearing = wrapAngle(Math.atan2(target.x - p.x, target.y - p.y) - p.heading);
  const dist = Math.round(Math.hypot(target.x - p.x, target.y - p.y));
  const mins = Math.max(0, Math.floor(S.timeLeft / 60)), secs = Math.max(0, Math.floor(S.timeLeft % 60));
  const label = S.done >= S.mission.target ? 'LAND RUNWAY 36' :
    S.mission.goal === 'drops' ? `DROP ${S.done + 1}/${S.mission.target} · ${target.name}` : `RING ${S.done + 1}/${S.mission.target}`;
  return {
    missionName: `${S.mission.short} · score ${S.score.toLocaleString('en-US')}`,
    objective: `${label} · ${dist} m`,
    banner: S.t < S.bannerUntil ? S.banner : '',
    warning: S.warning, t: S.t, target, targetBearing: bearing,
    clock: `⏱ ${mins}:${String(secs).padStart(2, '0')}`,
    cargoLabel: S.mission.goal === 'drops' ? 'MAIL CRATES DELIVERED' : 'GOLDEN RINGS THREADED',
    cargoValue: `${S.done} / ${S.mission.target}`,
    cargoSub: S.perfect ? `${S.perfect} perfect · fuel ${Math.round(p.fuel)}%` : `fuel ${Math.round(p.fuel)}% · damage ${Math.round(p.damage)}%`,
  };
}

function draw() {
  drawScene();
  if (S.mode === 'title') { drawTitle(ctx, S.selected, S.t); return; }
  const state = hudState();
  drawHud(ctx, S.plane, state);
  drawPanel(ctx, S.plane, state);
  if (S.paused) drawPause(ctx);
  if (S.mode === 'debrief' && S.result) drawDebrief(ctx, S.result);
}

// Deterministic screenshot poses: real game state, frozen at a good frame.
function poseShot(name) {
  S.t = 12.4;
  if (name === 'title') {
    S.mode = 'title'; S.selected = 1;
    Object.assign(S.plane, { x: -260, y: -1050, alt: 330, heading: 0.16, pitch: 0.05, roll: -0.14, speed: 52, throttle: 0.72, gear: false, airborne: true, fuel: 88 });
  } else if (name === 'mail') {
    startMission(1); S.done = 1; S.perfect = 1; S.score = 680; S.timeLeft = 271;
    Object.assign(S.plane, { x: 1020, y: 720, alt: 248, heading: 0.74, pitch: 0.02, roll: 0.24, speed: 47, throttle: 0.58, gear: false, airborne: true, fuel: 74, vspeed: 2 });
    S.crates = [{ x: 1330, y: 1040, alt: 145, vx: 10, vy: 12, vz: -7, landed: false, chute: true }];
    say('Crate away — lead the lit pad', 99);
  } else if (name === 'debrief') {
    startMission(0); S.done = 8; S.perfect = 3; S.score = 2140; S.timeLeft = 96;
    Object.assign(S.plane, { x: 0, y: 120, alt: 7, heading: 0, pitch: 0, roll: 0, speed: 18, throttle: 0.12, gear: true, airborne: false, fuel: 41, damage: 6 });
    finish(true, 'MAIL DELIVERED', 'A greased touchdown on runway 36 as the lamps come on. The islands will eat, read and celebrate tonight.', 'Greased +500');
  } else { // chase — the cover: ring + runway ahead over recognisable terrain
    startMission(0); S.done = 0; S.perfect = 0; S.score = 0; S.timeLeft = 262;
    Object.assign(S.plane, { x: -150, y: 860, alt: 222, heading: 0.07, pitch: 0.05, roll: -0.16, speed: 56, throttle: 0.78, gear: false, airborne: true, fuel: 91, vspeed: 5 });
    say('Ring 1 ahead — centre hits pay triple', 99);
  }
  draw();
  window.__shotReady = true;
  statusEl.textContent = `Sayap Senja ${name} screenshot ready`;
}

addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
  keys.add(key);
  audio.start();
  if (key === '1' || key === '2' || key === '3') {
    const index = Number(key) - 1;
    if (S.mode === 'fly') startMission(index); else { S.selected = index; if (S.mode === 'debrief') startMission(index); }
  }
  if (key === 'enter') {
    if (S.mode === 'title') startMission(S.selected);
    else if (S.mode === 'debrief') startMission(S.selected);
  }
  if (key === 'escape') { S.mode = 'title'; S.result = null; }
  if (key === 'r' && S.mode !== 'title') startMission(S.selected);
  if (key === 'p' && S.mode === 'fly') S.paused = !S.paused;
  if (key === 'm') { audio.muted = !audio.muted; say(audio.muted ? 'Sound off' : 'Sound on', 1.4); }
  if (key === 'g' && S.mode === 'fly' && S.plane.airborne) {
    S.plane.gear = !S.plane.gear;
    say(S.plane.gear ? 'Gear down — three greens' : 'Gear up — cleaner, faster', 1.8);
    audio.tone(660, 0.18, 'triangle', 0.07);
  }
  if (key === ' ' && !event.repeat) dropCrate();
});
addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));
canvas.addEventListener('mousemove', (event) => {
  const rect = canvas.getBoundingClientRect();
  mouse.x = (event.clientX - rect.left) / rect.width * W;
  mouse.y = (event.clientY - rect.top) / rect.height * H;
  mouse.active = true;
});
canvas.addEventListener('mouseleave', () => { mouse.active = false; });
canvas.addEventListener('click', () => {
  audio.start();
  if (S.mode === 'title') {
    const index = clamp(Math.floor((mouse.x - 120) / 368), 0, 2);
    if (mouse.y > 282 && mouse.y < 478) S.selected = index;
    startMission(S.selected);
  } else if (S.mode === 'debrief') startMission(S.selected);
  else dropCrate();
});

// Title backdrop: the courier already airborne over the bay at dusk.
Object.assign(S.plane, { x: -260, y: -1050, alt: 330, heading: 0.16, pitch: 0.05, roll: -0.14, speed: 52, throttle: 0.72, gear: false, airborne: true, fuel: 88 });
statusEl.textContent = 'Sayap Senja — Dusk Wing Courier. Press Enter to fly.';
window.__senja = { S, startMission, dropCrate, headingDeg };

if (shot) poseShot(shot);
else {
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (S.mode === 'title') { S.t += dt; S.plane.roll = -0.14 + Math.sin(S.t * 0.5) * 0.05; }
    else update(dt);
    draw();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  window.__shotReady = true;
}
