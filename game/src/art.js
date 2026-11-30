// Canvas art: the charted sea, islands, ports, ships and cannon arcs.
// Everything is drawn from shapes at render time; no image files at all.
import { PALETTE, SHIP, VIEW, WORLD } from './settings.js';

function seaShade(ctx, camX, camY, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, PALETTE.seaLight);
  grad.addColorStop(0.5, PALETTE.sea);
  grad.addColorStop(1, PALETTE.deepSea);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Wave marks on a fixed grid, offset by the camera so the sea scrolls.
  ctx.strokeStyle = 'rgba(207,232,239,0.18)';
  ctx.lineWidth = 2;
  const step = 120;
  const ox = -((camX % step) + step) % step;
  const oy = -((camY % step) + step) % step;
  ctx.beginPath();
  for (let x = ox - step; x < VIEW.width + step; x += step) {
    for (let y = oy - step; y < VIEW.height + step; y += step) {
      const wob = Math.sin(time * 0.7 + (x + camX) * 0.01 + (y + camY) * 0.013) * 4;
      ctx.moveTo(x + 8, y + 20 + wob);
      ctx.quadraticCurveTo(x + 28, y + 12 + wob, x + 48, y + 20 + wob);
    }
  }
  ctx.stroke();
  // Chart graticule: faint latitude/longitude lines like a sea chart.
  ctx.strokeStyle = 'rgba(242,227,189,0.10)';
  ctx.lineWidth = 1;
  const grid = 600;
  const gx = -(((camX % grid) + grid) % grid);
  const gy = -(((camY % grid) + grid) % grid);
  ctx.beginPath();
  for (let x = gx; x < VIEW.width; x += grid) { ctx.moveTo(x, 0); ctx.lineTo(x, VIEW.height); }
  for (let y = gy; y < VIEW.height; y += grid) { ctx.moveTo(0, y); ctx.lineTo(VIEW.width, y); }
  ctx.stroke();
}

