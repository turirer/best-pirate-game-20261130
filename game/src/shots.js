// Staged screenshot scenes behind ?shot=battle|port|storm|title. Each one
// arranges the real world (same rules, same drawing) into a readable moment
// and freezes it, so the same seed always gives the same frame.
import { STEP } from './settings.js';
import { SCREEN_PLAY, SCREEN_PORT, SCREEN_TITLE } from './screens.js';

export function stageShot(name, world) {
  world.reset();
  const state = world.state;
  const p = state.player;

  if (name === 'title') {
    p.x = 3000; p.y = 2400; p.sail = 3; p.speed = 150; p.heading = -0.5;
    return { screen: SCREEN_TITLE };
  }

  if (name === 'port') {
    const port = state.ports[0];
    p.x = port.x + 40; p.y = port.y + 120; p.speed = 0; p.sail = 0;
    p.gold = 340; p.hull = 82;
    p.cargo = { rum: 4, timber: 2, coffee: 3, silk: 1, spice: 2 };
    p.crew = 10; p.cannons = 3;
    state.docked = port;
    return { screen: SCREEN_PORT };
  }

  if (name === 'storm') {
    const storm = state.storms[0];
    p.x = storm.x; p.y = storm.y; p.heading = 0.4; p.sail = 2; p.speed = 90;
    p.gold = 210; p.hull = 64;
    p.cargo = { rum: 2, timber: 0, coffee: 1, silk: 0, spice: 3 };
    state.wind.dir = 0.4;
    state.wind.strength = 1;
    for (let i = 0; i < 30; i += 1) world.step(STEP, { rudder: 0, sailDelta: 0, firePort: false, fireStarboard: false, interact: false }, false);
    p.hull = 64;
    return { screen: SCREEN_PLAY };
  }

  // battle (default): mid-broadside, enemy sail abeam, balls in the air.
  p.x = 3000; p.y = 2400; p.heading = -0.35; p.sail = 3; p.speed = 165;
  p.gold = 260; p.hull = 78; p.fame = 4; p.wanted = 1;
  p.cargo = { rum: 3, timber: 1, coffee: 2, silk: 2, spice: 1 };
  p.crew = 12; p.cannons = 3;
  state.wind.dir = -0.35;
  state.wind.strength = 0.85;
  const foe = state.ships[0];
  foe.kind = 'navy'; foe.name = 'Navy cutter';
  foe.hull = 62; foe.maxHull = 85; foe.cannons = 3;
  foe.x = p.x + 250; foe.y = p.y - 40; foe.heading = Math.PI + 0.5; foe.sail = 3; foe.speed = 120;
  foe.active = true; foe.sinking = 0;
  const foe2 = state.ships[2];
  foe2.kind = 'pirate'; foe2.name = 'Rival pirate';
  foe2.x = p.x - 420; foe2.y = p.y + 260; foe2.heading = 0.8; foe2.sail = 2; foe2.speed = 80;
  foe2.active = true; foe2.sinking = 0;
  // Fire one starboard broadside, then let the balls fly a few steps.
  world.fireBroadside(p, 'starboard', true);
  for (let i = 0; i < 14; i += 1) world.step(STEP, { rudder: 0, sailDelta: 0, firePort: false, fireStarboard: false, interact: false }, true);
  // Keep the foe framed abeam after the steps.
  foe.x = p.x + 250; foe.y = p.y - 40;
  p.reloadStarboard = 0; p.reloadPort = 0;
  return { screen: SCREEN_PLAY };
}
