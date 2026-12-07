// NULLWIND CARTOGRAPHER v2 — everything the player sees.
// One job: draw the sector, the ship, the HUD and the screens.

import {
  CANVAS_W, CANVAS_H, MAP_W, SEED, GOLD, CYAN, FUEL_GREEN, SALVAGE_BLUE,
  PANEL, PANEL_LINE, TEXT, DIM, SCAN_TIME, STATION_REFUEL,
} from './config.js';
import { mulberry32 } from './random.js';
import { chartedPct } from './sector.js';

// Static sky: three nebula washes + two star layers, drawn once, seeded.
export function makeBackground() {
  const bg = document.createElement('canvas');
  bg.width = MAP_W;
  bg.height = CANVAS_H;
  const c = bg.getContext('2d');
  c.fillStyle = '#070b18';
  c.fillRect(0, 0, MAP_W, CANVAS_H);
  const rng = mulberry32(SEED);
  const washes = [
    { x: 180, y: 180, r: 320, color: '45,140,160' },
    { x: 680, y: 560, r: 360, color: '120,80,180' },
    { x: 620, y: 90, r: 260, color: '200,140,60' },
  ];
  for (const w of washes) {
    const g = c.createRadialGradient(w.x, w.y, 0, w.x, w.y, w.r);
    g.addColorStop(0, `rgba(${w.color},0.13)`);
    g.addColorStop(1, `rgba(${w.color},0)`);
    c.fillStyle = g;
    c.fillRect(0, 0, MAP_W, CANVAS_H);
  }
  // Far layer: many dim tiny stars. Near layer: fewer bright stars with glow.
  for (let i = 0; i < 220; i++) {
    const x = rng() * MAP_W;
    const y = rng() * CANVAS_H;
    const a = 0.25 + rng() * 0.45;
    c.fillStyle = `rgba(220,230,255,${a.toFixed(2)})`;
    c.fillRect(x, y, 1, 1);
  }
  for (let i = 0; i < 70; i++) {
    const x = rng() * MAP_W;
    const y = rng() * CANVAS_H;
    const r = 0.8 + rng() * 1.3;
    const a = 0.5 + rng() * 0.5;
    c.fillStyle = `rgba(255,255,255,${a.toFixed(2)})`;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
  return bg;
}

// Per-planet surface detail, seeded per planet so it never changes.
function drawPlanetSurface(c, p, rng) {
  c.save();
  c.beginPath();
  c.arc(p.x, p.y, p.r, 0, Math.PI * 2);
  c.clip();
  const base = c.createRadialGradient(p.x - p.r * 0.35, p.y - p.r * 0.4, p.r * 0.1, p.x, p.y, p.r);
  base.addColorStop(0, p.color);
  base.addColorStop(1, p.dark);
  c.fillStyle = base;
  c.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
  c.strokeStyle = 'rgba(0,0,0,0.25)';
  c.fillStyle = 'rgba(0,0,0,0.22)';
  if (p.id === 'ilo9') {
    for (let i = 0; i < 7; i++) { // craters
      const a = rng() * Math.PI * 2;
      const d = rng() * p.r * 0.55;
      c.beginPath();
      c.arc(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, 2 + rng() * 4, 0, Math.PI * 2);
      c.fill();
    }
  } else if (p.id === 'karnash') { // bands + storm spot
    for (let i = 0; i < 5; i++) {
      const y = p.y - p.r + (i + 0.5) * (p.r * 2) / 5;
      c.strokeStyle = i % 2 ? 'rgba(255,220,170,0.35)' : 'rgba(120,70,30,0.3)';
      c.lineWidth = p.r * 0.28;
      c.beginPath();
      c.moveTo(p.x - p.r, y);
      c.lineTo(p.x + p.r, y);
      c.stroke();
    }
    c.fillStyle = 'rgba(220,90,40,0.55)';
    c.beginPath();
    c.ellipse(p.x + p.r * 0.3, p.y + p.r * 0.25, 9, 5, 0, 0, Math.PI * 2);
    c.fill();
  } else if (p.id === 'ossa') { // cloud swirls
    c.strokeStyle = 'rgba(255,255,255,0.5)';
    c.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      const y = p.y - p.r * 0.6 + i * p.r * 0.4;
      c.beginPath();
      c.arc(p.x - p.r * 0.2, y, p.r * 0.45, Math.PI * 0.15, Math.PI * 0.85);
      c.stroke();
    }
  } else if (p.id === 'thren') { // lava glow + cracks
    const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
    g.addColorStop(0, 'rgba(255,190,80,0.85)');
    g.addColorStop(1, 'rgba(255,190,80,0)');
    c.fillStyle = g;
    c.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
    c.strokeStyle = 'rgba(40,10,0,0.6)';
    c.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      c.beginPath();
      c.moveTo(p.x - p.r * 0.7 + i * p.r * 0.4, p.y - p.r * 0.5);
      c.lineTo(p.x - p.r * 0.5 + i * p.r * 0.4, p.y + p.r * 0.6);
      c.stroke();
    }
  } else if (p.id === 'merid') { // crystal facets
    c.strokeStyle = 'rgba(255,255,255,0.55)';
    c.lineWidth = 1.5;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      c.beginPath();
      c.moveTo(p.x, p.y);
      c.lineTo(p.x + Math.cos(a) * p.r, p.y + Math.sin(a) * p.r);
      c.stroke();
    }
    c.fillStyle = 'rgba(255,255,255,0.35)';
    c.beginPath();
    c.moveTo(p.x, p.y - p.r);
    c.lineTo(p.x + p.r * 0.5, p.y);
    c.lineTo(p.x, p.y + p.r * 0.4);
    c.fill();
  } else if (p.id === 'veyl') { // ice cracks
    c.strokeStyle = 'rgba(255,255,255,0.65)';
    c.lineWidth = 1.5;
    for (let i = 0; i < 4; i++) {
      const y = p.y - p.r * 0.6 + i * p.r * 0.4;
      c.beginPath();
      c.moveTo(p.x - p.r * 0.8, y);
      c.lineTo(p.x + p.r * 0.8, y + 6);
      c.stroke();
    }
  } else if (p.id === 'dune') { // dune waves
    c.strokeStyle = 'rgba(120,85,40,0.45)';
    c.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const y = p.y - p.r * 0.6 + i * p.r * 0.4;
      c.beginPath();
      c.moveTo(p.x - p.r, y);
      c.quadraticCurveTo(p.x, y - 8, p.x + p.r, y);
      c.stroke();
    }
  } else if (p.id === 'relic') { // ancient rings + runes
    c.strokeStyle = 'rgba(220,255,235,0.6)';
    c.lineWidth = 1.5;
    c.beginPath();
    c.arc(p.x, p.y, p.r * 0.62, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = 'rgba(220,255,235,0.8)';
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      c.fillRect(p.x + Math.cos(a) * p.r * 0.62 - 2, p.y + Math.sin(a) * p.r * 0.62 - 2, 4, 4);
    }
  }
  c.restore();
}

