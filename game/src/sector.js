// NULLWIND CARTOGRAPHER v2 — sector state: planets, charting, lanes, log.
// One job: what has been found, what it paid, and which lane is charted.

import { PLANETS, STATION, SCAN_COST, SCAN_COST_HAZARD } from './config.js';

export function makeSector() {
  return {
    planets: PLANETS.map((p) => ({ ...p, charted: false })),
    station: { ...STATION },
    // Every charted lane stays on the map: scanning grows a network back
    // toward the station, so the way home is always cheap. A scan costs
    // fuel, so charting a lane you will never fly is a waste.
    lanes: [],
    lanesCharted: 0,
    salvage: 0,
    chartedCount: 0,
  };
}

// The anchor the ship is sitting at (a planet or the station), or null in open space.
export function anchorNear(sector, x, y) {
  const all = [sector.station, ...sector.planets];
  let best = null;
  let bestD = 200;
  for (const p of all) {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

export function chartedPct(sector) {
  return Math.round((sector.chartedCount / sector.planets.length) * 100);
}

export function scanCostOf(planet) {
  return planet.hazard ? SCAN_COST_HAZARD : SCAN_COST;
}

// Resolve a finished scan: chart the planet, pay salvage/fuel, chart a lane
// from this planet to the nearest already-charted anchor (planet or station),
// so the network grows back toward home. Returns a result the HUD and log
// can show.
export function resolveScan(sector, planet, anchor) {
  planet.charted = true;
  sector.chartedCount += 1;
  sector.salvage += planet.salvage;
  let fuelGain = 0;
  if (planet.fuelBonus) fuelGain += planet.fuelBonus;
  let laneText = null;
  if (anchor && anchor !== planet) {
    sector.lanes.push({ a: { x: anchor.x, y: anchor.y, name: anchor.name }, b: { x: planet.x, y: planet.y, name: planet.name } });
    sector.lanesCharted += 1;
    laneText = `LANE: ${anchor.name} > ${planet.name} - legs -60% fuel`;
  }
  return { planet, fuelGain, laneText };
}

// The nearest already-charted anchor to a planet (planet or station).
export function nearestAnchor(sector, planet) {
  const all = [sector.station, ...sector.planets.filter((p) => p.charted && p !== planet)];
  let best = null;
  let bestD = Infinity;
  for (const p of all) {
    const d = Math.hypot(p.x - planet.x, p.y - planet.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}
