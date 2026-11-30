// Island generation for PULAU BARA: beach ring, grass heart, pond, trees,
// rocks, bushes and berry bushes, all from one fixed seed.
// One clear job: build the world the player survives on.
import { WORLD_W, WORLD_H } from './config.js';
import { makeRng, range, rangeInt } from './random.js';

export const ISLAND_SEED = 20261130;

function onLand(x, y) {
  // Ellipse island: beach near the rim, grass inside.
  const cx = WORLD_W / 2, cy = WORLD_H / 2;
  const nx = (x - cx) / (WORLD_W / 2 - 30);
  const ny = (y - cy) / (WORLD_H / 2 - 30);
  return nx * nx + ny * ny < 1;
}

function scatter(rng, count, minGap, placed, minX, maxX, minY, maxY) {
  const out = [];
  let tries = 0;
  while (out.length < count && tries < count * 40) {
    tries++;
    const x = range(rng, minX, maxX);
    const y = range(rng, minY, maxY);
    if (!onLand(x, y)) continue;
    if (placed.some((p) => Math.hypot(p.x - x, p.y - y) < minGap)) continue;
    out.push({ x, y });
  }
  return out;
}

export function generateIsland() {
  const rng = makeRng(ISLAND_SEED);
  const placed = [];
  const pond = { x: WORLD_W * 0.68, y: WORLD_H * 0.62, r: 95 };
  const resources = [];

  for (const p of scatter(rng, 26, 70, placed, 90, WORLD_W - 90, 90, WORLD_H - 90)) {
    placed.push(p);
    resources.push({ kind: 'tree', x: p.x, y: p.y, hp: 3, maxHp: 3, sway: rng() * 6.28 });
  }
  for (const p of scatter(rng, 14, 80, placed, 90, WORLD_W - 90, 90, WORLD_H - 90)) {
    placed.push(p);
    resources.push({ kind: 'rock', x: p.x, y: p.y, hp: 3, maxHp: 3, sway: 0 });
  }
  for (const p of scatter(rng, 12, 70, placed, 90, WORLD_W - 90, 90, WORLD_H - 90)) {
    placed.push(p);
    resources.push({ kind: 'bush', x: p.x, y: p.y, hp: 2, maxHp: 2, sway: rng() * 6.28 });
  }
  for (const p of scatter(rng, 10, 70, placed, 90, WORLD_W - 90, 90, WORLD_H - 90)) {
    placed.push(p);
    resources.push({ kind: 'berry', x: p.x, y: p.y, hp: 2, maxHp: 2, sway: rng() * 6.28 });
  }
  // A few ember flowers: decoration that also glows at night.
  const flowers = scatter(rng, 18, 60, placed, 90, WORLD_W - 90, 90, WORLD_H - 90);
  const embers = [];
  for (let i = 0; i < 90; i++) {
    embers.push({
      x: range(rng, 60, WORLD_W - 60), y: range(rng, 60, WORLD_H - 60),
      s: range(rng, 1, 3), v: range(rng, 8, 26), drift: range(rng, -8, 8), phase: rng() * 6.28,
    });
  }
  const clouds = [];
  for (let i = 0; i < 7; i++) {
    clouds.push({ x: range(rng, 0, WORLD_W), y: range(rng, 40, 320), s: range(rng, 0.7, 1.5), v: range(rng, 4, 10) });
  }
  return {
    seed: ISLAND_SEED, pond, resources, flowers, embers, clouds,
    startX: WORLD_W / 2, startY: WORLD_H / 2 - 40,
    regrowTimer: 0,
  };
}

// A harvested node slowly regrows so the island never runs dry.
export function regrowResources(world, dt) {
  world.regrowTimer += dt;
  if (world.regrowTimer < 6) return;
  world.regrowTimer = 0;
  for (const r of world.resources) {
    if (r.hp < r.maxHp && Math.random() < 0.25) r.hp++;
  }
}

export function nearestResource(world, x, y, maxDist) {
  let best = null, bestD = maxDist;
  for (const r of world.resources) {
    if (r.hp <= 0) continue;
    const d = Math.hypot(r.x - x, r.y - y);
    if (d < bestD) { best = r; bestD = d; }
  }
  return best;
}
