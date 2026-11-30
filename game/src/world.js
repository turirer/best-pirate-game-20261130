// The sea itself: wind, ships, cannonballs, storms, ports and treasure.
// One fixed-step update advances everything; rendering only reads state.
import { GOODS, PORT_DEFS, SHIP, UPGRADES, WORLD } from './settings.js';

export const EVENT_NONE = 0;
export const EVENT_SUNK = 1;
export const EVENT_HIT = 2;
export const EVENT_TREASURE = 4;

const TAU = Math.PI * 2;

export function wrapAngle(a) {
  while (a > Math.PI) a -= TAU;
  while (a < -Math.PI) a += TAU;
  return a;
}

export function angleDiff(a, b) { return wrapAngle(a - b); }

function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

function makePlayer() {
  return {
    x: 1150, y: 1650, heading: -Math.PI / 3, speed: 0, sail: 0,
    hull: 100, maxHull: 100, gold: 120, fame: 0, wanted: 0,
    crew: 8, cannons: 2, canvasLvl: 0, hullLvl: 0,
    cargo: { rum: 0, timber: 0, coffee: 0, silk: 0, spice: 0 },
    reloadPort: 0, reloadStarboard: 0, hurtFlash: 0, digFlash: 0,
    name: 'Your brig',
  };
}

function cargoTotal(player) {
  let n = 0;
  for (const g of GOODS) n += player.cargo[g.id] || 0;
  return n;
}

function cargoWeight(player) {
  let w = 0;
  for (const g of GOODS) w += (player.cargo[g.id] || 0) * g.weight;
  return w;
}