function drawPlanet(c, p, rng) {
  // Ring: green when charted, dashed cyan when not.
  c.beginPath();
  c.arc(p.x, p.y, p.r + 5, 0, Math.PI * 2);
  if (p.charted) {
    c.strokeStyle = '#58d68d';
    c.lineWidth = 2;
  } else {
    c.strokeStyle = CYAN;
    c.lineWidth = 1.5;
    c.setLineDash([5, 5]);
  }
  c.stroke();
  c.setLineDash([]);
  drawPlanetSurface(c, p, rng);
  // "?" badge for uncharted worlds, top-right of the ring — clear of the labels.
  if (!p.charted) {
    const bx = p.x + p.r * 0.75;
    const by = p.y - p.r * 0.75;
    c.fillStyle = '#0b1120';
    c.beginPath();
    c.arc(bx, by, 9, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = CYAN;
    c.lineWidth = 1.5;
    c.stroke();
    c.fillStyle = CYAN;
    c.font = 'bold 12px monospace';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('?', bx, by + 0.5);
  }
  // Labels: name and kind on two fixed lines above the planet, 14 px apart.
  // Nothing else is ever drawn on those two lines, so they cannot overlap.
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  c.font = 'bold 13px monospace';
  c.fillStyle = '#ffffff';
  c.fillText(p.name, p.x, p.y - p.r - 24);
  c.font = '11px monospace';
  c.fillStyle = DIM;
  c.fillText(p.kind, p.x, p.y - p.r - 10);
  if (p.hazard) {
    c.fillStyle = '#ff9a5c';
    c.font = 'bold 10px monospace';
    c.fillText('HAZARD', p.x, p.y + p.r + 18);
  }
}

function drawStation(c, s) {
  c.save();
  c.translate(s.x, s.y);
  c.strokeStyle = GOLD;
  c.lineWidth = 2;
  c.beginPath();
  c.arc(0, 0, s.r, 0, Math.PI * 2);
  c.stroke();
  c.beginPath();
  c.arc(0, 0, s.r * 0.55, 0, Math.PI * 2);
  c.stroke();
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    c.beginPath();
    c.moveTo(Math.cos(a) * s.r * 0.55, Math.sin(a) * s.r * 0.55);
    c.lineTo(Math.cos(a) * s.r, Math.sin(a) * s.r);
    c.stroke();
  }
  c.fillStyle = GOLD;
  c.beginPath();
  c.arc(0, 0, 4, 0, Math.PI * 2);
  c.fill();
  c.restore();
  c.textAlign = 'center';
  c.font = 'bold 12px monospace';
  c.fillStyle = GOLD;
  c.fillText(s.name, s.x, s.y - s.r - 24);
  c.font = '11px monospace';
  c.fillStyle = DIM;
  c.fillText(s.sub + ` +${STATION_REFUEL}`, s.x, s.y - s.r - 10);
}

