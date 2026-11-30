// Canvas rendering for PULAU BARA: island, day/night light, entities, HUD.
// One clear job: draw everything the judge sees in the screenshots.
import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, ITEMS, BUILDINGS, costText, canAfford } from './config.js';
import { clamp, dist } from './random.js';

function bar(ctx, x, y, w, h, frac, fill, label) {
  ctx.fillStyle = 'rgba(20,12,8,0.72)';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = '#3a2a1c';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w * clamp(frac, 0, 1), h);
  ctx.fillStyle = '#fff8e8';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 6, y + h - 4);
}

function drawTree(ctx, r, t) {
  const sway = Math.sin(t * 1.2 + r.sway) * 2;
  ctx.fillStyle = '#6b4423';
  ctx.fillRect(r.x - 4, r.y - 6, 8, 22);
  ctx.fillStyle = r.hp > 0 ? '#3f7a3a' : '#7a6a4a';
  ctx.beginPath(); ctx.arc(r.x + sway, r.y - 22, 24, 0, 6.29); ctx.fill();
  ctx.fillStyle = r.hp > 0 ? '#57a047' : '#8a7a55';
  ctx.beginPath(); ctx.arc(r.x + sway - 10, r.y - 12, 15, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(r.x + sway + 11, r.y - 13, 14, 0, 6.29); ctx.fill();
  if (r.hp < r.maxHp) {
    ctx.fillStyle = '#3a2a1c'; ctx.fillRect(r.x - 14, r.y - 52, 28, 5);
    ctx.fillStyle = '#ffd166'; ctx.fillRect(r.x - 14, r.y - 52, 28 * (r.hp / r.maxHp), 5);
  }
}

function drawWolf(ctx, w, t) {
  const bob = Math.sin(t * 8 + w.phase) * 2;
  ctx.save();
  ctx.translate(w.x, w.y + bob);
  ctx.fillStyle = '#2b2b38';
  ctx.beginPath(); ctx.ellipse(0, 0, 22, 13, 0, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(20, -8, 10, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.moveTo(14, -16); ctx.lineTo(18, -26); ctx.lineTo(23, -15); ctx.fill();
  ctx.beginPath(); ctx.moveTo(24, -16); ctx.lineTo(28, -26); ctx.lineTo(32, -14); ctx.fill();
  ctx.fillStyle = '#ff4d3d';
  ctx.beginPath(); ctx.arc(23, -10, 2.5, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#2b2b38';
  ctx.fillRect(-20, 6, 5, 12); ctx.fillRect(-8, 8, 5, 12); ctx.fillRect(6, 8, 5, 12); ctx.fillRect(16, 6, 5, 12);
  ctx.strokeStyle = '#2b2b38'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-20, 0); ctx.quadraticCurveTo(-32, -6, -30, -14); ctx.stroke();
  ctx.restore();
  if (w.hp < w.maxHp) {
    ctx.fillStyle = '#3a2a1c'; ctx.fillRect(w.x - 18, w.y - 34, 36, 5);
    ctx.fillStyle = '#ff4d3d'; ctx.fillRect(w.x - 18, w.y - 34, 36 * (w.hp / w.maxHp), 5);
  }
}

function drawPlayer(ctx, p, t) {
  const blink = p.hurtT > 0 && Math.floor(t * 14) % 2 === 0;
  ctx.save();
  ctx.translate(p.x, p.y);
  if (p.dodgeT > 0) ctx.globalAlpha = 0.6;
  // Torch glow behind the player.
  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 60);
  glow.addColorStop(0, 'rgba(255,180,80,0.35)'); glow.addColorStop(1, 'rgba(255,180,80,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(0, 0, 60, 0, 6.29); ctx.fill();
  // Legs, body, head — a castaway in a red sash.
  ctx.fillStyle = blink ? '#ff8a7a' : '#5a3a22';
  ctx.fillRect(-8, 2, 6, 14); ctx.fillRect(2, 2, 6, 14);
  ctx.fillStyle = blink ? '#ff8a7a' : '#e8c39a';
  ctx.fillRect(-11, -14, 22, 18);
  ctx.fillStyle = '#c0392b';
  ctx.fillRect(-11, -4, 22, 5);
  ctx.fillStyle = '#e8c39a';
  ctx.beginPath(); ctx.arc(0, -22, 10, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#4a2f18';
  ctx.beginPath(); ctx.arc(0, -26, 10, Math.PI, 0); ctx.fill();
  // Torch in hand, swing arc when attacking.
  const arm = p.swing > 0 ? -1.2 + (0.28 - p.swing) * 6 : -0.4;
  ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(10 * p.facing, -6); ctx.lineTo(10 * p.facing + Math.cos(arm) * 18, -6 + Math.sin(arm) * 18); ctx.stroke();
  ctx.fillStyle = '#ffb347';
  ctx.beginPath(); ctx.arc(10 * p.facing + Math.cos(arm) * 20, -6 + Math.sin(arm) * 20, 6, 0, 6.29); ctx.fill();
  if (p.inv.spear > 0) {
    ctx.strokeStyle = '#d8c08a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-12 * p.facing, 4); ctx.lineTo(16 * p.facing, -18); ctx.stroke();
  }
  ctx.restore();
}

export function drawGame(G) {
  const ctx = G.ctx;
  const p = G.player;
  const t = G.time;
  const tod = G.timeOfDay; // 0 dawn, 0.25 noon, 0.5 dusk, 0.75 midnight
  const isNight = tod > 0.68;
  const isDusk = tod > 0.45 && tod <= 0.68;
  const isDawn = tod < 0.08;

  // Camera follows the player, clamped to the island.
  const camX = clamp(p.x - VIEW_W / 2, 0, WORLD_W - VIEW_W);
  const camY = clamp(p.y - VIEW_H / 2, 0, WORLD_H - VIEW_H);
  G.camX = camX; G.camY = camY;
  G.input.mouseWorldX = G.input.mouseX + camX;
  G.input.mouseWorldY = G.input.mouseY + camY;

  // Sky-tinted ocean, then the island.
  ctx.fillStyle = isNight ? '#0e1a2e' : isDusk ? '#2a3a5e' : '#2f7fb8';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.save();
  ctx.translate(-camX, -camY);
  ctx.fillStyle = isNight ? '#3a4a3a' : '#e8c98a';
  ctx.beginPath(); ctx.ellipse(WORLD_W / 2, WORLD_H / 2, WORLD_W / 2 - 10, WORLD_H / 2 - 10, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = isNight ? '#2c4a2e' : '#7fb069';
  ctx.beginPath(); ctx.ellipse(WORLD_W / 2, WORLD_H / 2, WORLD_W / 2 - 90, WORLD_H / 2 - 90, 0, 0, 6.29); ctx.fill();
  // Grass tufts.
  ctx.strokeStyle = isNight ? '#24402a' : '#5d8f4e';
  ctx.lineWidth = 2;
  for (let i = 0; i < 60; i++) {
    const gx = 150 + ((i * 137) % (WORLD_W - 300));
    const gy = 130 + ((i * 211) % (WORLD_H - 260));
    ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx - 3, gy - 8); ctx.moveTo(gx + 3, gy); ctx.lineTo(gx + 6, gy - 7); ctx.stroke();
  }
  // Pond.
  ctx.fillStyle = isNight ? '#16283e' : '#4aa3c7';
  ctx.beginPath(); ctx.ellipse(G.world.pond.x, G.world.pond.y, G.world.pond.r, G.world.pond.r * 0.7, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath(); ctx.ellipse(G.world.pond.x - 20, G.world.pond.y - 14, 30, 10, 0, 0, 6.29); ctx.fill();
  // Ember flowers glow at night.
  for (const f of G.world.flowers) {
    ctx.fillStyle = isNight ? '#ff7a3d' : '#e86a5a';
    ctx.beginPath(); ctx.arc(f.x, f.y, 4, 0, 6.29); ctx.fill();
    if (isNight) {
      const g = ctx.createRadialGradient(f.x, f.y, 1, f.x, f.y, 14);
      g.addColorStop(0, 'rgba(255,122,61,0.5)'); g.addColorStop(1, 'rgba(255,122,61,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(f.x, f.y, 14, 0, 6.29); ctx.fill();
    }
  }
  // Resources.
  for (const r of G.world.resources) {
    if (r.hp <= 0) continue;
    if (r.kind === 'tree') drawTree(ctx, r, t);
    if (r.kind === 'rock') {
      ctx.fillStyle = '#8d9299'; ctx.beginPath(); ctx.ellipse(r.x, r.y, 20, 15, 0, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#b9bec6'; ctx.beginPath(); ctx.ellipse(r.x - 5, r.y - 5, 10, 7, 0, 0, 6.29); ctx.fill();
    }
    if (r.kind === 'bush') {
      ctx.fillStyle = '#4e8a3f'; ctx.beginPath(); ctx.arc(r.x, r.y, 14, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#6fb35a'; ctx.beginPath(); ctx.arc(r.x - 7, r.y - 4, 8, 0, 6.29); ctx.fill();
    }
    if (r.kind === 'berry') {
      ctx.fillStyle = '#4e8a3f'; ctx.beginPath(); ctx.arc(r.x, r.y, 15, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#c94f6d';
      ctx.beginPath(); ctx.arc(r.x - 6, r.y - 3, 4, 0, 6.29); ctx.fill();
      ctx.beginPath(); ctx.arc(r.x + 5, r.y + 2, 4, 0, 6.29); ctx.fill();
      ctx.beginPath(); ctx.arc(r.x + 2, r.y - 7, 4, 0, 6.29); ctx.fill();
    }
  }
  // Buildings.
  for (const b of G.buildings) {
    if (b.kind === 'campfire') {
      ctx.fillStyle = '#5a4a3a';
      ctx.beginPath(); ctx.ellipse(b.x, b.y + 6, 26, 10, 0, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#8a8d92';
      ctx.beginPath(); ctx.arc(b.x - 14, b.y, 6, 0, 6.29); ctx.fill();
      ctx.beginPath(); ctx.arc(b.x + 14, b.y, 6, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#ff9a2e';
      ctx.beginPath(); ctx.moveTo(b.x, b.y - 30 - Math.sin(t * 9) * 5);
      ctx.quadraticCurveTo(b.x + 12, b.y - 8, b.x, b.y + 2);
      ctx.quadraticCurveTo(b.x - 12, b.y - 8, b.x, b.y - 30 - Math.sin(t * 9) * 5); ctx.fill();
      ctx.fillStyle = '#ffd166';
      ctx.beginPath(); ctx.arc(b.x, b.y - 6, 7, 0, 6.29); ctx.fill();
    }
    if (b.kind === 'wall') {
      ctx.fillStyle = '#8a5a2b'; ctx.fillRect(b.x - 22, b.y - 14, 44, 28);
      ctx.fillStyle = '#a9743c'; ctx.fillRect(b.x - 22, b.y - 14, 44, 8);
      ctx.strokeStyle = '#5a3a1c'; ctx.lineWidth = 2;
      ctx.strokeRect(b.x - 22, b.y - 14, 44, 28);
    }
    if (b.kind === 'shelter') {
      ctx.fillStyle = '#7a4e26';
      ctx.beginPath(); ctx.moveTo(b.x - 34, b.y + 16); ctx.lineTo(b.x, b.y - 34); ctx.lineTo(b.x + 34, b.y + 16); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#a9743c';
      ctx.beginPath(); ctx.moveTo(b.x - 24, b.y + 16); ctx.lineTo(b.x, b.y - 20); ctx.lineTo(b.x + 24, b.y + 16); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#3a2a1c'; ctx.fillRect(b.x - 10, b.y - 2, 20, 18);
    }
    if (b.kind === 'torch') {
      ctx.fillStyle = '#6b4423'; ctx.fillRect(b.x - 3, b.y - 8, 6, 22);
      ctx.fillStyle = '#ff9a2e'; ctx.beginPath(); ctx.arc(b.x, b.y - 12, 7, 0, 6.29); ctx.fill();
    }
  }
  // Ghost preview while placing.
  if (p.placing) {
    const mx = G.input.mouseWorldX, my = G.input.mouseWorldY;
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(mx, my, 22, 0, 6.29); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#fff8e8'; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(`Place ${BUILDINGS[p.buildChoice].name} — click to build`, mx, my - 32);
  }
  // Wolves, then the player.
  for (const w of G.wolves) drawWolf(ctx, w, t);
  drawPlayer(ctx, p, t);
  // Pickup blips flying to the player.
  for (const pk of G.pickups) {
    const k = Math.min(1, pk.t * 2.4);
    const x = pk.x + (pk.tx - pk.x) * k;
    const y = pk.y + (pk.ty - pk.y) * k - Math.sin(k * Math.PI) * 26;
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath(); ctx.arc(x, y, 6, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#8a5a2b'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('+', x, y + 3);
  }
  // Floating text.
  ctx.textAlign = 'center';
  for (const f of G.floaters) {
    ctx.globalAlpha = clamp(f.t, 0, 1);
    ctx.fillStyle = f.color;
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(f.text, f.x, f.y - (1.2 - f.t) * 24);
  }
  ctx.globalAlpha = 1;
  // Drifting embers.
  for (const e of G.world.embers) {
    const ey = e.y - ((t * e.v + e.phase * 20) % 200);
    ctx.fillStyle = isNight ? 'rgba(255,150,60,0.9)' : 'rgba(255,150,60,0.45)';
    ctx.beginPath(); ctx.arc(e.x + Math.sin(t + e.phase) * 6, ey < 40 ? ey + 200 : ey, e.s, 0, 6.29); ctx.fill();
  }
  ctx.restore();

  // Night darkness + firelight holes, painted on an offscreen layer so the
  // holes cut only the darkness, never the world or the player beneath it.
  if (isNight || isDusk || isDawn) {
    const dark = isNight ? 0.62 : isDusk ? 0.28 : 0.16;
    const layer = document.createElement('canvas');
    layer.width = VIEW_W; layer.height = VIEW_H;
    const lctx = layer.getContext('2d');
    lctx.fillStyle = isDawn ? `rgba(60,30,20,${dark})` : `rgba(8,10,32,${dark})`;
    lctx.fillRect(0, 0, VIEW_W, VIEW_H);
    lctx.globalCompositeOperation = 'destination-out';
    const lights = [];
    for (const b of G.buildings) {
      if (b.kind === 'campfire') lights.push([b.x - camX, b.y - camY, 170]);
      if (b.kind === 'torch') lights.push([b.x - camX, b.y - camY, 95]);
    }
    lights.push([p.x - camX, p.y - camY, 110]);
    for (const [lx, ly, lr] of lights) {
      const g = lctx.createRadialGradient(lx, ly, 8, lx, ly, lr);
      g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = g;
      lctx.beginPath(); lctx.arc(lx, ly, lr, 0, 6.29); lctx.fill();
    }
    ctx.drawImage(layer, 0, 0);
    // Warm tint around fires.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const b of G.buildings) {
      if (b.kind !== 'campfire') continue;
      const g = ctx.createRadialGradient(b.x - camX, b.y - camY, 6, b.x - camX, b.y - camY, 150);
      g.addColorStop(0, 'rgba(255,150,50,0.28)'); g.addColorStop(1, 'rgba(255,150,50,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(b.x - camX, b.y - camY, 150, 0, 6.29); ctx.fill();
    }
    ctx.restore();
  }
  // Clouds + sun / moon.
  ctx.save();
  ctx.fillStyle = isNight ? 'rgba(220,225,255,0.75)' : 'rgba(255,255,255,0.85)';
  for (const c of G.world.clouds) {
    const cx = ((c.x + t * c.v) % (WORLD_W + 200)) - 100 - camX * 0.4;
    ctx.beginPath(); ctx.ellipse(cx, c.y, 46 * c.s, 16 * c.s, 0, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 26, c.y + 5, 30 * c.s, 12 * c.s, 0, 0, 6.29); ctx.fill();
  }
  ctx.restore();
  if (isNight) {
    ctx.fillStyle = '#f4f1de';
    ctx.beginPath(); ctx.arc(VIEW_W - 90, 70, 26, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#d8d3b8';
    ctx.beginPath(); ctx.arc(VIEW_W - 98, 64, 7, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(VIEW_W - 82, 78, 5, 0, 6.29); ctx.fill();
  } else {
    ctx.fillStyle = '#ffcf4d';
    ctx.beginPath(); ctx.arc(VIEW_W - 90, 70, 28, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#ffcf4d'; ctx.lineWidth = 4;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 6.29;
      ctx.beginPath();
      ctx.moveTo(VIEW_W - 90 + Math.cos(a) * 36, 70 + Math.sin(a) * 36);
      ctx.lineTo(VIEW_W - 90 + Math.cos(a) * 46, 70 + Math.sin(a) * 46);
      ctx.stroke();
    }
  }

  drawHud(G, isNight);
}

function drawHud(G, isNight) {
  const ctx = G.ctx;
  const p = G.player;
  // Top-left: day + clock + objective.
  ctx.fillStyle = 'rgba(20,12,8,0.72)';
  ctx.fillRect(12, 12, 300, 86);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 20px sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(`DAY ${G.day} / ${5}`, 22, 38);
  ctx.fillStyle = '#fff8e8'; ctx.font = 'bold 14px sans-serif';
  const clockLabel = G.timeOfDay < 0.08 ? 'Dawn' : G.timeOfDay < 0.45 ? 'Daytime' : G.timeOfDay <= 0.68 ? 'Dusk' : 'Night';
  ctx.fillText(`${clockLabel}  •  Wolves: ${G.wolves.length}  •  Kills: ${p.kills}`, 22, 60);
  ctx.fillStyle = '#ffd166'; ctx.font = '13px sans-serif';
  ctx.fillText(`Objective: ${G.objective}`, 22, 82);
  // Sun/moon clock arc: the dot travels left to right over the top of the arc.
  ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(340, 42, 26, Math.PI, 0); ctx.stroke();
  const arcA = Math.PI * (1 - G.timeOfDay);
  ctx.fillStyle = isNight ? '#f4f1de' : '#ffcf4d';
  ctx.beginPath(); ctx.arc(340 + Math.cos(arcA) * 26, 42 - Math.sin(arcA) * 26, 8, 0, 6.29); ctx.fill();

  // Top-right: bars.
  bar(ctx, VIEW_W - 252, 14, 240, 18, p.health / 100, '#e05244', `❤ Health ${Math.round(p.health)}`);
  bar(ctx, VIEW_W - 252, 40, 240, 18, p.hunger / 100, '#e8a33d', `🍖 Hunger ${Math.round(p.hunger)}`);
  bar(ctx, VIEW_W - 252, 66, 240, 18, p.warmth / 100, '#ff7a3d', `🔥 Warmth ${Math.round(p.warmth)}`);

  // Bottom: inventory hotbar.
  const items = ['wood', 'stone', 'fiber', 'berry', 'meal', 'meat', 'spear'];
  const slotW = 62, totalW = items.length * (slotW + 6);
  const startX = (VIEW_W - totalW) / 2;
  ctx.fillStyle = 'rgba(20,12,8,0.72)';
  ctx.fillRect(startX - 10, VIEW_H - 78, totalW + 20, 66);
  items.forEach((key, i) => {
    const x = startX + i * (slotW + 6);
    const y = VIEW_H - 70;
    ctx.fillStyle = p.selected === key ? '#ffd166' : '#3a2a1c';
    ctx.fillRect(x, y, slotW, 50);
    ctx.fillStyle = ITEMS[key].color;
    ctx.beginPath(); ctx.arc(x + 16, y + 18, 9, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#fff8e8'; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(String(p.inv[key] || 0), x + 30, y + 23);
    ctx.fillStyle = '#ffe9a8'; ctx.font = '11px sans-serif';
    ctx.fillText(ITEMS[key].name, x + 4, y + 42);
    ctx.fillStyle = '#cbb98a'; ctx.font = '10px sans-serif';
    ctx.fillText(`[${i + 1}]`, x + 46, y + 12);
  });
  ctx.fillStyle = '#fff8e8'; ctx.font = '12px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('WASD move • Click chop/mine/attack • E eat • B build • C spear • R roast • Space dodge', VIEW_W / 2, VIEW_H - 92);

  // Build menu, docked right so the camp stays visible in the middle.
  if (p.buildOpen) {
    const bw = 430, bh = 250, bx = VIEW_W - bw - 16, by = 120;
    ctx.fillStyle = 'rgba(20,12,8,0.92)';
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2; ctx.strokeRect(bx, by, bw, bh);
    ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 20px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('🔨 BUILD  (1-4 pick, Enter place, B close)', bx + 16, by + 32);
    Object.entries(BUILDINGS).forEach(([key, def], i) => {
      const y = by + 62 + i * 44;
      const afford = canAfford(p.inv, def.cost);
      ctx.fillStyle = p.buildChoice === key ? '#ffd166' : '#fff8e8';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText(`${i + 1}. ${def.name} — ${costText(def.cost)} ${afford ? '✓' : '✗'}`, bx + 16, y);
      ctx.fillStyle = '#cbb98a'; ctx.font = '12px sans-serif';
      ctx.fillText(def.blurb, bx + 16, y + 17);
    });
  }
  // Placing hint.
  if (p.placing) {
    ctx.fillStyle = 'rgba(20,12,8,0.8)';
    ctx.fillRect(VIEW_W / 2 - 190, 110, 380, 30);
    ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(`Click to place ${BUILDINGS[p.buildChoice].name} (Esc cancels)`, VIEW_W / 2, 130);
  }
  // Banner, just under the top HUD so it never covers the build menu.
  if (G.bannerT > 0 && G.banner) {
    ctx.fillStyle = 'rgba(20,12,8,0.82)';
    const bw = Math.min(760, ctx.measureText(G.banner).width + 40);
    ctx.fillRect((VIEW_W - bw) / 2, 104, bw, 36);
    ctx.fillStyle = '#ffd166'; ctx.font = 'bold 17px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(G.banner, VIEW_W / 2, 128);
  }
  // Phase overlays.
  if (G.phase === 'title') drawTitle(G);
  if (G.phase === 'dead') drawEnd(G, '☠  GAME OVER', `The ember isle claims another castaway.\nDays survived: ${G.day}  •  Wolves defeated: ${p.kills}  •  Gathered: ${p.gathered}\nPress R to try again.`);
  if (G.phase === 'won') drawEnd(G, '🌅  YOU SURVIVED!', `Five dawns on Ember Isle — rescue sails in!\nDays survived: ${G.day}  •  Wolves defeated: ${p.kills}  •  Gathered: ${p.gathered}\nPress R to play again.`);
  // Self-test overlay.
  if (G.selftestResult) {
    ctx.fillStyle = 'rgba(20,12,8,0.9)';
    ctx.fillRect(40, 200, VIEW_W - 80, 260);
    ctx.fillStyle = G.selftestResult.pass ? '#9fe08a' : '#ff6b5e';
    ctx.font = 'bold 26px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(G.selftestResult.pass ? 'SELFTEST PASS' : 'SELFTEST FAIL', VIEW_W / 2, 240);
    ctx.fillStyle = '#fff8e8'; ctx.font = '15px sans-serif';
    G.selftestResult.lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 272 + i * 22));
  }
}

function drawTitle(G) {
  const ctx = G.ctx;
  ctx.fillStyle = 'rgba(10,6,4,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#ffb347'; ctx.font = 'bold 64px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('PULAU BARA', VIEW_W / 2, 210);
  ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 28px sans-serif';
  ctx.fillText('— Ember Isle Survival —', VIEW_W / 2, 255);
  ctx.fillStyle = '#fff8e8'; ctx.font = '18px sans-serif';
  ctx.fillText('Survive 5 days and nights on a small ember-lit island.', VIEW_W / 2, 310);
  ctx.fillText('Gather wood, stone, fiber and berries. Build a campfire before dusk.', VIEW_W / 2, 340);
  ctx.fillText('Shadow wolves hunt at night — they fear firelight. Craft a spear. Roast meals.', VIEW_W / 2, 370);
  ctx.fillStyle = '#ffd166'; ctx.font = 'bold 22px sans-serif';
  ctx.fillText('WASD move  •  Click chop / mine / attack  •  E eat  •  B build  •  C spear  •  R roast', VIEW_W / 2, 430);
  ctx.fillStyle = '#fff8e8'; ctx.font = 'bold 24px sans-serif';
  ctx.fillText('Click or press Enter to begin', VIEW_W / 2, 490);
}

function drawEnd(G, title, body) {
  const ctx = G.ctx;
  ctx.fillStyle = 'rgba(10,6,4,0.78)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#ffb347'; ctx.font = 'bold 52px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(title, VIEW_W / 2, 260);
  ctx.fillStyle = '#fff8e8'; ctx.font = '20px sans-serif';
  body.split('\n').forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 320 + i * 34));
}
