// Boot and the one loop: fixed 1/60 s simulation steps, then one paint.
// Screens: title, play, port, paused, game over. Exposes window.__pirate
// for automated play-checks, and ?shot= scenes for screenshots.
import { STEP, VIEW } from './settings.js';
import { createRandom } from './rng.js';
import { createWorld, EVENT_HIT, EVENT_SUNK, EVENT_TREASURE } from './world.js';
import { ACTION_CONFIRM, ACTION_INTERACT, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createAudio } from './audio.js';
import { drawBroadsideArc, drawShip, drawWorld } from './art.js';
import { drawHud } from './hud.js';
import { drawGameOver, drawPaused, drawPort, drawTitle, portButtons, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_PORT, SCREEN_TITLE } from './screens.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');
const world = createWorld(createRandom(seed));
const audio = createAudio();

let screen = SCREEN_TITLE;
let undockCooldown = 0;

function announce(text) { status.textContent = text; }

function camera() {
  const p = world.state.player;
  return {
    x: Math.max(0, Math.min(6000 - VIEW.width, p.x - VIEW.width / 2)),
    y: Math.max(0, Math.min(4800 - VIEW.height, p.y - VIEW.height / 2)),
  };
}

function paint() {
  const state = world.state;
  const cam = camera();
  drawWorld(ctx, state, cam.x, cam.y);
  if (screen === SCREEN_PLAY || screen === SCREEN_PORT || screen === SCREEN_PAUSED) {
    drawBroadsideArc(ctx, state.player, cam.x, cam.y, state.player.reloadPort <= 0 || state.player.reloadStarboard <= 0);
  }
  for (const ship of state.ships) drawShip(ctx, ship, cam.x, cam.y, false, state.time);
  drawShip(ctx, state.player, cam.x, cam.y, true, state.time);
  if (screen !== SCREEN_TITLE) drawHud(ctx, state, world);
  if (screen === SCREEN_TITLE) drawTitle(ctx, state);
  else if (screen === SCREEN_PORT) drawPort(ctx, state, world);
  else if (screen === SCREEN_PAUSED) drawPaused(ctx);
  else if (screen === SCREEN_OVER) drawGameOver(ctx, state);
}

function startGame() {
  world.reset();
  screen = SCREEN_PLAY;
  announce('Playing. Sail with W, steer with A and D.');
}

function leavePort() {
  world.state.docked = null;
  screen = SCREEN_PLAY;
  undockCooldown = 0.4;
  announce('Back at sea.');
}

function handlePortClicks(clicks) {
  const port = world.state.docked;
  if (!port) return;
  for (const click of clicks) {
    for (const b of portButtons()) {
      if (click.x >= b.x && click.x <= b.x + b.w && click.y >= b.y && click.y <= b.y + b.h) {
        if (b.kind === 'buy' && world.buyGood(port, b.good)) audio.coin();
        else if (b.kind === 'sell' && world.sellGood(port, b.good)) audio.coin();
        else if (b.kind === 'upgrade' && world.buyUpgrade(b.upgrade)) audio.coin();
        else if (b.kind === 'sail') leavePort();
      }
    }
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  screen = scene.screen;
  let painted = 0;
  function frame() {
    paint();
    painted += 1;
    if (painted < 2) requestAnimationFrame(frame);
    else window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}

function runGame() {
  const input = createInput(canvas);
  let accumulator = 0;
  let last = performance.now();

  // Port keyboard trading: digits buy, shift+digits sell, F leaves (handled below).
  window.addEventListener('keydown', (e) => {
    if (screen !== SCREEN_PORT) return;
    const port = world.state.docked;
    if (!port) return;
    const goods = ['rum', 'timber', 'coffee', 'silk', 'spice'];
    const idx = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'].indexOf(e.code);
    if (idx >= 0) {
      if (e.shiftKey) { if (world.sellGood(port, goods[idx])) audio.coin(); }
      else if (world.buyGood(port, goods[idx])) audio.coin();
    }
  });

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const actions = input.takeActions();
    const clicks = input.takeClicks();
    if (actions & ACTION_CONFIRM) audio.unlock();

    if ((screen === SCREEN_TITLE || screen === SCREEN_OVER) && (actions & ACTION_CONFIRM)) {
      startGame();
    } else if (actions & ACTION_RESTART && screen !== SCREEN_TITLE) {
      startGame();
    } else if (screen === SCREEN_PLAY && (actions & ACTION_PAUSE)) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (screen === SCREEN_PAUSED && (actions & (ACTION_PAUSE | ACTION_CONFIRM))) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    } else if (screen === SCREEN_PORT && (actions & ACTION_INTERACT)) {
      leavePort();
    }

    if (screen === SCREEN_PORT) handlePortClicks(clicks);

    undockCooldown = Math.max(0, undockCooldown - STEP);
    if (screen === SCREEN_TITLE) {
      world.step(STEP, { rudder: 0, sailDelta: 0, firePort: false, fireStarboard: false, interact: false }, true);
      accumulator = 0;
    } else if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        const f = input.takeFrame();
        const events = world.step(STEP, {
          rudder: input.rudder(),
          sailDelta: f.sailDelta,
          firePort: f.firePort,
          fireStarboard: f.fireStarboard,
          interact: (actions & ACTION_INTERACT) !== 0 && undockCooldown <= 0,
        }, false);
        if (f.firePort || f.fireStarboard) audio.cannon();
        if (events & EVENT_HIT) audio.hit();
        if (events & EVENT_TREASURE) audio.dig();
        if (events & EVENT_SUNK) {
          screen = SCREEN_OVER;
          announce('Sunk. Press Enter to sail again.');
        }
        if (world.state.docked !== null) {
          screen = SCREEN_PORT;
          audio.bell();
          announce(`Docked at ${world.state.docked.name}.`);
        }
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    audio.setWind(screen === SCREEN_PLAY ? world.state.player.speed / 210 : 0);
    paint();
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) screen = SCREEN_PAUSED;
  });

  announce('Gale and Gunpowder. Press Enter to set sail.');
  requestAnimationFrame(frame);
}

// Test API for automated play-checks and screenshots.
window.__pirate = {
  world,
  state() {
    const s = world.state;
    const p = s.player;
    return {
      screen,
      x: p.x, y: p.y, speed: p.speed, hull: p.hull, gold: p.gold, fame: p.fame,
      cargo: world.cargoTotal(),
      balls: s.balls.length,
      docked: s.docked ? s.docked.name : null,
    };
  },
};

if (shotName) runShot(shotName);
else runGame();
