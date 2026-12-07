// NULLWIND CARTOGRAPHER v2 — the scanner.
// One job: the 1.2-second scan and what it finds.

import { SCAN_TIME } from './config.js';

export function makeScanner() {
  return { state: 'idle', t: 0, target: null, justFound: null };
}

// Start a scan of the nearest uncharted planet in range — but prefer the
// planet the autopilot is flying to (the one the player clicked), so a scan
// at the edge of range never charts a neighbour instead.
export function startScan(scanner, planets, shipX, shipY, scanRange, target) {
  if (scanner.state !== 'idle') return false;
  if (target) {
    const aimed = planets.find((p) => !p.charted && Math.hypot(p.x - target.x, p.y - target.y) <= p.r + 25);
    if (aimed && Math.hypot(aimed.x - shipX, aimed.y - shipY) < scanRange) {
      scanner.state = 'scanning';
      scanner.t = 0;
      scanner.target = aimed;
      return true;
    }
  }
  let best = null;
  let bestD = scanRange;
  for (const p of planets) {
    if (p.charted) continue;
    const d = Math.hypot(p.x - shipX, p.y - shipY);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  if (!best) return false;
  scanner.state = 'scanning';
  scanner.t = 0;
  scanner.target = best;
  return true;
}

export function updateScanner(scanner, dt) {
  if (scanner.state !== 'scanning') return null;
  scanner.t += dt;
  if (scanner.t >= SCAN_TIME) {
    scanner.state = 'idle';
    const found = scanner.target;
    scanner.target = null;
    scanner.t = 0;
    return found;
  }
  return null;
}
