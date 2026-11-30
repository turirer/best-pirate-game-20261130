// Every tuning number, port, good and colour in one place. The logical
// canvas is 1280x720; the world is a charted sea of 6000x4800 paces.

export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 6000, height: 4800 };
export const STEP = 1 / 60;

export const SAIL_NAMES = ['Furled', 'Half', 'Full', 'All canvas'];

export const SHIP = {
  maxSpeed: 210,
  turnRate: 1.15,
  accel: 60,
  radius: 26,
  broadsideRange: 440,
  broadsideHalfArc: 0.52,
  reloadSeconds: 2.6,
  ballSpeed: 540,
};

export const GOODS = [
  { id: 'rum', name: 'Rum', base: 14, weight: 2 },
  { id: 'timber', name: 'Timber', base: 8, weight: 3 },
  { id: 'coffee', name: 'Coffee', base: 22, weight: 1 },
  { id: 'silk', name: 'Silk', base: 38, weight: 1 },
  { id: 'spice', name: 'Spice', base: 30, weight: 1 },
];

export const PORT_DEFS = [
  { name: 'Port Mercy', x: 900, y: 1380, tint: '#e8b34b' },
  { name: 'Brinehaven', x: 4700, y: 1100, tint: '#7fd1a8' },
  { name: 'Saltcove', x: 1500, y: 3900, tint: '#e88a6b' },
  { name: 'Gullwatch', x: 4900, y: 3700, tint: '#9db8e8' },
];

export const UPGRADES = [
  { id: 'crew', name: 'Hire crew', cost: 60, note: 'faster reload, braver guns' },
  { id: 'cannons', name: 'Add a cannon', cost: 110, note: 'one more gun per broadside' },
  { id: 'canvas', name: 'Better canvas', cost: 90, note: 'more speed on every point of sail' },
  { id: 'hull', name: 'Reinforce hull', cost: 100, note: '+25 max hull and repairs 25' },
  { id: 'repair', name: 'Repair hull', cost: 40, note: 'patch 40 hull' },
];

export const PALETTE = {
  deepSea: '#0e2f45',
  sea: '#14506e',
  seaLight: '#1c6b8c',
  foam: '#cfe8ef',
  sand: '#e3c98f',
  island: '#7fae5c',
  ink: '#10202c',
  parchment: '#f2e3bd',
  parchmentDark: '#d9c48f',
  gold: '#e8b34b',
  hullWood: '#6b4630',
  deckWood: '#9a6b44',
  sailCloth: '#f5eedd',
  navyTrim: '#2b4a7a',
  pirateCloth: '#2e2a33',
  text: '#f4ecd8',
  muted: '#b9c6c9',
  danger: '#e5534b',
  good: '#7fd1a8',
};

export const FONT = 'Georgia, "Times New Roman", serif';
export const FONT_UI = 'system-ui, -apple-system, "Segoe UI", sans-serif';