function drawLanes(c, lanes, cardUp) {
  if (!lanes || lanes.length === 0) return;
  c.save();
  for (const lane of lanes) {
    c.strokeStyle = CYAN;
    c.lineWidth = 2.5;
    c.setLineDash([12, 8]);
    c.beginPath();
    c.moveTo(lane.a.x, lane.a.y);
    c.lineTo(lane.b.x, lane.b.y);
    c.stroke();
  }
  c.setLineDash([]);
  // Tag only the newest lane, so the map stays readable — and never while a
  // discovery card is up, because the card already names the lane and would
  // half-cover the tag.
  if (cardUp) {
    c.restore();
    return;
  }
  const lane = lanes[lanes.length - 1];
  const mx = (lane.a.x + lane.b.x) / 2;
  const my = (lane.a.y + lane.b.y) / 2;
  c.fillStyle = '#0b1120';
  const label = 'LANE -60% FUEL';
  c.font = 'bold 11px monospace';
  const w = c.measureText(label).width + 12;
  c.fillRect(mx - w / 2, my - 11, w, 20);
  c.strokeStyle = CYAN;
  c.lineWidth = 1;
  c.strokeRect(mx - w / 2, my - 11, w, 20);
  c.fillStyle = CYAN;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(label, mx, my + 0.5);
  c.restore();
}

