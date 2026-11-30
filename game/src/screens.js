// Full screens drawn over the sea: title, port (trade and refit), pause and
// game over. The port screen also defines its button rectangles, shared by
// the drawing code and the click handler so they can never drift apart.
import { GOODS, PALETTE, UPGRADES, VIEW } from './settings.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PORT = 'port';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const PORT_PANEL = { x: 220, y: 80, w: 840, h: 560 };
const GOOD_ROW_Y = 196;
const GOOD_ROW_H = 46;
const UPGRADE_ROW_Y = 448;
const UPGRADE_ROW_H = 34;

export function portButtons() {
  const buttons = [];
  GOODS.forEach((g, i) => {
    const y = GOOD_ROW_Y + i * GOOD_ROW_H;
    buttons.push({ id: `buy:${g.id}`, kind: 'buy', good: g.id, x: 500, y, w: 92, h: 36, label: 'Buy 1' });
    buttons.push({ id: `sell:${g.id}`, kind: 'sell', good: g.id, x: 602, y, w: 92, h: 36, label: 'Sell 1' });
  });
  UPGRADES.forEach((u, i) => {
    const y = UPGRADE_ROW_Y + i * UPGRADE_ROW_H;
    buttons.push({ id: `up:${u.id}`, kind: 'upgrade', upgrade: u.id, x: 560, y, w: 120, h: 28, label: `Buy ${u.cost}g` });
  });
  buttons.push({ id: 'sail', kind: 'sail', x: 880, y: 580, w: 150, h: 48, label: 'Set sail' });
  return buttons;
}

function dim(ctx, alpha) {
  ctx.fillStyle = `rgba(8,20,30,${alpha})`;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

function centreText(ctx, text, y, font, colour) {
  ctx.fillStyle = colour;
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.fillText(text, VIEW.width / 2, y);
}

export function drawTitle(ctx, state) {
  dim(ctx, 0.35);
  // Parchment banner
  ctx.fillStyle = PALETTE.parchment;
  ctx.strokeStyle = '#8a6b3a';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(VIEW.width / 2 - 380, 150, 760, 330, 14); ctx.fill(); ctx.stroke();
  centreText(ctx, 'GALE & GUNPOWDER', 240, 'bold 52px Georgia, serif', '#3a2a16');
  centreText(ctx, 'A pirate sailing game', 282, 'italic 22px Georgia, serif', '#5a4632');
  centreText(ctx, 'Sail the charted sea. Trade, refit, dig up treasure —', 330, '18px Georgia, serif', '#3a2a16');
  centreText(ctx, 'and mind the navy cutters on the horizon.', 358, '18px Georgia, serif', '#3a2a16');
  centreText(ctx, 'A/D steer · W/S sail · Q/E broadsides · F dock / dig', 402, '16px Georgia, serif', '#5a4632');
  centreText(ctx, 'Press Enter or click to set sail', 448, 'bold 22px Georgia, serif', '#8a2f2f');
  void state;
}

export function drawPort(ctx, state, world) {
  const port = state.docked;
  if (!port) return;
  dim(ctx, 0.45);
  const p = state.player;
  ctx.fillStyle = PALETTE.parchment;
  ctx.strokeStyle = '#8a6b3a';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(PORT_PANEL.x, PORT_PANEL.y, PORT_PANEL.w, PORT_PANEL.h, 14); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#3a2a16';
  ctx.font = 'bold 32px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${port.name} — trade & refit`, PORT_PANEL.x + 30, PORT_PANEL.y + 48);
  ctx.font = '18px Georgia, serif';
  ctx.fillText(`${p.gold} gold · hull ${Math.ceil(p.hull)}/${p.maxHull} · crew ${p.crew} · cannons ${p.cannons}`, PORT_PANEL.x + 30, PORT_PANEL.y + 78);
  // Goods table
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText('Good', 270, 180);
  ctx.fillText('Price', 430, 180);
  ctx.fillText('Aboard', 720, 180);
  ctx.font = '16px Georgia, serif';
  GOODS.forEach((g, i) => {
    const y = GOOD_ROW_Y + i * GOOD_ROW_H;
    ctx.fillStyle = '#3a2a16';
    ctx.fillText(g.name, 270, y + 24);
    ctx.fillText(`${world.priceFor(port, g.id)}g`, 430, y + 24);
    ctx.fillText(`${p.cargo[g.id] || 0}`, 720, y + 24);
  });
  // Upgrades
  ctx.fillStyle = '#3a2a16';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText('Refit (spend gold)', 270, UPGRADE_ROW_Y - 12);
  ctx.font = '15px Georgia, serif';
  UPGRADES.forEach((u, i) => {
    const y = UPGRADE_ROW_Y + i * UPGRADE_ROW_H;
    ctx.fillStyle = '#3a2a16';
    ctx.fillText(`${u.name} — ${u.note}`, 270, y + 19);
  });
  // Buttons
  for (const b of portButtons()) {
    ctx.fillStyle = b.kind === 'sail' ? '#8a2f2f' : '#2b4a7a';
    ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 8); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 5);
    ctx.textAlign = 'left';
  }
  ctx.fillStyle = '#5a4632';
  ctx.font = '14px Georgia, serif';
  ctx.fillText('Click Buy / Sell, or press F to set sail. Prices differ by port — buy low, sail far, sell high.', PORT_PANEL.x + 30, PORT_PANEL.y + PORT_PANEL.h - 18);
}

export function drawPaused(ctx) {
  dim(ctx, 0.55);
  centreText(ctx, 'PAUSED', 320, 'bold 48px Georgia, serif', PALETTE.parchment);
  centreText(ctx, 'Press P to resume · R to restart', 370, '20px Georgia, serif', PALETTE.text);
}

export function drawGameOver(ctx, state) {
  dim(ctx, 0.6);
  centreText(ctx, 'SUNK!', 290, 'bold 56px Georgia, serif', '#e88a6b');
  centreText(ctx, `Your brig went down with ${state.player.gold} gold and fame ${state.player.fame}.`, 340, '20px Georgia, serif', PALETTE.text);
  centreText(ctx, 'Press Enter to sail again', 390, 'bold 22px Georgia, serif', PALETTE.gold);
}
