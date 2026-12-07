// NULLWIND CARTOGRAPHER v2 — the game loop and state machine.
// One job: wire input, ship, scanner, sector and rendering together.

import { CANVAS_W, CANVAS_H, FUEL_MAX, STATION_REFUEL, STATION_TANK, DOCK_RANGE, LOW_FUEL_WARN, SCAN_RANGE } from './config.js';
import { makeSector, resolveScan, scanCostOf, chartedPct, nearestAnchor } from './sector.js';
import { makeShip, updateShip } from './ship.js';
import { makeScanner, startScan, updateScanner } from './scan.js';
import { makeSound, ensureSound, setThrustHum, playPing, playChime, playClunk, playAlarm } from './sound.js';
import { makeLog, addLog } from './log.js';
import { makeBackground, render } from './render.js';
import { makeInput, bindInput } from './input.js';
import { stagedShot } from './shots.js';

const params = new URLSearchParams(location.search);
const staged = params.get('shot');

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function freshRun() {
  const sector = makeSector();
  return {
    sector,
    ship: makeShip(120, 400),
    scanner: makeScanner(),
    log: makeLog(),
    sound: makeSound(),
    input: makeInput(),
    background: makeBackground(),
    fuel: 100,
    time: 0,
    phase: 'title', // title | playing | won | lost
    card: null,
    cardT: 0,
    stationFuel: STATION_TANK, // the station's own tank: finite, so docking can't be farmed
    docked: true, // the ship starts beside the station: it must leave dock range before it can dock
    alarmT: 0,
  };
}

let g;
if (staged) {
  const s = stagedShot(staged);
  g = freshRun();
  g.sector = s.sector;
  g.ship = s.ship;
  g.log = s.log;
  g.fuel = s.fuel;
  g.time = s.time;
  g.card = s.card;
  g.phase = staged === 'start' ? 'title' : staged === 'end' ? 'won' : 'playing';
  g.staged = true;
} else {
  g = freshRun();
}
bindInput(g.input, canvas);

function restart() {
  const keepSound = g.sound;
  g = freshRun();
  g.sound = keepSound;
  g.phase = 'playing';
  bindInput(g.input, canvas);
}

let spaceDown = false;
window.addEventListener('keydown', (e) => {
  if (e.code === 'Space' && !spaceDown) {
    spaceDown = true;
    if (g.phase === 'playing') tryScan();
  }
  if (e.code === 'KeyR' && (g.phase === 'won' || g.phase === 'lost' || g.phase === 'playing')) restart();
  if (e.code === 'KeyM') {
    g.sound.muted = !g.sound.muted;
    setThrustHum(g.sound, false);
  }
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'Space') spaceDown = false;
});

function tryScan() {
  if (g.fuel <= 0) return;
  const ok = startScan(g.scanner, g.sector.planets, g.ship.x, g.ship.y, SCAN_RANGE, g.ship.target);
  if (!ok) return;
  const cost = scanCostOf(g.scanner.target);
  g.fuel = Math.max(0, g.fuel - cost);
  playPing(g.sound);
}

function onScanFound(planet) {
  const anchor = nearestAnchor(g.sector, planet);
  const res = resolveScan(g.sector, planet, anchor);
  g.fuel = Math.min(FUEL_MAX, g.fuel + res.fuelGain);
  let text = `${planet.name} — ${planet.kind}, +${planet.salvage} salvage`;
  if (res.fuelGain) text += `, +${res.fuelGain} fuel`;
  addLog(g.log, text);
  if (res.laneText) addLog(g.log, res.laneText);
  g.card = {
    name: planet.name, kind: planet.kind, salvage: planet.salvage,
    fuelGain: res.fuelGain, pct: chartedPct(g.sector), laneText: res.laneText,
  };
  g.cardT = 3.5;
  playChime(g.sound);
  if (g.sector.chartedCount === g.sector.planets.length) {
    g.phase = 'won';
    setThrustHum(g.sound, false);
  }
}

function update(dt) {
  if (g.phase === 'title') {
    if (g.input.anyKey) {
      ensureSound(g.sound);
      g.phase = 'playing';
    }
    g.input.anyKey = false;
    g.input.clicked = null;
    return;
  }
  if (g.phase === 'won' || g.phase === 'lost') {
    g.input.anyKey = false;
    g.input.clicked = null;
    setThrustHum(g.sound, false);
    return;
  }
  g.time += dt;

  // Click: a planet or the station becomes the autopilot target; empty space stops the ship.
  if (g.input.clicked) {
    ensureSound(g.sound);
    const c = g.input.clicked;
    const hit = [...g.sector.planets, g.sector.station].find((p) => Math.hypot(p.x - c.x, p.y - c.y) <= p.r + 14);
    if (hit) g.ship.target = { x: hit.x, y: hit.y };
    else g.ship.target = null;
    g.input.clicked = null;
  }
  g.input.anyKey = false;

  const burn = updateShip(g.ship, dt, g.input, g.sector.lanes);
  g.fuel = Math.max(0, g.fuel - burn);
  setThrustHum(g.sound, g.ship.thrusting);

  // Docking: arriving at the station refuels from its finite tank.
  const dStation = Math.hypot(g.ship.x - g.sector.station.x, g.ship.y - g.sector.station.y);
  if (dStation <= DOCK_RANGE && !g.docked && g.stationFuel > 0 && g.fuel < FUEL_MAX) {
    const gain = Math.min(STATION_REFUEL, g.stationFuel, FUEL_MAX - g.fuel);
    g.stationFuel -= gain;
    g.fuel += gain;
    g.docked = true;
    addLog(g.log, `Docked: +${Math.round(gain)} fuel (station ${Math.round(g.stationFuel)} left)`);
    playClunk(g.sound);
  }
  if (dStation > DOCK_RANGE + 60) g.docked = false;

  const found = updateScanner(g.scanner, dt);
  if (found) onScanFound(found);

  if (g.cardT > 0) {
    g.cardT -= dt;
    if (g.cardT <= 0) g.card = null;
  }

  if (g.fuel <= LOW_FUEL_WARN && g.fuel > 0) {
    g.alarmT -= dt;
    if (g.alarmT <= 0) {
      playAlarm(g.sound);
      g.alarmT = 1.2;
    }
  }

  if (g.fuel <= 0) {
    g.phase = 'lost';
    setThrustHum(g.sound, false);
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!g.staged) update(dt);
  render(ctx, g);
  requestAnimationFrame(frame);
}

// Debug hook for the playtest driver: read-only state, never used by the game.
window.__nullwind = {
  get state() {
    return {
      phase: g.phase,
      fuel: Math.round(g.fuel * 10) / 10,
      salvage: g.sector.salvage,
      charted: g.sector.chartedCount,
      lanes: g.sector.lanesCharted,
      lastLane: g.sector.lanes.length ? `${g.sector.lanes[g.sector.lanes.length - 1].a.name} to ${g.sector.lanes[g.sector.lanes.length - 1].b.name}` : null,
      stationFuel: g.stationFuel,
      log: [...g.log.entries],
      ship: { x: Math.round(g.ship.x), y: Math.round(g.ship.y), onLane: g.ship.onLane },
      time: Math.round(g.time),
    };
  },
};

canvas.width = CANVAS_W;
canvas.height = CANVAS_H;
requestAnimationFrame(frame);