export function createWorld(random) {
  const state = {
    time: 0,
    wind: { dir: -0.6, strength: 0.7, drift: 0 },
    player: makePlayer(),
    ships: [],
    balls: [],
    splashes: [],
    ports: [],
    islands: [],
    reefs: [],
    storms: [],
    treasure: null,
    docked: null,
    message: '',
    messageTime: 0,
    seedNote: 'fresh sea',
  };

  function priceFor(port, goodId) {
    const good = GOODS.find((g) => g.id === goodId);
    return Math.max(2, Math.round(good.base * port.prices[goodId]));
  }

  function buildSea() {
    state.ports = PORT_DEFS.map((def) => {
      const prices = {};
      for (const g of GOODS) prices[g.id] = random.range(0.55, 1.8);
      return { ...def, prices, radius: 90 };
    });
    state.islands = [];
    for (let i = 0; i < 9; i += 1) {
      state.islands.push({
        x: random.range(400, WORLD.width - 400),
        y: random.range(400, WORLD.height - 400),
        r: random.range(110, 240),
        name: random.pick(['Gull Isle', 'Palm Rock', 'Widow Reef Isle', 'Tern Cay', 'Low Sand', 'Crab Bank', 'Masthead Isle', 'Drowned Bell Isle', 'Sparrow Cay']),
      });
    }
    state.reefs = [];
    for (let i = 0; i < 7; i += 1) {
      state.reefs.push({ x: random.range(300, WORLD.width - 300), y: random.range(300, WORLD.height - 300), r: random.range(90, 170) });
    }
    state.storms = [];
    for (let i = 0; i < 3; i += 1) {
      state.storms.push({
        x: random.range(800, WORLD.width - 800), y: random.range(800, WORLD.height - 800),
        r: random.range(420, 560), vx: random.range(-14, 14), vy: random.range(-10, 10),
        spin: random.range(0, TAU),
      });
    }
    state.ships = [];
    const kinds = ['navy', 'navy', 'pirate', 'pirate', 'merchant', 'merchant', 'pirate', 'navy'];
    for (let i = 0; i < kinds.length; i += 1) {
      const kind = kinds[i];
      state.ships.push({
        kind,
        x: random.range(600, WORLD.width - 600),
        y: random.range(600, WORLD.height - 600),
        heading: random.range(0, TAU), speed: 0, sail: 2,
        hull: kind === 'navy' ? 85 : kind === 'pirate' ? 70 : 55,
        maxHull: kind === 'navy' ? 85 : kind === 'pirate' ? 70 : 55,
        cannons: kind === 'merchant' ? 1 : 3,
        reload: random.range(1, 3), think: 0, state: 'sail', prey: null,
        sinking: 0, active: true, hurtFlash: 0,
        name: kind === 'navy' ? 'Navy cutter' : kind === 'pirate' ? 'Rival pirate' : 'Merchant brig',
        waypoint: { x: random.range(500, WORLD.width - 500), y: random.range(500, WORLD.height - 500) },
      });
    }
    placeTreasure();
  }

  function placeTreasure() {
    const isle = random.pick(state.islands);
    const a = random.range(0, TAU);
    state.treasure = {
      x: isle.x + Math.cos(a) * (isle.r + 130),
      y: isle.y + Math.sin(a) * (isle.r + 130),
      isle: isle.name,
      gold: random.int(140, 320),
      found: false,
    };
  }

  function reset() {
    state.time = 0;
    state.wind = { dir: random.range(-Math.PI, Math.PI), strength: random.range(0.45, 0.95), drift: 0 };
    state.player = makePlayer();
    state.balls = [];
    state.splashes = [];
    state.docked = null;
    state.message = '';
    state.messageTime = 0;
    buildSea();
  }

  function say(text) {
    state.message = text;
    state.messageTime = 4;
  }

  function pointOfSailFactor(heading) {
    const dot = Math.cos(angleDiff(heading, state.wind.dir));
    return 0.28 + 0.72 * ((dot + 1) / 2);
  }

  function targetSpeed(ship, isPlayer) {
    const sailFrac = ship.sail / 3;
    let max = SHIP.maxSpeed * (isPlayer ? 1 + ship.canvasLvl * 0.12 : 0.92);
    if (isPlayer) max *= Math.max(0.55, 1 - cargoWeight(ship) * 0.008);
    return sailFrac * max * pointOfSailFactor(ship.heading) * (0.55 + state.wind.strength * 0.6);
  }

  function sailShip(ship, dt, isPlayer) {
    const target = targetSpeed(ship, isPlayer);
    const rate = target > ship.speed ? SHIP.accel : SHIP.accel * 1.6;
    ship.speed += Math.sign(target - ship.speed) * Math.min(Math.abs(target - ship.speed), rate * dt);
    // Gentle swell: a small sideways drift that never takes the helm away.
    const swell = Math.sin(state.time * 0.5 + ship.x * 0.001) * 4;
    ship.x += Math.cos(ship.heading) * ship.speed * dt;
    ship.y += Math.sin(ship.heading) * ship.speed * dt + swell * dt;
    ship.x = Math.max(60, Math.min(WORLD.width - 60, ship.x));
    ship.y = Math.max(60, Math.min(WORLD.height - 60, ship.y));
    for (const isle of state.islands) {
      const d = dist(ship, isle);
      if (d < isle.r + SHIP.radius && d > 0.01) {
        const push = (isle.r + SHIP.radius - d);
        ship.x += ((ship.x - isle.x) / d) * push;
        ship.y += ((ship.y - isle.y) / d) * push;
        ship.speed *= 0.6;
      }
    }
  }

  function inStorm(ship) {
    for (const s of state.storms) if (dist(ship, s) < s.r) return s;
    return null;
  }

  function onReef(ship) {
    for (const r of state.reefs) if (dist(ship, r) < r.r) return true;
    return false;
  }

  function fireBroadside(ship, side, isPlayer) {
    const base = ship.heading + (side === 'port' ? -Math.PI / 2 : Math.PI / 2);
    const count = Math.max(1, ship.cannons);
    for (let i = 0; i < count; i += 1) {
      const spread = (i - (count - 1) / 2) * 0.09 + random.range(-0.03, 0.03);
      const a = base + spread;
      state.balls.push({
        x: ship.x + Math.cos(base) * 18, y: ship.y + Math.sin(base) * 18,
        vx: Math.cos(a) * SHIP.ballSpeed + Math.cos(ship.heading) * ship.speed * 0.4,
        vy: Math.sin(a) * SHIP.ballSpeed + Math.sin(ship.heading) * ship.speed * 0.4,
        life: SHIP.broadsideRange / SHIP.ballSpeed,
        fromPlayer: isPlayer,
      });
    }
    const reload = SHIP.reloadSeconds * (isPlayer ? Math.max(0.55, 1 - ship.crew * 0.02) : 1.1);
    if (isPlayer) {
      if (side === 'port') ship.reloadPort = reload; else ship.reloadStarboard = reload;
    } else {
      ship.reload = reload;
    }
    return count;
  }

  function inBroadsideArc(shooter, target, side) {
    const base = shooter.heading + (side === 'port' ? -Math.PI / 2 : Math.PI / 2);
    const d = dist(shooter, target);
    if (d > SHIP.broadsideRange || d < 40) return false;
    const a = Math.atan2(target.y - shooter.y, target.x - shooter.x);
    return Math.abs(angleDiff(a, base)) < SHIP.broadsideHalfArc;
  }

  function steerToward(ship, tx, ty, dt) {
    const want = Math.atan2(ty - ship.y, tx - ship.x);
    const diff = angleDiff(want, ship.heading);
    ship.heading += Math.max(-SHIP.turnRate * dt, Math.min(SHIP.turnRate * dt, diff));
    return Math.abs(diff);
  }

  function updateAi(ship, dt) {
    if (!ship.active || ship.sinking > 0) return;
    const p = state.player;
    const d = dist(ship, p);
    ship.think -= dt;
    if (ship.think <= 0) {
      ship.think = 0.6;
      if (ship.kind === 'navy') ship.state = (p.wanted > 0 || d < 700) ? 'chase' : 'sail';
      else if (ship.kind === 'pirate') ship.state = d < 900 ? (ship.hull > p.hull * 0.5 ? 'chase' : 'flee') : 'sail';
      else ship.state = d < 600 ? 'flee' : 'sail';
      if (ship.state === 'sail' && dist(ship, ship.waypoint) < 200) {
        ship.waypoint = { x: random.range(500, WORLD.width - 500), y: random.range(500, WORLD.height - 500) };
      }
    }
    if (ship.state === 'chase') {
      steerToward(ship, p.x, p.y, dt);
      ship.sail = 3;
      if (d < SHIP.broadsideRange && ship.reload <= 0) {
        if (inBroadsideArc(ship, p, 'port')) fireBroadside(ship, 'port', false);
        else if (inBroadsideArc(ship, p, 'starboard')) fireBroadside(ship, 'starboard', false);
      }
    } else if (ship.state === 'flee') {
      steerToward(ship, ship.x + (ship.x - p.x), ship.y + (ship.y - p.y), dt);
      ship.sail = 3;
    } else {
      steerToward(ship, ship.waypoint.x, ship.waypoint.y, dt);
      ship.sail = 2;
    }
    ship.reload = Math.max(0, ship.reload - dt);
    sailShip(ship, dt, false);
  }

  function updateBalls(dt, events) {
    const p = state.player;
    for (let i = state.balls.length - 1; i >= 0; i -= 1) {
      const b = state.balls[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      let dead = b.life <= 0;
      if (b.fromPlayer) {
        for (const s of state.ships) {
          if (!s.active || s.sinking > 0) continue;
          if (Math.hypot(b.x - s.x, b.y - s.y) < SHIP.radius + 8) {
            s.hull -= random.range(6, 12);
            s.hurtFlash = 0.25;
            dead = true;
            if (s.hull <= 0) {
              s.sinking = 3;
              p.fame += s.kind === 'navy' ? 3 : 2;
              p.wanted = Math.min(3, p.wanted + (s.kind === 'navy' ? 1 : 0));
              p.gold += s.kind === 'merchant' ? 45 : 25;
              say(`Sunk the ${s.name.toLowerCase()}! Plunder aboard.`);
            } else {
              say(`Hit the ${s.name.toLowerCase()}!`);
            }
            break;
          }
        }
      } else if (Math.hypot(b.x - p.x, b.y - p.y) < SHIP.radius + 8) {
        p.hull -= random.range(5, 11);
        p.hurtFlash = 0.3;
        events.value |= EVENT_HIT;
        dead = true;
      }
      if (dead) {
        state.splashes.push({ x: b.x, y: b.y, t: 0 });
        state.balls.splice(i, 1);
      }
    }
    for (let i = state.splashes.length - 1; i >= 0; i -= 1) {
      state.splashes[i].t += dt;
      if (state.splashes[i].t > 0.7) state.splashes.splice(i, 1);
    }
  }

  function nearestPort(maxDist) {
    let best = null;
    let bestD = maxDist;
    for (const port of state.ports) {
      const d = dist(state.player, port);
      if (d < bestD) { bestD = d; best = port; }
    }
    return best;
  }

  function nearTreasure() {
    if (!state.treasure || state.treasure.found) return false;
    return dist(state.player, state.treasure) < 170;
  }

  // input: { rudder: -1|0|1, sailDelta: -1|0|1, firePort, fireStarboard, interact }
  function step(dt, input, attract) {
    const events = { value: EVENT_NONE };
    state.time += dt;
    state.wind.drift += dt;
    state.wind.dir += Math.sin(state.wind.drift * 0.05) * 0.12 * dt + random.range(-0.01, 0.01) * dt * 10;
    state.wind.strength = Math.max(0.25, Math.min(1, state.wind.strength + Math.sin(state.wind.drift * 0.03) * 0.05 * dt));
    state.messageTime = Math.max(0, state.messageTime - dt);

    const p = state.player;
    if (!attract && state.docked === null) {
      p.heading += input.rudder * SHIP.turnRate * dt * (0.5 + Math.min(1, p.speed / 120));
      if (input.sailDelta !== 0) p.sail = Math.max(0, Math.min(3, p.sail + input.sailDelta));
      p.reloadPort = Math.max(0, p.reloadPort - dt);
      p.reloadStarboard = Math.max(0, p.reloadStarboard - dt);
      if (input.firePort && p.reloadPort <= 0) fireBroadside(p, 'port', true);
      if (input.fireStarboard && p.reloadStarboard <= 0) fireBroadside(p, 'starboard', true);
      if (input.interact) {
        const port = nearestPort(260);
        if (port) {
          state.docked = port;
          p.speed = 0; p.sail = 0;
          say(`Docked at ${port.name}.`);
        } else if (nearTreasure()) {
          p.gold += state.treasure.gold;
          p.fame += 2;
          p.digFlash = 1;
          events.value |= EVENT_TREASURE;
          say(`Dug up ${state.treasure.gold} gold at ${state.treasure.isle}!`);
          state.treasure.found = true;
          placeTreasure();
        }
      }
      sailShip(p, dt, true);
      const storm = inStorm(p);
      if (storm) {
        p.x += Math.cos(state.wind.dir) * 26 * dt;
        p.y += Math.sin(state.wind.dir) * 26 * dt;
        p.hull -= 1.6 * dt;
        if (random.chance(dt * 0.4)) say('Storm seas! The hull groans.');
      }
      if (onReef(p) && p.speed > 40) {
        p.hull -= 3 * dt;
        p.speed *= (1 - 0.4 * dt);
        if (random.chance(dt * 0.5)) say('Reefs! Shallows scrape the keel.');
      }
      p.hurtFlash = Math.max(0, p.hurtFlash - dt);
      p.digFlash = Math.max(0, p.digFlash - dt);
    }

    for (const s of state.storms) {
      s.x += s.vx * dt; s.y += s.vy * dt; s.spin += dt * 0.4;
      if (s.x < 300 || s.x > WORLD.width - 300) s.vx *= -1;
      if (s.y < 300 || s.y > WORLD.height - 300) s.vy *= -1;
    }
    for (const ship of state.ships) {
      if (ship.sinking > 0) {
        ship.sinking -= dt;
        if (ship.sinking <= 0) {
          ship.active = false;
          ship.x = random.range(600, WORLD.width - 600);
          ship.y = random.range(600, WORLD.height - 600);
          ship.hull = ship.maxHull;
          ship.sinking = 0;
          ship.active = true;
        }
        continue;
      }
      ship.hurtFlash = Math.max(0, ship.hurtFlash - dt);
      if (!attract) updateAi(ship, dt);
      else sailShip(ship, dt, false);
    }
    updateBalls(dt, events);
    if (p.hull <= 0 && !attract) events.value |= EVENT_SUNK;
    return events.value;
  }

  function buyGood(port, goodId) {
    const p = state.player;
    const price = priceFor(port, goodId);
    if (p.gold < price) { say('Not enough gold.'); return false; }
    p.gold -= price;
    p.cargo[goodId] += 1;
    say(`Bought 1 ${goodId} for ${price} gold.`);
    return true;
  }

  function sellGood(port, goodId) {
    const p = state.player;
    if ((p.cargo[goodId] || 0) <= 0) { say('None aboard to sell.'); return false; }
    const price = priceFor(port, goodId);
    p.cargo[goodId] -= 1;
    p.gold += price;
    say(`Sold 1 ${goodId} for ${price} gold.`);
    return true;
  }

  function buyUpgrade(id) {
    const p = state.player;
    const up = UPGRADES.find((u) => u.id === id);
    if (!up) return false;
    if (p.gold < up.cost) { say('Not enough gold.'); return false; }
    if (id === 'repair' && p.hull >= p.maxHull) { say('Hull is already sound.'); return false; }
    p.gold -= up.cost;
    if (id === 'crew') p.crew += 2;
    else if (id === 'cannons') p.cannons += 1;
    else if (id === 'canvas') p.canvasLvl += 1;
    else if (id === 'hull') { p.maxHull += 25; p.hull = Math.min(p.maxHull, p.hull + 25); p.hullLvl += 1; }
    else if (id === 'repair') p.hull = Math.min(p.maxHull, p.hull + 40);
    say(`${up.name} done.`);
    return true;
  }

  reset();

  return {
    state,
    reset,
    step,
    say,
    priceFor,
    buyGood,
    sellGood,
    buyUpgrade,
    nearestPort,
    nearTreasure,
    cargoTotal: () => cargoTotal(state.player),
    cargoWeight: () => cargoWeight(state.player),
    fireBroadside,
    inBroadsideArc,
  };
}