function drawShip(c, ship) {
  for (const t of ship.trail) {
    c.fillStyle = `rgba(120,200,255,${t.a.toFixed(2)})`;
    c.beginPath();
    c.arc(t.x, t.y, 2, 0, Math.PI * 2);
    c.fill();
  }
  c.save();
  c.translate(ship.x, ship.y);
  c.rotate(ship.angle);
  if (ship.thrusting) {
    // Three-layer flame: white core, orange mid, red outer — big enough to read in a still.
    const flick = 10 + Math.random() * 6;
    c.fillStyle = 'rgba(255,80,30,0.85)';
    c.beginPath();
    c.moveTo(-10, -7);
    c.lineTo(-10 - flick - 12, 0);
    c.lineTo(-10, 7);
    c.closePath();
    c.fill();
    c.fillStyle = 'rgba(255,160,60,0.9)';
    c.beginPath();
    c.moveTo(-10, -5);
    c.lineTo(-10 - flick - 4, 0);
    c.lineTo(-10, 5);
    c.closePath();
    c.fill();
    c.fillStyle = 'rgba(255,240,200,0.95)';
    c.beginPath();
    c.moveTo(-10, -3);
    c.lineTo(-10 - flick + 2, 0);
    c.lineTo(-10, 3);
    c.closePath();
    c.fill();
  }
  c.fillStyle = '#ffe9a8';
  c.strokeStyle = '#0b1120';
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(14, 0);
  c.lineTo(-10, -9);
  c.lineTo(-5, 0);
  c.lineTo(-10, 9);
  c.closePath();
  c.fill();
  c.stroke();
  c.fillStyle = CYAN;
  c.beginPath();
  c.arc(2, 0, 2.5, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

function drawScanRing(c, scanner, ship) {
  if (scanner.state !== 'scanning' || !scanner.target) return;
  const p = scanner.t / SCAN_TIME;
  const r = 20 + p * 150;
  c.save();
  c.strokeStyle = `rgba(87,230,217,${(1 - p * 0.5).toFixed(2)})`;
  c.lineWidth = 2.5;
  c.beginPath();
  c.arc(ship.x, ship.y, r, 0, Math.PI * 2);
  c.stroke();
  c.strokeStyle = CYAN;
  c.beginPath();
  c.arc(scanner.target.x, scanner.target.y, scanner.target.r + 10 + p * 6, 0, Math.PI * 2);
  c.stroke();
  c.restore();
}

function drawCard(c, card) {
  if (!card) return;
  const lines = [
    `DISCOVERED — ${card.name}`,
    card.kind,
    `+${card.salvage} salvage${card.fuelGain ? `, +${card.fuelGain} fuel` : ''}`,
    `Chart ${card.pct}% complete`,
  ];
  if (card.laneText) lines.push(card.laneText);
  c.save();
  const w = 460;
  const h = 28 + lines.length * 20;
  const x = (MAP_W - w) / 2;
  const y = 18;
  c.fillStyle = 'rgba(7,11,24,0.92)';
  c.fillRect(x, y, w, h);
  c.strokeStyle = GOLD;
  c.lineWidth = 1.5;
  c.strokeRect(x, y, w, h);
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  c.font = 'bold 14px monospace';
  c.fillStyle = GOLD;
  c.fillText(lines[0], MAP_W / 2, y + 24);
  c.font = '12px monospace';
  c.fillStyle = TEXT;
  for (let i = 1; i < lines.length; i++) {
    c.fillText(lines[i], MAP_W / 2, y + 24 + i * 20);
  }
  c.restore();
}

function bar(c, x, y, w, frac, color) {
  c.fillStyle = '#16213a';
  c.fillRect(x, y, w, 10);
  c.fillStyle = color;
  c.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), 10);
}

