// PULAU BARA — Ember Isle Survival: bootstrap, game loop, day/night clock.
// One clear job: own the game state and drive every frame.
import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, DAY_LENGTH, WIN_DAY } from './config.js';
import { generateIsland, regrowResources } from './world.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { makePlayer, updatePlayer } from './player.js';
import { spawnWolves, updateWolves } from './wolves.js';
import { drawGame } from './render.js';
import { applyShot, runSelfTest, resetGame } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const selftest = params.get('selftest') === '1';

const G = {
  ctx, canvas,
  worldW: WORLD_W, worldH: WORLD_H,
  world: generateIsland(),
  player: null,
  buildings: [],
  wolves: [],
  floaters: [],
  pickups: [],
  day: 1,
  timeOfDay: 0.2, // 0 = dawn, 0.25 = noon, 0.5 = dusk, 0.75 = midnight
  dayLength: DAY_LENGTH,
  time: 0,
  phase: 'title', // title | play | dead | won
  banner: '',
  bannerT: 0,
  objective: 'Gather wood before nightfall',
  duskSpawned: false,
  input: new Input(canvas),
  sound: new SoundBank(),
  selftestResult: null,
  camX: 0, camY: 0,
};
G.player = makePlayer(G.world.startX, G.world.startY);
// Exposed for the in-browser play-test harness (?selftest and CDP checks).
window.__PULAU_BARA__ = G;

function startGame() {
  G.sound.ensure();
  if (G.phase === 'title') { G.phase = 'play'; G.banner = 'Survive 5 days! Gather wood before nightfall.'; G.bannerT = 4; }
}

function tick(now) {
  const dt = Math.min(0.05, (now - (tick.last || now)) / 1000 || 0.016);
  tick.last = now;
  G.time += dt;
  if (G.phase === 'play') {
    G.timeOfDay += dt / G.dayLength;
    if (G.timeOfDay >= 1) {
      G.timeOfDay -= 1;
      G.day++;
      G.player.daysSurvived = G.day;
      G.duskSpawned = false;
      G.sound.dawn();
      if (G.day > WIN_DAY) {
        G.phase = 'won';
        G.sound.win();
      } else {
        G.banner = `☀ DAY ${G.day} — You survived the night!`;
        G.bannerT = 4;
        G.objective = G.day >= 4 ? 'Almost there — hold the camp!' : 'Gather, build, and be ready for dusk';
      }
    }
    // Dusk spawns the wolves once per day.
    if (!G.duskSpawned && G.timeOfDay > 0.5) {
      G.duskSpawned = true;
      spawnWolves(G, 2 + Math.min(3, G.day));
    }
    // Wolves melt away at dawn.
    if (G.timeOfDay > 0.02 && G.timeOfDay < 0.06 && G.wolves.length > 0) {
      G.wolves = [];
      G.banner = `☀ DAY ${G.day} — dawn breaks, the wolves flee!`;
      G.bannerT = 3;
    }
    updatePlayer(G, dt);
    updateWolves(G, dt);
    regrowResources(G.world, dt);
    for (const b of G.buildings) b.t = (b.t || 0) + dt;
    if (G.buildings.some((b) => b.kind === 'campfire')) G.sound.crackle(dt);
    for (const pk of G.pickups) pk.t += dt;
    G.pickups = G.pickups.filter((pk) => pk.t < 0.5);
    for (const f of G.floaters) { f.t -= dt; f.y -= dt * 12; }
    G.floaters = G.floaters.filter((f) => f.t > 0);
    G.bannerT = Math.max(0, G.bannerT - dt);
    // Objective follows the clock.
    if (G.timeOfDay > 0.5) G.objective = 'Survive the night — stay in the firelight';
    else if (G.timeOfDay < 0.08) G.objective = `Day ${G.day} — gather, build, and be ready for dusk`;
    else if (G.player.inv.wood < 4) G.objective = 'Gather wood before nightfall';
    else G.objective = 'Build a campfire (B) before dusk';
  } else if (G.phase === 'title') {
    if (G.input.clicked || G.input.wasPressed('enter')) startGame();
  } else if ((G.phase === 'dead' || G.phase === 'won') && G.input.wasPressed('r')) {
    resetGame(G);
  }
  if (G.input.wasPressed('escape') && G.player.placing) G.player.placing = false;
  drawGame(G);
  G.input.endFrame();
  requestAnimationFrame(tick);
}

if (shot) {
  applyShot(G, shot);
  // Freeze the staged scene: screenshots must be deterministic.
  G.phase = 'play';
  const frozen = G.timeOfDay;
  // Keep rendering the frozen frame so headless screenshots catch a settled scene.
  requestAnimationFrame(function still() {
    G.time += 0.016;
    drawGame(G);
    G.timeOfDay = frozen;
    requestAnimationFrame(still);
  });
} else {
  if (selftest) {
    runSelfTest(G);
    G.phase = 'play';
  }
  requestAnimationFrame(tick);
}

// Announce the game state for screen readers and for the play-test harness.
const status = document.getElementById('status');
if (status) status.textContent = 'PULAU BARA — Ember Isle Survival. Survive 5 days. WASD to move, click to gather, B to build.';
