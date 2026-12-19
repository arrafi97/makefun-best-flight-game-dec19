// The archipelago: hand-placed islands, a volcano, harbour town, ring
// courses, mail pads and squall cells. Deterministic — no Math.random —
// so every screenshot and every replay shows the same dusk.
import { RUNWAY } from './config.js';

function island(name, cx, cy, rx, ry, peak, tone, seed) {
  const pts = [];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const wob = 1 + 0.22 * Math.sin(a * 3 + seed) + 0.12 * Math.sin(a * 5 + seed * 2);
    pts.push([cx + Math.cos(a) * rx * wob, cy + Math.sin(a) * ry * wob]);
  }
  return { name, cx, cy, rx, ry, peak, tone, pts };
}

export const ISLANDS = [
  island('Home Island', 0, 60, 980, 1250, 46, '#3f7d4e', 1.7),
  island('Palm Cay', -1750, 1500, 720, 560, 38, '#478a52', 4.1),
  island('Turtle Isle', 1650, 1350, 820, 640, 52, '#3a7a55', 2.3),
  island('Volcano Isle', -900, 3300, 1050, 900, 420, '#4a6b4f', 5.9),
  island('Lantern Rock', 1500, 3200, 640, 520, 90, '#527a4a', 0.6),
  island('South Reef', -1400, -1500, 780, 600, 30, '#438254', 3.4),
  island('Gull Spit', 1450, -1350, 700, 500, 26, '#4c8a50', 6.2),
  island('Far Atoll', 200, 4600, 900, 620, 34, '#3f7d5c', 2.9),
];

// Terrain height in metres: smooth domes over each island, sea at 0,
// flattened around the runway so the strip sits on a level apron.
export function terrainHeight(x, y) {
  let h = 0;
  for (const isle of ISLANDS) {
    const dx = (x - isle.cx) / isle.rx, dy = (y - isle.cy) / isle.ry;
    const d2 = dx * dx + dy * dy;
    if (d2 < 1.44) h = Math.max(h, isle.peak * Math.max(0, 1 - d2) ** 1.4);
  }
  const nearStrip = Math.abs(x - RUNWAY.x) < 260 && y > RUNWAY.y0 - 320 && y < RUNWAY.y1 + 420;
  if (nearStrip) h = Math.min(h, 3);
  return h;
}
export function overLand(x, y) { return terrainHeight(x, y) > 2.5; }

// Ring courses. The first ring sits dead ahead of the climb-out so the
// cover frame always shows a target; later rings ask for real turns.
export const RING_COURSE = [
  { x: 0, y: 1500, alt: 210 }, { x: -620, y: 2150, alt: 300 },
  { x: -1500, y: 1750, alt: 380 }, { x: -1750, y: 900, alt: 300 },
  { x: -700, y: 250, alt: 240 }, { x: 650, y: -150, alt: 280 },
  { x: 1550, y: 700, alt: 360 }, { x: 900, y: 1650, alt: 300 },
];
export const STORM_COURSE = [
  { x: 0, y: 1450, alt: 260 }, { x: 800, y: 2200, alt: 420 },
  { x: 1600, y: 3000, alt: 520 }, { x: 500, y: 3600, alt: 460 },
  { x: -800, y: 3000, alt: 500 }, { x: -500, y: 1800, alt: 340 },
];
export const RING_RADIUS = 46;

// Mail pads on beaches and one harbour roof; each is a lit circle.
export const MAIL_PADS = [
  { x: -1650, y: 1420, name: 'Palm Cay post' }, { x: 1580, y: 1280, name: 'Turtle harbour' },
  { x: 1420, y: -1280, name: 'Gull Spit light' }, { x: -1320, y: -1420, name: 'South Reef village' },
  { x: 1450, y: 3120, name: 'Lantern Rock' },
];

// Squall cells for Storm Dash: dark towers with rain veils.
export const STORM_CELLS = [
  { x: 900, y: 2500, r: 620 }, { x: 300, y: 3500, r: 720 },
  { x: -700, y: 2700, r: 560 }, { x: 1700, y: 1700, r: 480 },
];

// Harbour town: warm windows that read at dusk, placed on Home Island.
export const TOWN = [];
for (let i = 0; i < 46; i++) {
  const a = i * 2.39996, r = 120 + (i * 67) % 520;
  TOWN.push({ x: 420 + Math.cos(a) * r * 0.9, y: -620 + Math.sin(a) * r * 0.55, h: 14 + (i * 13) % 34 });
}
// Boats with wakes on the bay, and palms dotted on the beaches.
export const BOATS = [
  { x: -700, y: 1050, a: 0.7 }, { x: 820, y: 900, a: -0.4 }, { x: -1100, y: -500, a: 1.9 },
  { x: 1050, y: -700, a: 2.6 }, { x: 300, y: 2500, a: 0.2 },
];
export const PALMS = [];
for (const isle of ISLANDS) {
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4 + isle.cx * 0.001;
    PALMS.push({ x: isle.cx + Math.cos(a) * isle.rx * 0.72, y: isle.cy + Math.sin(a) * isle.ry * 0.72, s: 0.8 + (i % 5) * 0.14 });
  }
}
export const CLOUDS = [];
for (let i = 0; i < 34; i++) {
  CLOUDS.push({ x: -4200 + (i * 613) % 8400, y: -2600 + (i * 977) % 7600, alt: 620 + (i * 53) % 520, s: 180 + (i * 37) % 260 });
}
