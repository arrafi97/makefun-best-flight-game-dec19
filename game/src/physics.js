// Flight model: throttle, pitch and roll discipline. Speed is energy —
// climb and you bleed it, dive and you gain it, bank and the nose drops
// unless you pull. Stall, ground effect, gusts, fuel and damage included.
import { clamp, wrapAngle, STALL_SPEED, MAX_SPEED, CEILING, RUNWAY, WORLD_R } from './config.js';
import { terrainHeight, STORM_CELLS } from './world.js';

export function newPlane() {
  return {
    x: RUNWAY.x, y: RUNWAY.y0 + 60, alt: 4, heading: 0, pitch: 0, roll: 0,
    speed: 0, throttle: 0, vspeed: 0, gear: true, airborne: false,
    fuel: 100, damage: 0, stall: false, gust: 0,
  };
}

export function stepFlight(p, input, dt, env) {
  // Throttle lever moves like a real quadrant: it stays where you leave it.
  p.throttle = clamp(p.throttle + input.throttle * dt * 0.55, 0, 1);
  if (input.fullThrottle) p.throttle = clamp(p.throttle + dt * 1.4, 0, 1);
  if (input.cutThrottle) p.throttle = clamp(p.throttle - dt * 1.8, 0, 1);

  // Control authority grows with airspeed; at taxi speed the rudder rules.
  const authority = clamp(p.speed / 42, 0.12, 1);
  p.roll += ((input.roll * 0.95) - p.roll) * Math.min(1, dt * 3.2 * authority + dt * 0.4);
  const pitchTarget = input.pitch * 0.42;
  p.pitch += (pitchTarget - p.pitch) * Math.min(1, dt * 2.6 * authority + dt * 0.3);
  if (!p.airborne) { p.pitch = clamp(p.pitch, -0.02, 0.16); p.roll *= 0.8; }

  // Gusts: deterministic sine weather, stronger inside squall cells.
  let storminess = 0;
  if (env.storm) for (const c of STORM_CELLS) {
    const d = Math.hypot(p.x - c.x, p.y - c.y);
    storminess = Math.max(storminess, clamp(1 - d / c.r, 0, 1));
  }
  p.gust = env.wind * (0.6 + storminess * 2.4) * Math.sin(env.t * 0.9 + p.x * 0.002);
  p.roll += p.gust * dt * 0.05;
  p.pitch += Math.sin(env.t * 1.7 + p.y * 0.003) * storminess * dt * 0.10;

  // Energy: thrust - drag - gravity along the flight path.
  const thrust = p.throttle * 15.5 * (p.fuel > 0 ? 1 : 0);
  const drag = 0.0016 * p.speed * p.speed + Math.abs(p.roll) * 1.1 + (p.gear ? 0.55 : 0);
  const gravity = Math.sin(p.pitch) * 9.8;
  p.speed = clamp(p.speed + (thrust - drag - gravity) * dt, 0, MAX_SPEED);
  if (input.brake && !p.airborne) p.speed = Math.max(0, p.speed - 14 * dt);
  if (input.brake && p.airborne) p.speed = Math.max(18, p.speed - 7 * dt);

  p.stall = p.airborne && p.speed < STALL_SPEED;
  if (p.stall) { p.pitch -= dt * 0.55; p.roll += Math.sin(env.t * 6) * dt * 0.35; }

  // Heading from bank; vertical speed from pitch and lift.
  if (p.airborne) p.heading = wrapAngle(p.heading + Math.tan(clamp(p.roll, -1, 1)) * 9.8 / Math.max(24, p.speed) * dt);
  else p.heading = wrapAngle(p.heading + input.roll * dt * 0.35 * clamp(p.speed / 12, 0, 1));

  const lift = clamp((p.speed - 17) / 26, 0, 1.15);
  p.vspeed = p.airborne || p.speed > 26
    ? Math.sin(p.pitch) * p.speed * lift - (p.stall ? 7.5 : 0) - Math.abs(p.roll) * 2.2
    : 0;
  const ground = terrainHeight(p.x, p.y);
  p.alt += p.vspeed * dt;
  if (p.alt > CEILING) { p.alt = CEILING; p.vspeed = Math.min(p.vspeed, 0); }

  const fwd = Math.cos(p.pitch) * p.speed;
  p.x += Math.sin(p.heading) * fwd * dt + p.gust * dt * 0.35;
  p.y += Math.cos(p.heading) * fwd * dt;

  // Soft world edge: a gentle headwind turns you back to the islands.
  const rr = Math.hypot(p.x, p.y - 1200);
  if (rr > WORLD_R) { p.x *= WORLD_R / rr; p.y = 1200 + (p.y - 1200) * WORLD_R / rr; env.edgeWarn = true; }

  p.fuel = Math.max(0, p.fuel - dt * (0.32 + p.throttle * 1.05) * (env.storm ? 1.35 : 1));

  // Liftoff the moment speed and pitch say the wing is flying, even if
  // this step already carried the aeroplane above the strip.
  if (!p.airborne && p.speed > 31 && p.pitch > 0.05 && p.alt >= ground + 3) {
    p.airborne = true; return 'liftoff';
  }
  // Ground contact decides taxi, landing quality or crash.
  let event = null;
  if (p.alt <= ground + 3.2) {
    const onRunway = Math.abs(p.x - RUNWAY.x) < RUNWAY.halfWidth + 6 && p.y > RUNWAY.y0 && p.y < RUNWAY.y1;
    const aligned = Math.abs(wrapAngle(p.heading)) < 0.22 || Math.abs(Math.abs(wrapAngle(p.heading)) - Math.PI) < 0.22;
    if (!p.airborne) {
      p.alt = ground + 3.2;
      if (p.speed > 31 && p.pitch > 0.05) { p.airborne = true; event = 'liftoff'; }
      else if (!onRunway && p.speed > 16) event = 'rough';
    } else if (p.vspeed < -9 || Math.abs(p.roll) > 0.55 || (p.speed > 58 && !onRunway)) {
      event = 'crash';
    } else if (onRunway && aligned && p.gear) {
      p.airborne = false; p.alt = ground + 3.2; p.pitch = 0; p.roll = 0;
      event = p.vspeed < -4.5 ? 'hard-landing' : 'landing';
    } else if (!p.gear) {
      event = 'belly';
    } else {
      p.airborne = false; p.alt = ground + 3.2; p.pitch = 0; p.roll = 0;
      event = ground < 2 ? 'ditch' : 'field-landing';
    }
  }
  if (p.airborne && p.alt > ground + 14) p.airborne = true;
  return event;
}
