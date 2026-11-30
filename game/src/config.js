// PULAU BARA — Ember Isle Survival: tuning constants, item and recipe tables.
// One clear job: every number the rest of the game balances against lives here.
export const WORLD_W = 1700;
export const WORLD_H = 1200;
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const DAY_LENGTH = 100; // seconds of game time in one full day
export const WIN_DAY = 5; // survive until the dawn of day 6 to win
export const PLAYER_SPEED = 175;
export const PLAYER_RADIUS = 16;
export const GATHER_RANGE = 78;
export const CAMPFIRE_LIGHT = 170;
export const WOLF_AVOID_FIRE = 150;

export const ITEMS = {
  wood: { name: 'Wood', color: '#8a5a2b', key: '1' },
  stone: { name: 'Stone', color: '#9aa0a8', key: '2' },
  fiber: { name: 'Fiber', color: '#7fb069', key: '3' },
  berry: { name: 'Berries', color: '#c94f6d', key: '4' },
  meal: { name: 'Roast Meal', color: '#e8a33d', key: '5' },
  meat: { name: 'Wolf Meat', color: '#b0563a', key: '6' },
  spear: { name: 'Spear', color: '#d8c08a', key: '7' },
};

// What each buildable costs, and what it does (shown in the build menu).
export const BUILDINGS = {
  campfire: { name: 'Campfire', cost: { wood: 4, stone: 3 }, blurb: 'Light + warmth. Wolves will not enter its glow. Roast food here.' },
  wall: { name: 'Wooden Wall', cost: { wood: 3 }, blurb: 'Blocks wolves. Build a ring around your fire.' },
  shelter: { name: 'Shelter', cost: { wood: 6, fiber: 4 }, blurb: 'Stand near it to slowly heal.' },
  torch: { name: 'Torch Post', cost: { wood: 2, fiber: 2 }, blurb: 'A small light that pushes the dark back.' },
};

export const RECIPES = {
  spear: { name: 'Spear', cost: { wood: 3, stone: 2 }, blurb: 'Fight wolves: click to thrust. +damage, +reach.' },
  meal: { name: 'Roast Meal', cost: { berry: 2 }, blurb: 'Roast at a campfire: restores 45 hunger.' },
  roastMeat: { name: 'Roast Meat', cost: { meat: 1 }, blurb: 'Roast at a campfire: restores 60 hunger.' },
};

export const FOOD = {
  berry: { hunger: 18, health: 2 },
  meal: { hunger: 45, health: 6 },
  meat: { hunger: 60, health: 10 },
};

export function costText(cost) {
  return Object.entries(cost).map(([k, v]) => `${v} ${ITEMS[k].name}`).join(' + ');
}

export function canAfford(inv, cost) {
  return Object.entries(cost).every(([k, v]) => (inv[k] || 0) >= v);
}

export function payCost(inv, cost) {
  for (const [k, v] of Object.entries(cost)) inv[k] -= v;
}