function drawIsland(ctx, isle, camX, camY) {
  const x = isle.x - camX;
  const y = isle.y - camY;
  if (x < -isle.r - 60 || y < -isle.r - 60 || x > VIEW.width + isle.r + 60 || y > VIEW.height + isle.r + 60) return;
  ctx.fillStyle = PALETTE.sand;
  ctx.beginPath(); ctx.arc(x, y, isle.r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.island;
  ctx.beginPath(); ctx.arc(x, y, isle.r * 0.72, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5d8a44';
  ctx.beginPath(); ctx.arc(x - isle.r * 0.2, y - isle.r * 0.15, isle.r * 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(16,32,44,0.75)';
  ctx.font = 'italic 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(isle.name, x, y + 5);
}

function drawReef(ctx, reef, camX, camY, time) {
  const x = reef.x - camX;
  const y = reef.y - camY;
  if (x < -reef.r - 40 || y < -reef.r - 40 || x > VIEW.width + reef.r + 40 || y > VIEW.height + reef.r + 40) return;
  ctx.fillStyle = 'rgba(140,200,190,0.35)';
  ctx.beginPath(); ctx.arc(x, y, reef.r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(207,232,239,0.6)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2 + time * 0.2;
    const rx = x + Math.cos(a) * reef.r * 0.55;
    const ry = y + Math.sin(a) * reef.r * 0.55;
    ctx.beginPath(); ctx.arc(rx, ry, 12, 0.2, Math.PI - 0.2); ctx.stroke();
  }
}

function drawPort(ctx, port, camX, camY) {
  const x = port.x - camX;
  const y = port.y - camY;
  if (x < -180 || y < -180 || x > VIEW.width + 180 || y > VIEW.height + 180) return;
  ctx.fillStyle = PALETTE.sand;
  ctx.beginPath(); ctx.arc(x, y, port.radius, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a6b4a';
  ctx.fillRect(x - 46, y - 30, 92, 60);
  ctx.fillStyle = port.tint;
  ctx.beginPath();
  ctx.moveTo(x - 54, y - 30); ctx.lineTo(x, y - 62); ctx.lineTo(x + 54, y - 30); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5a4632';
  ctx.fillRect(x - 8, y - 2, 16, 32);
  // Jetty
  ctx.fillStyle = '#7a5c3e';
  ctx.fillRect(x - 6, y + 30, 12, 52);
  ctx.fillStyle = 'rgba(16,32,44,0.85)';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(port.name, x, y + 108);
}

function drawStorm(ctx, storm, camX, camY, time) {
  const x = storm.x - camX;
  const y = storm.y - camY;
  if (x < -storm.r - 80 || y < -storm.r - 80 || x > VIEW.width + storm.r + 80 || y > VIEW.height + storm.r + 80) return;
  const grad = ctx.createRadialGradient(x, y, 40, x, y, storm.r);
  grad.addColorStop(0, 'rgba(30,40,60,0.55)');
  grad.addColorStop(0.7, 'rgba(40,55,80,0.35)');
  grad.addColorStop(1, 'rgba(40,55,80,0)');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(x, y, storm.r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(200,215,230,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 26; i += 1) {
    const a = storm.spin + (i / 26) * Math.PI * 2;
    const r = storm.r * (0.25 + ((i * 37) % 10) / 14);
    const rx = x + Math.cos(a) * r;
    const ry = y + Math.sin(a) * r;
    ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx + 10, ry + 22); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(220,230,245,0.20)';
  ctx.beginPath(); ctx.arc(x, y, storm.r * 0.8, storm.spin, storm.spin + 3.6); ctx.stroke();
  void time;
}

export function drawBroadsideArc(ctx, ship, camX, camY, ready) {
  const x = ship.x - camX;
  const y = ship.y - camY;
  for (const side of ['port', 'starboard']) {
    const base = ship.heading + (side === 'port' ? -Math.PI / 2 : Math.PI / 2);
    const a0 = base - SHIP.broadsideHalfArc;
    const a1 = base + SHIP.broadsideHalfArc;
    ctx.fillStyle = ready ? 'rgba(232,179,75,0.20)' : 'rgba(232,179,75,0.08)';
    ctx.strokeStyle = ready ? 'rgba(232,179,75,0.75)' : 'rgba(232,179,75,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.arc(x, y, SHIP.broadsideRange, a0, a1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Range rings so the reach reads at a glance.
    ctx.strokeStyle = 'rgba(232,179,75,0.30)';
    for (const rr of [0.4, 0.7]) {
      ctx.beginPath(); ctx.arc(x, y, SHIP.broadsideRange * rr, a0, a1); ctx.stroke();
    }
  }
}

export function drawShip(ctx, ship, camX, camY, isPlayer, time) {
  const x = ship.x - camX;
  const y = ship.y - camY;
  if (x < -120 || y < -120 || x > VIEW.width + 120 || y > VIEW.height + 120) return;
  const bob = Math.sin(time * 1.6 + ship.x * 0.01) * 1.5;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.rotate(ship.heading);
  if (ship.sinking > 0) ctx.globalAlpha = Math.max(0.25, ship.sinking / 3);
  // Wake
  if (ship.speed > 20) {
    ctx.fillStyle = 'rgba(207,232,239,0.35)';
    ctx.beginPath();
    ctx.moveTo(-30, 0); ctx.lineTo(-30 - ship.speed * 0.35, -10); ctx.lineTo(-30 - ship.speed * 0.35, 10); ctx.closePath(); ctx.fill();
  }
  // Hull: a pointed brig seen from above, bow to the right.
  ctx.fillStyle = ship.hurtFlash > 0 ? '#c96a4a' : PALETTE.hullWood;
  ctx.beginPath();
  ctx.moveTo(38, 0);
  ctx.quadraticCurveTo(28, -15, -6, -16);
  ctx.lineTo(-30, -12);
  ctx.lineTo(-30, 12);
  ctx.lineTo(-6, 16);
  ctx.quadraticCurveTo(28, 15, 38, 0);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#3d281a';
  ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = PALETTE.deckWood;
  ctx.beginPath();
  ctx.moveTo(30, 0);
  ctx.quadraticCurveTo(22, -10, -4, -11);
  ctx.lineTo(-24, -8); ctx.lineTo(-24, 8); ctx.lineTo(-4, 11);
  ctx.quadraticCurveTo(22, 10, 30, 0);
  ctx.closePath(); ctx.fill();
  // Masts and sails: size follows the sail setting, colour tells the kind.
  const sailScale = [0.25, 0.55, 0.8, 1][ship.sail] || 0.5;
  const cloth = isPlayer ? PALETTE.sailCloth : ship.kind === 'navy' ? '#dfe9f5' : ship.kind === 'pirate' ? PALETTE.pirateCloth : '#e8d9b8';
  const trim = isPlayer ? PALETTE.gold : ship.kind === 'navy' ? PALETTE.navyTrim : ship.kind === 'pirate' ? '#8a2f2f' : '#7a6a4a';
  for (const mx of [12, -8]) {
    ctx.fillStyle = '#4a3421';
    ctx.beginPath(); ctx.arc(mx, 0, 3.5, 0, Math.PI * 2); ctx.fill();
    const w = 26 * sailScale;
    const h = 34 * sailScale;
    ctx.fillStyle = cloth;
    ctx.beginPath();
    ctx.moveTo(mx, -h / 2);
    ctx.quadraticCurveTo(mx + w * 0.55, 0, mx, h / 2);
    ctx.quadraticCurveTo(mx - w * 0.2, 0, mx, -h / 2);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = trim;
    ctx.lineWidth = 2; ctx.stroke();
  }
  // Flag at the stern
  ctx.fillStyle = isPlayer ? '#222' : trim;
  ctx.beginPath();
  ctx.moveTo(-30, 0); ctx.lineTo(-44, -5); ctx.lineTo(-44, 5); ctx.closePath(); ctx.fill();
  if (isPlayer) {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 8px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('X', -39, 3);
  }
  ctx.restore();
  // Name + hull bar for other ships
  if (!isPlayer && ship.active) {
    ctx.fillStyle = 'rgba(244,236,216,0.9)';
    ctx.font = '12px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(ship.name, x, y - 34);
    const frac = Math.max(0, ship.hull / ship.maxHull);
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(x - 26, y - 30, 52, 5);
    ctx.fillStyle = frac > 0.4 ? PALETTE.good : PALETTE.danger;
    ctx.fillRect(x - 26, y - 30, 52 * frac, 5);
  }
}

export function drawWorld(ctx, state, camX, camY) {
  seaShade(ctx, camX, camY, state.time);
  for (const reef of state.reefs) drawReef(ctx, reef, camX, camY, state.time);
  for (const isle of state.islands) drawIsland(ctx, isle, camX, camY);
  for (const port of state.ports) drawPort(ctx, port, camX, camY);
  // Treasure X
  if (state.treasure && !state.treasure.found) {
    const x = state.treasure.x - camX;
    const y = state.treasure.y - camY;
    if (x > -60 && y > -60 && x < VIEW.width + 60 && y < VIEW.height + 60) {
      ctx.strokeStyle = '#c0392b';
      ctx.lineWidth = 4;
      const pulse = 12 + Math.sin(state.time * 3) * 2;
      ctx.beginPath();
      ctx.moveTo(x - pulse, y - pulse); ctx.lineTo(x + pulse, y + pulse);
      ctx.moveTo(x + pulse, y - pulse); ctx.lineTo(x - pulse, y + pulse);
      ctx.stroke();
    }
  }
  for (const s of state.storms) drawStorm(ctx, s, camX, camY, state.time);
  // Cannonballs and splashes
  ctx.fillStyle = '#1c1c22';
  for (const b of state.balls) {
    const x = b.x - camX;
    const y = b.y - camY;
    if (x < -20 || y < -20 || x > VIEW.width + 20 || y > VIEW.height + 20) continue;
    ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(230,245,250,0.85)';
  ctx.lineWidth = 2;
  for (const sp of state.splashes) {
    const x = sp.x - camX;
    const y = sp.y - camY;
    ctx.beginPath(); ctx.arc(x, y, 4 + sp.t * 22, 0, Math.PI * 2); ctx.stroke();
  }
  // World edge: chart border
  ctx.strokeStyle = 'rgba(242,227,189,0.5)';
  ctx.lineWidth = 3;
  ctx.strokeRect(-camX, -camY, WORLD.width, WORLD.height);
}
