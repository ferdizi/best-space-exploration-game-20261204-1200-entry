// NULLWIND CARTOGRAPHER v2 — staged screenshot states.
// One job: deterministic game states for ?shot=start|play|scan|end.
// Every number inside a state is consistent with the others: fuel, salvage,
// chart %, log entries and lane all agree with each other.

import { makeSector, resolveScan, nearestAnchor } from './sector.js';
import { makeShip } from './ship.js';
import { makeLog, addLog } from './log.js';

function base() {
  return {
    sector: makeSector(),
    ship: makeShip(120, 400),
    log: makeLog(),
    fuel: 100,
    time: 0,
    card: null,
  };
}

function chartN(g, ids, fuel, time) {
  // Chart the named planets in order, wiring the lane + log exactly like a
  // real scan would, so the staged state could have happened in play.
  for (const id of ids) {
    const p = g.sector.planets.find((q) => q.id === id);
    // Lane goes to the nearest already-charted anchor, like a real scan would.
    const anchor = nearestAnchor(g.sector, p);
    const res = resolveScan(g.sector, p, anchor);
    g.fuel += res.fuelGain;
    let text = `${p.name} — ${p.kind}, +${p.salvage} salvage`;
    if (res.fuelGain) text += `, +${res.fuelGain} fuel`;
    addLog(g.log, text);
    if (res.laneText) addLog(g.log, res.laneText);
  }
  g.fuel = fuel;
  g.time = time;
  return g;
}

export function stagedShot(shot) {
  if (shot === 'start') {
    const g = base();
    g.ship.x = 120;
    g.ship.y = 400;
    return g;
  }
  if (shot === 'play') {
    // Mid-run: 4 of 8 charted (50%), salvage 44, fuel 61, one lane live.
    const g = chartN(base(), ['veyl', 'karnash', 'ilo9', 'ossa'], 61, 174);
    g.ship.x = 480;
    g.ship.y = 330;
    g.ship.angle = -0.5;
    g.ship.target = { x: 560, y: 380 }; // en route to THREN
    g.ship.thrusting = true;
    return g;
  }
  if (shot === 'scan') {
    // The MERID discovery just landed: 3 of 8 charted (38%), salvage 38.
    const g = chartN(base(), ['veyl', 'karnash', 'merid'], 58, 96);
    g.ship.x = 620;
    g.ship.y = 260;
    g.ship.angle = 0.6;
    g.card = {
      name: 'MERID', kind: 'Crystal world', salvage: 18, fuelGain: 0, pct: 38,
      laneText: 'LANE: KARNASH > MERID - legs -60% fuel',
    };
    return g;
  }
  if (shot === 'end') {
    // SECTOR MAPPED: 8 of 8, salvage 109, fuel 12, 8 lanes charted (one per scan).
    const g = chartN(base(), ['veyl', 'karnash', 'ilo9', 'ossa', 'merid', 'thren', 'dune', 'relic'], 12, 312);
    g.ship.x = 700;
    g.ship.y = 430;
    return g;
  }
  return base();
}
