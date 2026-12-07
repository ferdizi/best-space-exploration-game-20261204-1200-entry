// NULLWIND CARTOGRAPHER v2 — tuning and world data.
// One job: every number the game balances on, in one place.

export const CANVAS_W = 1280;
export const CANVAS_H = 800;
export const MAP_W = 880; // map region: x 0..880. HUD panel: x 880..1280.
export const SEED = 7;

// --- fuel economy (tuned so a greedy direct route strands, a planned lane route wins) ---
export const FUEL_START = 100;
export const FUEL_MAX = 100;
export const SCAN_COST = 8; // fuel per scan
export const SCAN_COST_HAZARD = 12; // THREN costs more: lava hazard
export const SCAN_TIME = 1.2; // seconds the scan ring takes to close
export const SCAN_RANGE = 170; // px: must be this close to scan
export const BURN_NORMAL = 0.04; // fuel per px flown off-lane
export const BURN_LANE = 0.016; // fuel per px flown on a nullwind lane (-60%)
export const STATION_REFUEL = 60; // dock at Nullwind Station
export const STATION_TANK = 180; // the station's own tank: finite, so docking can't be farmed
export const DOCK_RANGE = 46; // px: close enough to dock
export const LOW_FUEL_WARN = 15; // alarm below this

// --- ship ---
export const SHIP_ACCEL = 260; // px/s^2 while thrusting
export const SHIP_MAX_SPEED = 175;
export const SHIP_DRAG = 0.55; // 1/s velocity decay
export const AUTO_MAX_SPEED = 155;
export const ARRIVE_DIST = 34; // autopilot starts braking inside this
export const SETTLE_DIST = 14; // autopilot counts as arrived inside this

// --- lanes: scanning charts a lane to the nearest charted anchor ---
export const LANE_WIDTH = 60; // px: flight within this of a lane segment counts as on-lane

// --- the sector: 8 original worlds + the station. Salvage sums to 109. ---
export const PLANETS = [
  { id: 'veyl', name: 'VEYL', kind: 'Ice world', x: 220, y: 200, r: 34, salvage: 12, hazard: false, color: '#bfe3f2', dark: '#7fb2cc' },
  { id: 'karnash', name: 'KARNASH', kind: 'Fuel depot', x: 420, y: 110, r: 44, salvage: 8, hazard: false, color: '#f0b26b', dark: '#c98a4b', fuelBonus: 30 },
  { id: 'merid', name: 'MERID', kind: 'Crystal world', x: 700, y: 160, r: 30, salvage: 18, hazard: false, color: '#c9a7f5', dark: '#9a76d6' },
  { id: 'thren', name: 'THREN', kind: 'Lava world', x: 560, y: 380, r: 32, salvage: 16, hazard: true, color: '#ff9a5c', dark: '#d95f2e' },
  { id: 'relic', name: 'RELIC KETH', kind: 'Ancient relic', x: 740, y: 480, r: 30, salvage: 22, hazard: false, color: '#8fe3c0', dark: '#4fae86' },
  { id: 'ilo9', name: 'ILO-9', kind: 'Rock world', x: 210, y: 590, r: 30, salvage: 10, hazard: false, color: '#d8cdbd', dark: '#a89a85' },
  { id: 'ossa', name: 'OSSA', kind: 'Ocean world', x: 420, y: 660, r: 36, salvage: 14, hazard: false, color: '#6fc3ff', dark: '#3f8fd2' },
  { id: 'dune', name: 'DUNE VARR', kind: 'Desert world', x: 640, y: 640, r: 32, salvage: 9, hazard: false, color: '#e8cf8f', dark: '#c2a05e' },
];
export const STATION = { name: 'NULLWIND STATION', sub: 'REFUEL HERE', x: 80, y: 400, r: 26 };

export const GOLD = '#f2c14e';
export const CYAN = '#57e6d9';
export const FUEL_GREEN = '#58d68d';
export const SALVAGE_BLUE = '#6fc3ff';
export const PANEL = '#0b1120';
export const PANEL_LINE = '#1d2a44';
export const TEXT = '#dfe6f2';
export const DIM = '#8fa0b8';
