// Hollowbrook Garden: deterministic screenshot scenes for ?shot=.
// Each scene sets the garden to an exact state — same seed, same picture — so
// the screenshots are real renders of the game's own code, taken in a browser.
import { CROPS } from './config.js';

function tillAll(world, count) {
  for (let i = 0; i < count && i < world.plots.length; i++) world.plots[i].tilled = true;
}

function plant(world, index, cropId, growth, moisture = 80) {
  const plot = world.plots[index];
  plot.tilled = true;
  plot.crop = { id: cropId, growth };
  plot.moisture = moisture;
  plot.weed = false;
  plot.aphids = false;
}

function plantRow(world, row, pairs) {
  for (const [col, cropId, growth, moisture] of pairs) {
    plant(world, row * 6 + col, cropId, growth, moisture === undefined ? 80 : moisture);
  }
}

// A scene returns the tool in hand and the mouse spot, so the watering can
// (or the basket) shows where the gardener is working.
export function applyShot(world, scene) {
  if (scene === 'start') {
    // Spring morning, first day: a few tilled beds, first sprouts, the can ready.
    world.started = false;
    world.seasonIndex = 0;
    world.day = 1;
    world.weather = 'sunny';
    world.coins = 40;
    tillAll(world, 8);
    plant(world, 0, 'radish', 0, 60);
    plant(world, 1, 'radish', 1, 60);
    plant(world, 2, 'lettuce', 0, 60);
    plant(world, 6, 'lettuce', 1, 40);
    return { tool: 'can', mouse: { x: 300, y: 300 } };
  }
  if (scene === 'plant') {
    // Spring day 2: planting in full swing, seeds in the pocket.
    world.started = true;
    world.seasonIndex = 0;
    world.day = 2;
    world.weather = 'cloudy';
    world.coins = 34;
    world.seeds = { radish: 3, lettuce: 2, sunpetal: 2, tomato: 1, pumpkin: 0 };
    tillAll(world, 14);
    plantRow(world, 0, [[0, 'radish', 1, 70], [1, 'radish', 0, 70], [2, 'lettuce', 1, 50], [3, 'lettuce', 0, 50]]);
    plantRow(world, 1, [[0, 'sunpetal', 0, 70], [1, 'tomato', 0, 40]]);
    world.plots[13].weed = true;
    return { tool: 'seed', crop: 'tomato', mouse: { x: 420, y: 300 } };
  }
  if (scene === 'bloom') {
    // Summer day 6: every bed full, crops at every stage, can in hand.
    world.started = true;
    world.seasonIndex = 1;
    world.day = 6;
    world.weather = 'sunny';
    world.coins = 86;
    world.coinsEarned = 64;
    world.harvests = 5;
    world.basket = { radish: 3, lettuce: 1, sunpetal: 1, tomato: 0, pumpkin: 0 };
    world.seeds = { radish: 2, lettuce: 2, sunpetal: 1, tomato: 1, pumpkin: 1 };
    plantRow(world, 0, [[0, 'radish', 2, 80], [1, 'radish', 1, 80], [2, 'lettuce', 3, 60], [3, 'lettuce', 2, 60], [4, 'sunpetal', 4, 90], [5, 'sunpetal', 2, 90]]);
    plantRow(world, 1, [[0, 'tomato', 5, 70], [1, 'tomato', 3, 70], [2, 'tomato', 1, 40], [3, 'pumpkin', 4, 80], [4, 'pumpkin', 2, 80], [5, 'pumpkin', 0, 50]]);
    plantRow(world, 2, [[0, 'radish', 2, 30], [1, 'lettuce', 3, 0], [2, 'sunpetal', 1, 80], [3, 'tomato', 4, 60], [4, 'radish', 0, 60], [5, 'lettuce', 1, 60]]);
    plantRow(world, 3, [[0, 'pumpkin', 7, 90], [1, 'pumpkin', 5, 90], [2, 'sunpetal', 4, 70], [3, 'tomato', 2, 30], [4, 'radish', 2, 80], [5, 'lettuce', 3, 80]]);
    world.plots[7].aphids = true;
    world.plots[16].weed = true;
    return { tool: 'can', mouse: { x: 500, y: 260 } };
  }
  if (scene === 'harvest') {
    // Autumn day 9: pumpkins ready, baskets full, the year paying off.
    world.started = true;
    world.seasonIndex = 2;
    world.day = 9;
    world.weather = 'sunny';
    world.coins = 214;
    world.coinsEarned = 189;
    world.harvests = 14;
    world.basket = { radish: 5, lettuce: 3, sunpetal: 2, tomato: 2, pumpkin: 2 };
    world.seeds = { radish: 1, lettuce: 1, sunpetal: 0, tomato: 1, pumpkin: 0 };
    plantRow(world, 0, [[0, 'pumpkin', 7, 60], [1, 'pumpkin', 7, 60], [2, 'pumpkin', 5, 60], [3, 'tomato', 5, 40], [4, 'tomato', 3, 40], [5, 'radish', 2, 70]]);
    plantRow(world, 1, [[0, 'pumpkin', 7, 70], [1, 'sunpetal', 4, 50], [2, 'lettuce', 3, 50], [3, 'radish', 2, 80], [4, 'tomato', 5, 30], [5, 'pumpkin', 6, 70]]);
    plantRow(world, 2, [[0, 'lettuce', 2, 60], [1, 'radish', 1, 60], [2, 'sunpetal', 4, 60], [3, 'pumpkin', 7, 80], [4, 'tomato', 4, 40], [5, 'lettuce', 3, 40]]);
    plantRow(world, 3, [[0, 'radish', 2, 0], [1, 'lettuce', 1, 0], [2, 'tomato', 5, 60], [3, 'sunpetal', 3, 60], [4, 'pumpkin', 7, 90], [5, 'pumpkin', 4, 90]]);
    return { tool: 'harvest', mouse: { x: 200, y: 200 } };
  }
  return { tool: 'can', mouse: { x: 300, y: 300 } };
}

export function shotFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seed = Number(params.get('seed') ?? '1') || 1;
  return { shot, seed };
}

export function shotTitle(scene) {
  return { start: 'Spring morning', plant: 'Planting day', bloom: 'High summer', harvest: 'Autumn harvest' }[scene] ?? 'Hollowbrook Garden';
}

export function cropNames() {
  return Object.values(CROPS).map((c) => c.name);
}
