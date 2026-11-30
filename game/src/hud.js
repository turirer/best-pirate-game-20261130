// The heads-up display: gold, hull, fame, wind compass, the crew and cargo
// panel, reload pips, prompts, and the chart (minimap) in the corner.
import { GOODS, PALETTE, SAIL_NAMES, VIEW, WORLD } from './settings.js';

function panel(ctx, x, y, w, h, alpha) {
  ctx.fillStyle = `rgba(16,32,44,${alpha})`;
  ctx.strokeStyle = 'rgba(242,227,189,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
}

function bar(ctx, x, y, w, h, frac, colour) {
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = colour;
  ctx.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, h);
  ctx.strokeStyle = 'rgba(242,227,189,0.5)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);
}

function compassName(angle) {
  const names = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
  const idx = Math.round(((angle % (Math.PI * 2)) + Math.PI * 2) / (Math.PI / 4)) % 8;
  return names[idx];
}

export function drawHud(ctx, state, world) {
  const p = state.player;
  // Top strip
  panel(ctx, 12, 10, 560, 58, 0.72);
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText(`${p.gold} gold`, 28, 38);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '16px Georgia, serif';
  ctx.fillText(`Fame ${p.fame}`, 28, 60);
  ctx.fillText('Hull', 190, 32);
  bar(ctx, 190, 40, 180, 12, p.hull / p.maxHull, p.hull > p.maxHull * 0.35 ? PALETTE.good : PALETTE.danger);
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(`${Math.ceil(p.hull)} / ${p.maxHull}`, 380, 52);
  if (p.wanted > 0) {
    ctx.fillStyle = PALETTE.danger;
    ctx.font = 'bold 15px Georgia, serif';
    ctx.fillText(`Wanted ${'*'.repeat(p.wanted)}`, 460, 38);
  }
  // Wind compass (top right)
  panel(ctx, VIEW.width - 170, 10, 158, 86, 0.72);
  const cx = VIEW.width - 91;
  const cy = 48;
  ctx.strokeStyle = 'rgba(242,227,189,0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, 26, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = PALETTE.text;
  ctx.font = '11px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', cx, cy - 30);
  // Arrow points where the wind blows toward.
  const wx = cx + Math.cos(state.wind.dir) * 20;
  const wy = cy + Math.sin(state.wind.dir) * 20;
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(wx, wy); ctx.stroke();
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath(); ctx.arc(wx, wy, 4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.text;
  ctx.font = '13px Georgia, serif';
  ctx.fillText(`Wind ${compassName(state.wind.dir)} ${Math.round(state.wind.strength * 10)}`, cx, 88);

  // Crew and cargo panel (left)
  panel(ctx, 12, 80, 232, 236, 0.72);
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText('Crew & cargo', 26, 106);
  ctx.font = '14px Georgia, serif';
  ctx.fillText(`Crew ${p.crew}   Cannons ${p.cannons}`, 26, 130);
  ctx.fillText(`Canvas lv ${p.canvasLvl}   Hull lv ${p.hullLvl}`, 26, 152);
  ctx.fillText(`Sail: ${SAIL_NAMES[p.sail]}  (${Math.round(p.speed)} kn)`, 26, 174);
  let y = 198;
  for (const g of GOODS) {
    ctx.fillStyle = (p.cargo[g.id] || 0) > 0 ? PALETTE.text : PALETTE.muted;
    ctx.fillText(`${g.name}: ${p.cargo[g.id] || 0}`, 26, y);
    y += 20;
  }
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '12px Georgia, serif';
  ctx.fillText(`Hold ${world.cargoTotal()} units · ${world.cargoWeight()} weight`, 26, y + 2);

  // Broadside reload pips (bottom centre)
  const bx = VIEW.width / 2 - 150;
  const by = VIEW.height - 64;
  panel(ctx, bx, by, 300, 50, 0.72);
  ctx.font = 'bold 14px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = p.reloadPort <= 0 ? PALETTE.good : PALETTE.muted;
  ctx.fillText('Q  PORT', bx + 70, by + 22);
  bar(ctx, bx + 20, by + 30, 100, 8, p.reloadPort <= 0 ? 1 : 1 - p.reloadPort / 2.6, PALETTE.gold);
  ctx.fillStyle = p.reloadStarboard <= 0 ? PALETTE.good : PALETTE.muted;
  ctx.fillText('E  STARBOARD', bx + 220, by + 22);
  bar(ctx, bx + 170, by + 30, 100, 8, p.reloadStarboard <= 0 ? 1 : 1 - p.reloadStarboard / 2.6, PALETTE.gold);

  // Controls reminder
  ctx.fillStyle = 'rgba(244,236,216,0.75)';
  ctx.font = '13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('A/D steer · W/S sail · Q/E broadsides · F dock / dig · P pause · R restart', VIEW.width / 2, VIEW.height - 80);

  // Context prompt
  const port = world.nearestPort(260);
  let prompt = '';
  if (port && state.docked === null) prompt = `Press F to dock at ${port.name}`;
  else if (world.nearTreasure()) prompt = 'Press F to dig for treasure!';
  if (prompt) {
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 20px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(prompt, VIEW.width / 2, 120);
  }
  if (state.messageTime > 0 && state.message) {
    ctx.fillStyle = 'rgba(16,32,44,0.75)';
    const w = ctx.measureText(state.message).width + 40;
    ctx.beginPath(); ctx.roundRect(VIEW.width / 2 - w / 2, 136, w, 34, 8); ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = '16px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.message, VIEW.width / 2, 158);
  }
  drawChart(ctx, state);
}

