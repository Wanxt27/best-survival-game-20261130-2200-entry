// Shadow wolves for PULAU BARA: spawn at dusk, hunt through the night,
// circle outside campfire light and lunge when the player leaves it.
// One clear job: the threat that makes the day-night rhythm matter.
import { WORLD_W, WORLD_H, WOLF_AVOID_FIRE, CAMPFIRE_LIGHT } from './config.js';
import { clamp, dist } from './random.js';

export function makeWolf(x, y) {
  return { x, y, hp: 30, maxHp: 30, speed: 62 + Math.random() * 22, lungeT: 0, hitT: 0, growlT: Math.random() * 3, phase: Math.random() * 6.28 };
}

export function spawnWolves(G, count) {
  for (let i = 0; i < count; i++) {
    const side = Math.floor(Math.random() * 4);
    let x, y;
    if (side === 0) { x = 80 + Math.random() * (WORLD_W - 160); y = 80; }
    else if (side === 1) { x = 80 + Math.random() * (WORLD_W - 160); y = WORLD_H - 80; }
    else if (side === 2) { x = 80; y = 80 + Math.random() * (WORLD_H - 160); }
    else { x = WORLD_W - 80; y = 80 + Math.random() * (WORLD_H - 160); }
    G.wolves.push(makeWolf(x, y));
  }
  G.sound.growl();
  G.banner = `Dusk! ${count} shadow wolves stalk the isle — stay in the firelight!`;
  G.bannerT = 3.5;
}

export function updateWolves(G, dt) {
  const p = G.player;
  for (const w of G.wolves) {
    w.hitT = Math.max(0, w.hitT - dt);
    w.growlT -= dt;
    if (w.growlT <= 0) { w.growlT = 4 + Math.random() * 5; G.sound.growl(); }
    const d = dist(w.x, w.y, p.x, p.y);
    // Campfire light repels: wolves circle just outside it.
    let fireD = 1e9, fireX = 0, fireY = 0;
    for (const b of G.buildings) {
      if (b.kind !== 'campfire') continue;
      const bd = dist(w.x, w.y, b.x, b.y);
      if (bd < fireD) { fireD = bd; fireX = b.x; fireY = b.y; }
    }
    const inFire = fireD < WOLF_AVOID_FIRE;
    let tx, ty;
    if (inFire) {
      // Circle the fire at its edge, waiting.
      const ang = Math.atan2(w.y - fireY, w.x - fireX) + dt * 0.7;
      tx = fireX + Math.cos(ang) * (WOLF_AVOID_FIRE + 12);
      ty = fireY + Math.sin(ang) * (WOLF_AVOID_FIRE + 12);
    } else {
      tx = p.x; ty = p.y;
    }
    const dx = tx - w.x, dy = ty - w.y;
    const len = Math.hypot(dx, dy) || 1;
    // Lunge when close and the player is outside the firelight.
    const playerNearFire = G.buildings.some((b) => b.kind === 'campfire' && dist(p.x, p.y, b.x, b.y) < CAMPFIRE_LIGHT);
    if (d < 70 && !playerNearFire) w.lungeT = 0.35;
    const speed = w.lungeT > 0 ? w.speed * 2.6 : w.speed;
    w.lungeT = Math.max(0, w.lungeT - dt);
    // Walls block wolves.
    let nx = w.x + (dx / len) * speed * dt;
    let ny = w.y + (dy / len) * speed * dt;
    for (const b of G.buildings) {
      if (b.kind !== 'wall' && b.kind !== 'shelter') continue;
      if (dist(nx, ny, b.x, b.y) < 34) { nx = w.x; ny = w.y; }
    }
    w.x = clamp(nx, 40, WORLD_W - 40);
    w.y = clamp(ny, 40, WORLD_H - 40);
    // Bite: contact hurts the player (dodge frames protect).
    if (d < p.radius + 20 && p.dodgeT <= 0 && p.hurtT <= 0) {
      p.health = clamp(p.health - 12, 0, 100);
      p.hurtT = 0.8;
      w.lungeT = 0;
      G.sound.hurt();
      G.floaters.push({ x: p.x, y: p.y - 30, text: '-12 HP — wolf bite!', t: 1.2, color: '#ff6b5e' });
    }
  }
}