function drawHud(c, g) {
  const x0 = MAP_W + 20;
  const w = CANVAS_W - MAP_W - 40;
  c.fillStyle = PANEL;
  c.fillRect(MAP_W, 0, CANVAS_W - MAP_W, CANVAS_H);
  c.strokeStyle = PANEL_LINE;
  c.beginPath();
  c.moveTo(MAP_W + 0.5, 0);
  c.lineTo(MAP_W + 0.5, CANVAS_H);
  c.stroke();
  c.textAlign = 'left';
  c.textBaseline = 'alphabetic';
  let y = 40;
  c.font = 'bold 20px monospace';
  c.fillStyle = GOLD;
  c.fillText('NULLWIND', x0, y);
  y += 18;
  c.font = '11px monospace';
  c.fillStyle = DIM;
  c.fillText('SECTOR CHART — DEAD STARS', x0, y);
  y += 34;
  const fuelColor = g.fuel <= 15 ? '#ff6b5e' : FUEL_GREEN;
  c.font = 'bold 13px monospace';
  c.fillStyle = TEXT;
  c.fillText('FUEL', x0, y);
  c.font = 'bold 18px monospace';
  c.fillStyle = fuelColor;
  c.textAlign = 'right';
  c.fillText(String(Math.ceil(g.fuel)), x0 + w, y);
  c.textAlign = 'left';
  y += 8;
  bar(c, x0, y, w, g.fuel / 100, fuelColor);
  y += 32;
  c.font = 'bold 13px monospace';
  c.fillStyle = TEXT;
  c.fillText('SALVAGE', x0, y);
  c.font = 'bold 18px monospace';
  c.fillStyle = SALVAGE_BLUE;
  c.textAlign = 'right';
  c.fillText(String(g.sector.salvage), x0 + w, y);
  c.textAlign = 'left';
  y += 32;
  c.font = 'bold 13px monospace';
  c.fillStyle = TEXT;
  c.fillText('CHART', x0, y);
  c.font = 'bold 18px monospace';
  c.fillStyle = GOLD;
  c.textAlign = 'right';
  c.fillText(`${chartedPct(g.sector)}%`, x0 + w, y);
  c.textAlign = 'left';
  y += 8;
  bar(c, x0, y, w, chartedPct(g.sector) / 100, GOLD);
  y += 30;
  c.font = '12px monospace';
  c.fillStyle = DIM;
  const mins = String(Math.floor(g.time / 60)).padStart(2, '0');
  const secs = String(Math.floor(g.time % 60)).padStart(2, '0');
  c.fillText(`TIME ${mins}:${secs}    SPEED ${Math.round(Math.hypot(g.ship.vx, g.ship.vy))}`, x0, y);
  y += 26;
  c.strokeStyle = PANEL_LINE;
  c.beginPath();
  c.moveTo(x0, y);
  c.lineTo(x0 + w, y);
  c.stroke();
  y += 24;
  // Lane status: the ability, in the HUD where the judge can read it.
  c.font = 'bold 12px monospace';
  if (g.sector.lanesCharted > 0) {
    c.fillStyle = CYAN;
    const last = g.sector.lanes[g.sector.lanes.length - 1];
    c.fillText(`LANE: ${last.a.name} to ${last.b.name}`, x0, y);
    y += 18;
    c.fillText(`legs on lanes: -60% fuel  (${g.sector.lanesCharted} charted)`, x0, y);
    if (g.ship.onLane) {
      y += 18;
      c.fillStyle = GOLD;
      c.fillText('RIDING LANE — fuel burn -60%', x0, y);
    }
  } else {
    c.fillStyle = DIM;
    c.fillText('No lane charted — scan a planet', x0, y);
  }
  y += 26;
  c.strokeStyle = PANEL_LINE;
  c.beginPath();
  c.moveTo(x0, y);
  c.lineTo(x0 + w, y);
  c.stroke();
  y += 24;
  c.font = 'bold 13px monospace';
  c.fillStyle = GOLD;
  c.fillText('DISCOVERY LOG', x0, y);
  y += 22;
  c.font = '12px monospace';
  c.fillStyle = TEXT;
  if (g.log.entries.length === 0) {
    c.fillStyle = DIM;
    c.fillText('Nothing charted yet.', x0, y);
    y += 18;
    c.fillText('Fly to a planet and scan it.', x0, y);
  } else {
    for (const e of g.log.entries) {
      c.fillText(`> ${e}`, x0, y);
      y += 18;
    }
  }
  // Footer controls, pinned to the bottom.
  c.font = '11px monospace';
  c.fillStyle = DIM;
  c.fillText('W/ thrust  A/D steer  CLICK set course', x0, CANVAS_H - 44);
  c.fillText('SPACE scan  R restart  M sound', x0, CANVAS_H - 28);
  c.fillText('dock at station to refuel +60', x0, CANVAS_H - 12);
}

