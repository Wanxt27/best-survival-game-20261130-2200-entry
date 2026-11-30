// Player, inventory, gathering, eating, crafting and building for PULAU BARA.
// One clear job: everything the castaway does with hands, hunger and resources.
import {
  PLAYER_SPEED, PLAYER_RADIUS, GATHER_RANGE, CAMPFIRE_LIGHT,
  BUILDINGS, RECIPES, FOOD, canAfford, payCost,
} from './config.js';
import { clamp, dist } from './random.js';
import { nearestResource } from './world.js';

export function makePlayer(x, y) {
  return {
    x, y, vx: 0, vy: 0, facing: 1, radius: PLAYER_RADIUS,
    health: 100, hunger: 100, warmth: 50,
    inv: { wood: 0, stone: 0, fiber: 0, berry: 0, meal: 0, meat: 0, spear: 0 },
    selected: 'berry', swing: 0, dodgeCd: 0, dodgeT: 0, hurtT: 0,
    buildOpen: false, buildChoice: 'campfire', placing: false,
    kills: 0, gathered: 0, daysSurvived: 0,
  };
}

export function nearestFire(G) {
  let best = null, bestD = 1e9;
  for (const b of G.buildings) {
    if (b.kind === 'campfire' || b.kind === 'torch') {
      const d = dist(G.player.x, G.player.y, b.x, b.y);
      if (d < bestD) { best = b; bestD = d; }
    }
  }
  return { building: best, dist: bestD };
}

export function nearShelter(G) {
  return G.buildings.some((b) => b.kind === 'shelter' && dist(G.player.x, G.player.y, b.x, b.y) < 120);
}

export function updatePlayer(G, dt) {
  const p = G.player;
  const inp = G.input;
  p.swing = Math.max(0, p.swing - dt);
  p.dodgeCd = Math.max(0, p.dodgeCd - dt);
  p.dodgeT = Math.max(0, p.dodgeT - dt);
  p.hurtT = Math.max(0, p.hurtT - dt);

  // Movement: WASD / arrows, Space dodges a short step.
  let mx = (inp.down('d', 'arrowright') ? 1 : 0) - (inp.down('a', 'arrowleft') ? 1 : 0);
  let my = (inp.down('s', 'arrowdown') ? 1 : 0) - (inp.down('w', 'arrowup') ? 1 : 0);
  const len = Math.hypot(mx, my) || 1;
  mx /= len; my /= len;
  if (mx !== 0) p.facing = mx > 0 ? 1 : -1;
  const speed = p.dodgeT > 0 ? PLAYER_SPEED * 2.6 : PLAYER_SPEED;
  p.x = clamp(p.x + mx * speed * dt, 50, G.worldW - 50);
  p.y = clamp(p.y + my * speed * dt, 50, G.worldH - 50);
  if (inp.wasPressed(' ') && p.dodgeCd <= 0) { p.dodgeT = 0.18; p.dodgeCd = 0.9; }

  // Hunger drains; empty hunger drains health. Warmth near fire, cold at night.
  p.hunger = clamp(p.hunger - dt * 0.55, 0, 100);
  if (p.hunger <= 0) p.health = clamp(p.health - dt * 2.2, 0, 100);
  const fire = nearestFire(G);
  const isNight = G.timeOfDay > 0.72 || G.timeOfDay < 0.08;
  if (fire.building && fire.dist < CAMPFIRE_LIGHT + 40) p.warmth = clamp(p.warmth + dt * 22, 0, 100);
  else p.warmth = clamp(p.warmth - dt * (isNight ? 6 : 2), 0, 100);
  if (p.warmth <= 0) p.health = clamp(p.health - dt * 1.5, 0, 100);
  if (nearShelter(G) && p.health < 100) p.health = clamp(p.health + dt * 1.6, 0, 100);

  // Hotbar 1-7 selects an item; E eats the selected food.
  const hotkeys = ['1', '2', '3', '4', '5', '6', '7'];
  const itemKeys = ['wood', 'stone', 'fiber', 'berry', 'meal', 'meat', 'spear'];
  hotkeys.forEach((k, i) => { if (inp.wasPressed(k)) p.selected = itemKeys[i]; });
  if (inp.wasPressed('e')) eatSelected(G);
  if (inp.wasPressed('b')) { p.buildOpen = !p.buildOpen; p.placing = false; G.sound.ensure(); }
  if (inp.wasPressed('c')) craftSpear(G);
  if (inp.wasPressed('r')) roastAtFire(G);

  // Mouse click: chop / mine / pick / attack, or place a building.
  if (inp.clicked) {
    G.sound.ensure();
    if (p.placing) placeBuilding(G);
    else attackOrGather(G);
  }
  if (p.buildOpen) {
    const order = Object.keys(BUILDINGS);
    order.forEach((k, i) => { if (inp.wasPressed(String(i + 1))) p.buildChoice = k; });
    if (inp.wasPressed('enter')) { p.placing = true; p.buildOpen = false; }
  }
  if (p.health <= 0 && G.phase === 'play') {
    G.phase = 'dead';
    G.banner = `You fell on Day ${G.day} — the ember isle keeps your bones.`;
    G.bannerT = 6;
  }
}

export function eatSelected(G) {
  const p = G.player;
  const food = FOOD[p.selected];
  if (!food || (p.inv[p.selected] || 0) <= 0) return;
  p.inv[p.selected]--;
  p.hunger = clamp(p.hunger + food.hunger, 0, 100);
  p.health = clamp(p.health + food.health, 0, 100);
  G.sound.eat();
  G.floaters.push({ x: p.x, y: p.y - 30, text: `+${food.hunger} hunger`, t: 1.2, color: '#ffd166' });
}

