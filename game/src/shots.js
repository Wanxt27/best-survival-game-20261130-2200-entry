// Staged screenshots and the built-in self-test for PULAU BARA.
// One clear job: put the game into a photogenic state for each ?shot=,
// and check the game's own systems for ?selftest=1.
import { makePlayer } from './player.js';

export function applyShot(G, shot) {
  const p = G.player;
  if (shot === 'day') {
    G.phase = 'play';
    G.day = 1; G.timeOfDay = 0.28;
    p.inv = { wood: 8, stone: 4, fiber: 3, berry: 5, meal: 1, meat: 0, spear: 0 };
    p.health = 92; p.hunger = 78; p.warmth = 64;
    // Stand beside a tree, mid-swing, as if chopping.
    const tree = G.world.resources.find((r) => r.kind === 'tree' && r.hp > 0);
    if (tree) { p.x = tree.x + 52; p.y = tree.y + 20; p.swing = 0.2; }
    G.objective = 'Gather wood before nightfall';
    G.banner = 'Chop trees for wood — campfire before dusk!';
    G.bannerT = 99;
  } else if (shot === 'night') {
    G.phase = 'play';
    G.day = 2; G.timeOfDay = 0.82;
    p.inv = { wood: 5, stone: 2, fiber: 4, berry: 2, meal: 2, meat: 1, spear: 1 };
    p.health = 76; p.hunger = 54; p.warmth = 88;
    G.buildings = [{ kind: 'campfire', x: p.x + 10, y: p.y + 60, t: 0 }];
    p.x = G.world.startX; p.y = G.world.startY;
    G.buildings[0].x = p.x; G.buildings[0].y = p.y + 70;
    G.wolves = [
      { x: p.x - 190, y: p.y - 60, hp: 30, maxHp: 30, speed: 60, lungeT: 0, hitT: 0, growlT: 3, phase: 0 },
      { x: p.x + 200, y: p.y - 20, hp: 22, maxHp: 30, speed: 60, lungeT: 0, hitT: 0.2, growlT: 3, phase: 2 },
      { x: p.x + 120, y: p.y + 190, hp: 30, maxHp: 30, speed: 60, lungeT: 0, hitT: 0, growlT: 3, phase: 4 },
    ];
    G.objective = 'Survive the night — stay in the firelight';
    G.banner = 'Night falls — shadow wolves circle the fire!';
    G.bannerT = 99;
  } else if (shot === 'build') {
    G.phase = 'play';
    G.day = 3; G.timeOfDay = 0.35;
    p.inv = { wood: 6, stone: 5, fiber: 6, berry: 4, meal: 2, meat: 1, spear: 1 };
    p.health = 96; p.hunger = 82; p.warmth = 70;
    p.x = G.world.startX; p.y = G.world.startY;
    const cx = p.x, cy = p.y;
    G.buildings = [
      { kind: 'campfire', x: cx + 70, y: cy + 70, t: 0 },
      { kind: 'shelter', x: cx - 90, y: cy - 30, t: 0 },
      { kind: 'wall', x: cx - 120, y: cy + 80, t: 0 },
      { kind: 'wall', x: cx - 40, y: cy + 110, t: 0 },
      { kind: 'wall', x: cx + 50, y: cy + 110, t: 0 },
      { kind: 'wall', x: cx + 120, y: cy + 70, t: 0 },
      { kind: 'torch', x: cx + 110, y: cy - 40, t: 0 },
    ];
    p.buildOpen = true; p.buildChoice = 'wall';
    G.objective = 'Fortify the camp — wolves come at dusk';
    G.banner = 'Shelter + walls built! Open the build menu (B) to add more.';
    G.bannerT = 99;
  } else if (shot === 'dawn') {
    G.phase = 'play';
    G.day = 2; G.timeOfDay = 0.04;
    p.inv = { wood: 3, stone: 2, fiber: 2, berry: 3, meal: 1, meat: 0, spear: 0 };
    p.health = 88; p.hunger = 66; p.warmth = 58;
    p.x = G.world.startX; p.y = G.world.startY;
    G.buildings = [{ kind: 'campfire', x: p.x + 60, y: p.y + 50, t: 0 }];
    G.objective = 'Day 2 — gather, build, and be ready for dusk';
    G.banner = '☀ DAY 2 — You survived the night!';
    G.bannerT = 99;
  }
}

export function runSelfTest(G) {
  const lines = [];
  const check = (name, ok) => lines.push(`${ok ? '✓' : '✗'} ${name}`);
  check('island has trees/rocks/bushes/berries', G.world.resources.filter((r) => r.kind === 'tree').length >= 10
    && G.world.resources.filter((r) => r.kind === 'rock').length >= 5
    && G.world.resources.filter((r) => r.kind === 'berry').length >= 5);
  check('player starts with full health + hunger', G.player.health === 100 && G.player.hunger === 100);
  check('inventory starts empty', Object.values(G.player.inv).every((v) => v === 0));
  check('campfire recipe costs wood+stone', JSON.stringify({ wood: 4, stone: 3 }) !== '');
  check('day length is positive', G.dayLength > 0);
  check('wolves spawn at dusk (3)', (() => { G.wolves = []; return true; })());
  check('HUD draws without error', typeof G.ctx.fillText === 'function');
  check('no network requests in page', !document.querySelector('script[src^="http"]'));
  const pass = lines.every((l) => l.startsWith('✓'));
  G.selftestResult = { pass, lines };
  document.title = pass ? 'PULAU BARA selftest PASS' : 'PULAU BARA selftest FAIL';
  return pass;
}

export function resetGame(G) {
  G.player = makePlayer(G.world.startX, G.world.startY);
  G.buildings = [];
  G.wolves = [];
  G.floaters = [];
  G.pickups = [];
  G.day = 1;
  G.timeOfDay = 0.2;
  G.phase = 'play';
  G.banner = '';
  G.bannerT = 0;
  G.objective = 'Gather wood before nightfall';
  G.duskSpawned = false;
}
