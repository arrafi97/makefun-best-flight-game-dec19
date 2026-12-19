// Sayap Senja — Dusk Wing Courier. All tuning constants live here so the
// physics, renderer and missions agree on one world.
export const W = 1280, H = 720;
export const DEG = Math.PI / 180;
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const headingDeg = (h) => ((h / DEG) % 360 + 360) % 360;

// The home strip: runway 36, pointing north (+y), threshold at the origin.
export const RUNWAY = { x: 0, y0: -420, y1: 520, halfWidth: 26, heading: 0 };
export const STALL_SPEED = 23;        // m/s — below this the wing lets go
export const MAX_SPEED = 92;
export const CEILING = 1450;          // m
export const WORLD_R = 5200;          // soft edge of the archipelago

// Three sorties, one aeroplane. Each is a different decision problem:
// precision gates, cargo drops under drift, then weather and a clock.
export const MISSIONS = [
  {
    id: 'rings', name: '1 · RING RUN AT DUSK', short: 'Ring Run',
    brief: 'Thread 8 golden rings over the bay, then land on runway 36.',
    goal: 'rings', target: 8, time: 300, fuel: 100, wind: 0.6, storm: false,
    pay: 'Precision pays: centre hits earn triple.',
  },
  {
    id: 'mail', name: '2 · ISLAND MAIL DROP', short: 'Island Mail',
    brief: 'Drop 5 mail crates onto the lit pads. Lead the target — crates drift.',
    goal: 'drops', target: 5, time: 360, fuel: 100, wind: 1.6, storm: false,
    pay: 'SPACE releases a crate. Low and slow drops truest.',
  },
  {
    id: 'storm', name: '3 · STORM DASH', short: 'Storm Dash',
    brief: '6 rings inside a squall line. Gusts shove you; fuel burns fast.',
    goal: 'rings', target: 6, time: 210, fuel: 78, wind: 4.2, storm: true,
    pay: 'Ride the gusts, guard the throttle, get home.',
  },
];

export const GRADES = [
  [2600, 'S — Dusk Ace'], [1900, 'A — Harbour Captain'], [1300, 'B — Steady Courier'],
  [800, 'C — Fair-weather Pilot'], [0, 'D — The Sea Keeps Secrets'],
];
export function gradeFor(score) {
  for (const [min, label] of GRADES) if (score >= min) return label;
  return GRADES[GRADES.length - 1][1];
}