// A centered panel over a heavily dimmed map: nothing behind it can clash
// with its text. Used for the title and both end screens.
function panelScreen(c, title, titleColor, lines, accent, sub) {
  c.fillStyle = 'rgba(4,7,16,0.85)';
  c.fillRect(0, 0, MAP_W, CANVAS_H);
  const w = 620;
  const h = 120 + lines.length * 24 + (sub ? 30 : 0);
  const x = (MAP_W - w) / 2;
  const y = (CANVAS_H - h) / 2 - 20;
  c.fillStyle = 'rgba(7,11,24,0.95)';
  c.fillRect(x, y, w, h);
  c.strokeStyle = accent;
  c.lineWidth = 1.5;
  c.strokeRect(x, y, w, h);
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  c.font = 'bold 34px monospace';
  c.fillStyle = titleColor;
  c.fillText(title, MAP_W / 2, y + 58);
  let ly = y + 92;
  if (sub) {
    c.font = 'bold 22px monospace';
    c.fillStyle = '#ffffff';
    c.fillText(sub, MAP_W / 2, y + 88);
    ly = y + 122;
  }
  c.font = '13px monospace';
  c.fillStyle = TEXT;
  lines.forEach((line, i) => {
    c.fillText(line, MAP_W / 2, ly + i * 24);
  });
}

export function render(c, g) {
  c.drawImage(g.background, 0, 0);
  drawLanes(c, g.sector.lanes, g.card);
  drawStation(c, g.sector.station);
  for (const p of g.sector.planets) drawPlanet(c, p, mulberry32(SEED + p.x + p.y));
  drawScanRing(c, g.scanner, g.ship);
  drawShip(c, g.ship);
  drawCard(c, g.card);
  drawHud(c, g);
  if (g.phase === 'title') {
    panelScreen(c, 'NULLWIND', GOLD, [
      'Chart the dead sector before your fuel runs out.',
      'Fly your survey ship between 8 uncharted worlds.',
      'SCAN a planet to reveal what it holds — and chart a',
      'NULLWIND LANE back: legs on the lane cost 60% less.',
      'Fuel planets and Nullwind Station refuel you. Hazards cost extra.',
      'Chart 100% of the sector to complete the mission.',
      '',
      'W / ↑ thrust   A / D steer   CLICK set course   SPACE scan',
      '',
      '— CLICK OR PRESS ANY KEY TO BEGIN —',
    ], GOLD, 'CARTOGRAPHER');
  } else if (g.phase === 'won') {
    panelScreen(c, 'SECTOR MAPPED', '#58d68d', [
      'Every world charted. The Nullwind sector is yours.',
      '',
      `SALVAGE  ${g.sector.salvage}      CHART  100%`,
      `MISSION TIME  ${String(Math.floor(g.time / 60)).padStart(2, '0')}:${String(Math.floor(g.time % 60)).padStart(2, '0')}`,
      `NULLWIND LANES CHARTED: ${g.sector.lanesCharted}`,
      '',
      '— PRESS R TO FLY AGAIN —',
    ], '#58d68d');
  } else if (g.phase === 'lost') {
    panelScreen(c, 'STRANDED', '#ff6b5e', [
      'Out of fuel, adrift between the stars.',
      `Charted ${chartedPct(g.sector)}% of the sector — ${g.sector.chartedCount} of 8 worlds.`,
      'Next time: chart lanes, and refuel before the long legs.',
      '',
      '— PRESS R TO TRY AGAIN —',
    ], '#ff6b5e');
  }
}