export function craftSpear(G) {
  const p = G.player;
  if (p.inv.spear >= 1) return;
  if (!canAfford(p.inv, RECIPES.spear.cost)) {
    G.banner = 'Need 3 Wood + 2 Stone to craft a Spear (C)';
    G.bannerT = 2.5;
    return;
  }
  payCost(p.inv, RECIPES.spear.cost);
  p.inv.spear = 1;
  G.sound.build();
  G.banner = 'Spear crafted! Click wolves to thrust.';
  G.bannerT = 2.5;
}

export function roastAtFire(G) {
  const p = G.player;
  const fire = nearestFire(G);
  if (!fire.building || fire.dist > CAMPFIRE_LIGHT + 30) {
    G.banner = 'Stand by a campfire to roast (R)';
    G.bannerT = 2;
    return;
  }
  if ((p.inv.meat || 0) > 0) {
    p.inv.meat--; p.inv.meal++;
    G.sound.build();
    G.floaters.push({ x: p.x, y: p.y - 30, text: 'Roasted wolf meat!', t: 1.4, color: '#e8a33d' });
  } else if ((p.inv.berry || 0) >= 2) {
    p.inv.berry -= 2; p.inv.meal++;
    G.sound.build();
    G.floaters.push({ x: p.x, y: p.y - 30, text: 'Roasted a meal!', t: 1.4, color: '#e8a33d' });
  } else {
    G.banner = 'Need 2 Berries or 1 Wolf Meat to roast (R)';
    G.bannerT = 2;
  }
}

export function attackOrGather(G) {
  const p = G.player;
  p.swing = 0.28;
  // Wolves first: thrust the nearest wolf in reach (spear extends reach).
  const reach = p.inv.spear > 0 ? GATHER_RANGE + 26 : GATHER_RANGE;
  let wolf = null, wolfD = reach;
  for (const w of G.wolves) {
    const d = dist(p.x, p.y, w.x, w.y);
    if (d < wolfD) { wolf = w; wolfD = d; }
  }
  if (wolf) {
    wolf.hp -= p.inv.spear > 0 ? 15 : 6;
    wolf.hitT = 0.25;
    wolf.x += (wolf.x - p.x) / (wolfD || 1) * 14;
    wolf.y += (wolf.y - p.y) / (wolfD || 1) * 14;
    G.sound.chop();
    G.floaters.push({ x: wolf.x, y: wolf.y - 24, text: `-${p.inv.spear > 0 ? 15 : 6}`, t: 0.8, color: '#ff6b5e' });
    if (wolf.hp <= 0) killWolf(G, wolf);
    return;
  }
  const res = nearestResource(G.world, p.x, p.y, GATHER_RANGE);
  if (!res) return;
  res.hp--;
  p.gathered++;
  if (res.kind === 'tree') { p.inv.wood += 2; G.sound.chop(); }
  if (res.kind === 'rock') { p.inv.stone += 2; G.sound.clink(); }
  if (res.kind === 'bush') { p.inv.fiber += 2; G.sound.pickup(); }
  if (res.kind === 'berry') { p.inv.berry += 3; G.sound.pickup(); }
  const label = { tree: '+2 Wood', rock: '+2 Stone', bush: '+2 Fiber', berry: '+3 Berries' }[res.kind];
  G.floaters.push({ x: res.x, y: res.y - 30, text: label, t: 1.1, color: '#ffe9a8' });
  G.pickups.push({ x: res.x, y: res.y, tx: p.x, ty: p.y, t: 0, kind: res.kind });
  if (res.hp <= 0) {
    G.floaters.push({ x: res.x, y: res.y - 48, text: res.kind === 'tree' ? 'Tree felled!' : 'Depleted', t: 1.2, color: '#ffd166' });
  }
}

export function killWolf(G, wolf) {
  G.wolves = G.wolves.filter((w) => w !== wolf);
  G.player.kills++;
  G.player.inv.meat += 1;
  G.sound.wolfDie();
  G.floaters.push({ x: wolf.x, y: wolf.y - 30, text: '+1 Wolf Meat', t: 1.4, color: '#e8a33d' });
  G.banner = `Wolf driven off! (${G.player.kills} defeated — roast its meat at a fire)`;
  G.bannerT = 2.5;
}

export function placeBuilding(G) {
  const p = G.player;
  const def = BUILDINGS[p.buildChoice];
  if (!canAfford(p.inv, def.cost)) {
    G.banner = `Need ${Object.entries(def.cost).map(([k, v]) => `${v} ${k}`).join(' + ')} for ${def.name}`;
    G.bannerT = 2.5;
    p.placing = false;
    return;
  }
  const wx = G.input.mouseWorldX, wy = G.input.mouseWorldY;
  if (dist(wx, wy, p.x, p.y) > 190) {
    G.banner = 'Too far — build closer to yourself';
    G.bannerT = 2;
    return;
  }
  payCost(p.inv, def.cost);
  G.buildings.push({ kind: p.buildChoice, x: wx, y: wy, t: 0 });
  G.sound.build();
  G.floaters.push({ x: wx, y: wy - 26, text: `${def.name} built!`, t: 1.4, color: '#9fe08a' });
  p.placing = false;
}