function drawChart(ctx, state) {
  const w = 210;
  const h = 168;
  const x = VIEW.width - w - 12;
  const y = VIEW.height - h - 12;
  panel(ctx, x, y, w, h, 0.8);
  ctx.fillStyle = '#1c4a63';
  ctx.fillRect(x + 8, y + 8, w - 16, h - 30);
  const sx = (wx) => x + 8 + (wx / WORLD.width) * (w - 16);
  const sy = (wy) => y + 8 + (wy / WORLD.height) * (h - 30);
  ctx.fillStyle = PALETTE.island;
  for (const isle of state.islands) {
    ctx.beginPath(); ctx.arc(sx(isle.x), sy(isle.y), Math.max(3, isle.r / WORLD.width * (w - 16)), 0, Math.PI * 2); ctx.fill();
  }
  for (const port of state.ports) {
    ctx.fillStyle = port.tint;
    ctx.fillRect(sx(port.x) - 4, sy(port.y) - 4, 8, 8);
  }
  for (const s of state.storms) {
    ctx.strokeStyle = 'rgba(200,215,230,0.8)';
    ctx.beginPath(); ctx.arc(sx(s.x), sy(s.y), s.r / WORLD.width * (w - 16), 0, Math.PI * 2); ctx.stroke();
  }
  if (state.treasure && !state.treasure.found) {
    ctx.strokeStyle = '#e5534b';
    ctx.lineWidth = 2;
    const tx = sx(state.treasure.x);
    const ty = sy(state.treasure.y);
    ctx.beginPath();
    ctx.moveTo(tx - 5, ty - 5); ctx.lineTo(tx + 5, ty + 5);
    ctx.moveTo(tx + 5, ty - 5); ctx.lineTo(tx - 5, ty + 5);
    ctx.stroke();
  }
  for (const s of state.ships) {
    if (!s.active) continue;
    ctx.fillStyle = s.kind === 'navy' ? '#9db8e8' : s.kind === 'pirate' ? '#e88a6b' : '#e8d9b8';
    ctx.beginPath(); ctx.arc(sx(s.x), sy(s.y), 3.5, 0, Math.PI * 2); ctx.fill();
  }
  const p = state.player;
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = '#10202c';
  ctx.beginPath(); ctx.arc(sx(p.x), sy(p.y), 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Chart', x + w / 2, y + h - 8);
}
