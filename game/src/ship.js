// NULLWIND CARTOGRAPHER v2 — the survey ship.
// One job: thrust, drift, autopilot, docking, and fuel burn by distance flown.

import {
  SHIP_ACCEL, SHIP_MAX_SPEED, SHIP_DRAG, AUTO_MAX_SPEED,
  ARRIVE_DIST, SETTLE_DIST, BURN_NORMAL, BURN_LANE, LANE_WIDTH,
} from './config.js';

export function makeShip(x, y) {
  return {
    x, y, vx: 0, vy: 0, angle: 0, // angle: nose direction, radians
    thrusting: false,
    target: null, // autopilot target {x, y} or null
    onLane: false,
    trail: [], // fading drift dots [{x, y, a}]
  };
}

// Distance from point (px,py) to segment a-b.
function distToSegment(px, py, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  let t = len2 === 0 ? 0 : ((px - a.x) * dx + (py - a.y) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const cx = a.x + t * dx;
  const cy = a.y + t * dy;
  return Math.hypot(px - cx, py - cy);
}

// Is the ship riding any charted lane right now?
export function ridingLane(ship, lanes) {
  if (!lanes) return false;
  for (const lane of lanes) {
    if (distToSegment(ship.x, ship.y, lane.a, lane.b) <= LANE_WIDTH) return true;
  }
  return false;
}

export function updateShip(ship, dt, input, lanes) {
  const prevX = ship.x;
  const prevY = ship.y;
  ship.thrusting = false;

  if (ship.target) {
    // Autopilot: steer toward the target, brake inside ARRIVE_DIST, settle inside SETTLE_DIST.
    const dx = ship.target.x - ship.x;
    const dy = ship.target.y - ship.y;
    const d = Math.hypot(dx, dy);
    const want = Math.atan2(dy, dx);
    let diff = want - ship.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    ship.angle += Math.max(-5.0 * dt, Math.min(5.0 * dt, diff));
    if (d > SETTLE_DIST) {
      const speed = d < ARRIVE_DIST ? AUTO_MAX_SPEED * (d / ARRIVE_DIST) : AUTO_MAX_SPEED;
      ship.vx = Math.cos(ship.angle) * speed;
      ship.vy = Math.sin(ship.angle) * speed;
      ship.thrusting = true;
    } else {
      ship.vx *= Math.exp(-4 * dt);
      ship.vy *= Math.exp(-4 * dt);
      if (Math.hypot(ship.vx, ship.vy) < 4) {
        ship.vx = 0;
        ship.vy = 0;
        ship.target = null;
      }
    }
  } else {
    // Manual flight: W/Up thrusts along the nose, A/D steers.
    if (input.left) ship.angle -= 3.0 * dt;
    if (input.right) ship.angle += 3.0 * dt;
    if (input.thrust) {
      ship.vx += Math.cos(ship.angle) * SHIP_ACCEL * dt;
      ship.vy += Math.sin(ship.angle) * SHIP_ACCEL * dt;
      ship.thrusting = true;
    }
    const drag = Math.exp(-SHIP_DRAG * dt);
    ship.vx *= drag;
    ship.vy *= drag;
    const sp = Math.hypot(ship.vx, ship.vy);
    if (sp > SHIP_MAX_SPEED) {
      ship.vx = (ship.vx / sp) * SHIP_MAX_SPEED;
      ship.vy = (ship.vy / sp) * SHIP_MAX_SPEED;
    }
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // Keep the ship inside the map.
  ship.x = Math.max(14, Math.min(866, ship.x));
  ship.y = Math.max(14, Math.min(786, ship.y));

  // Fuel burns by distance actually flown; a lane costs 60% less.
  const flown = Math.hypot(ship.x - prevX, ship.y - prevY);
  ship.onLane = ridingLane(ship, lanes);
  const burn = flown * (ship.onLane ? BURN_LANE : BURN_NORMAL);

  // Drift trail: a fading dot every step while moving fast.
  if (Math.hypot(ship.vx, ship.vy) > 40) {
    ship.trail.push({ x: ship.x, y: ship.y, a: 0.5 });
    if (ship.trail.length > 26) ship.trail.shift();
  }
  for (const t of ship.trail) t.a -= dt * 0.9;
  ship.trail = ship.trail.filter((t) => t.a > 0);

  return burn;
}
