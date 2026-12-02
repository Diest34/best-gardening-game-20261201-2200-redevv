// Hollowbrook Garden: the garden itself. Pure state and rules — no DOM, no
// canvas — so the logic can be tested headlessly. Water and soil carry between
// days: a plot keeps its moisture overnight, a crop only grows on a watered
// night, and rain waters the whole garden for free.
import {
  CROPS, CROP_ORDER, DAYS_PER_SEASON, GRID_COLS, GRID_ROWS, MOISTURE_DECAY,
  RAIN_BONUS, SEASONS, STAR_CROP, START_COINS, START_SEEDS, WATER_PER_CAN,
  WEATHERS, WINTER_MOISTURE_NEED,
} from './config.js';
import { makeRandom, pickWeighted } from './random.js';

export const PLOT_COUNT = GRID_COLS * GRID_ROWS;

export function seasonName(world) {
  return SEASONS[world.seasonIndex];
}

export function starCropId(world) {
  return STAR_CROP[seasonName(world)];
}

export function isStarCrop(world, cropId) {
  return starCropId(world) === cropId;
}

export function sellPrice(world, cropId) {
  const base = CROPS[cropId].sell;
  return isStarCrop(world, cropId) ? base * 2 : base;
}

// Growth stage 0..4 derived from watered nights banked against the crop's days.
export function cropStage(crop) {
  if (!crop) return -1;
  if (crop.growth >= CROPS[crop.id].days) return 4;
  return Math.floor((crop.growth / CROPS[crop.id].days) * 4);
}

export function isReady(crop) {
  return !!crop && crop.growth >= CROPS[crop.id].days;
}

export function makePlot() {
  return { tilled: false, crop: null, moisture: 0, weed: false, aphids: false };
}

export function createWorld(seed = 20261201) {
  const random = makeRandom(seed);
  const world = {
    seed,
    seasonIndex: 0,
    day: 1,
    weather: 'sunny',
    coins: START_COINS,
    coinsEarned: 0,
    harvests: 0,
    seasonsDone: 0,
    seeds: { ...START_SEEDS },
    basket: Object.fromEntries(CROP_ORDER.map((id) => [id, 0])),
    plots: Array.from({ length: PLOT_COUNT }, () => makePlot()),
    over: false,
    started: false,
    paused: false,
    muted: false,
    night: 0,
    log: [],
    stats: { planted: 0, watered: 0, harvested: 0, weedsPulled: 0, aphidsShooed: 0, seedsBought: 0 },
    random,
  };
  return world;
}

export function score(world) {
  return world.coinsEarned + world.harvests * 10 + world.seasonsDone * 100;
}

function note(world, text) {
  world.log.unshift(text);
  if (world.log.length > 4) world.log.length = 4;
}

function plotAt(world, index) {
  return world.plots[index] ?? null;
}

export function tillPlot(world, index) {
  const plot = plotAt(world, index);
  if (!plot || world.over) return { ok: false, why: 'no plot' };
  if (plot.weed) {
    plot.weed = false;
    world.stats.weedsPulled++;
    note(world, 'Weed pulled.');
    return { ok: true, did: 'weed' };
  }
  if (plot.crop) return { ok: false, why: 'A crop grows here' };
  if (plot.tilled) return { ok: false, why: 'Already tilled' };
  plot.tilled = true;
  return { ok: true, did: 'till' };
}

export function plantPlot(world, index, cropId) {
  const plot = plotAt(world, index);
  if (!plot || world.over) return { ok: false, why: 'no plot' };
  if (!CROPS[cropId]) return { ok: false, why: 'Unknown seed' };
  if (!plot.tilled) return { ok: false, why: 'Till the soil first (Hoe)' };
  if (plot.weed) return { ok: false, why: 'Pull the weed first' };
  if (plot.crop) return { ok: false, why: 'Something grows here already' };
  if ((world.seeds[cropId] ?? 0) <= 0) return { ok: false, why: `No ${CROPS[cropId].name} seeds — buy more` };
  world.seeds[cropId]--;
  plot.crop = { id: cropId, growth: 0 };
  world.stats.planted++;
  note(world, `Planted ${CROPS[cropId].name}.`);
  return { ok: true, did: 'plant' };
}

export function waterPlot(world, index) {
  const plot = plotAt(world, index);
  if (!plot || world.over) return { ok: false, why: 'no plot' };
  if (!plot.tilled) return { ok: false, why: 'Till the soil first (Hoe)' };
  if (plot.moisture >= 100) return { ok: false, why: 'Already soaked' };
  plot.moisture = Math.min(100, plot.moisture + WATER_PER_CAN);
  world.stats.watered++;
  return { ok: true, did: 'water' };
}

export function harvestPlot(world, index) {
  const plot = plotAt(world, index);
  if (!plot || world.over) return { ok: false, why: 'no plot' };
  if (!plot.crop) return { ok: false, why: 'Nothing to pick here' };
  if (!isReady(plot.crop)) return { ok: false, why: `${CROPS[plot.crop.id].name} is not ready yet` };
  const cropId = plot.crop.id;
  const price = sellPrice(world, cropId);
  plot.crop = null;
  world.coins += price;
  world.coinsEarned += price;
  world.harvests++;
  world.basket[cropId]++;
  world.stats.harvested++;
  note(world, `Harvested ${CROPS[cropId].name} for ${price} coins${isStarCrop(world, cropId) ? ' (season star!)' : ''}.`);
  return { ok: true, did: 'harvest', price };
}

export function weedPlot(world, index) {
  const plot = plotAt(world, index);
  if (!plot || world.over) return { ok: false, why: 'no plot' };
  if (plot.aphids && plot.crop) {
    plot.aphids = false;
    world.stats.aphidsShooed++;
    note(world, 'Aphids shooed off.');
    return { ok: true, did: 'aphids' };
  }
  if (plot.weed) {
    plot.weed = false;
    world.stats.weedsPulled++;
    note(world, 'Weed pulled.');
    return { ok: true, did: 'weed' };
  }
  return { ok: false, why: 'Nothing to pull here' };
}

export function buySeed(world, cropId) {
  if (!CROPS[cropId]) return { ok: false, why: 'Unknown seed' };
  if (world.over) return { ok: false, why: 'The year is over' };
  const cost = CROPS[cropId].cost;
  if (world.coins < cost) return { ok: false, why: `Need ${cost} coins for ${CROPS[cropId].name}` };
  world.coins -= cost;
  world.seeds[cropId] = (world.seeds[cropId] ?? 0) + 1;
  world.stats.seedsBought++;
  note(world, `Bought a ${CROPS[cropId].name} seed.`);
  return { ok: true, did: 'buy' };
}

function rollWeather(world) {
  const next = pickWeighted(world.random, [['sunny', 5], ['cloudy', 3], ['rain', 2]]);
  world.weather = next;
  if (next === 'rain') {
    for (const plot of world.plots) {
      if (plot.tilled) plot.moisture = Math.min(100, plot.moisture + RAIN_BONUS);
    }
    note(world, 'Rain fell overnight — every bed is watered.');
  }
  return next;
}

function sproutWeeds(world) {
  let sprouted = 0;
  for (const plot of world.plots) {
    if (sprouted >= 3) break;
    if (plot.tilled && !plot.crop && !plot.weed && world.random() < 0.16) {
      plot.weed = true;
      sprouted++;
    }
  }
  if (sprouted > 0) note(world, `${sprouted} weed${sprouted > 1 ? 's' : ''} sprouted.`);
}

function landAphids(world) {
  let landed = 0;
  for (const plot of world.plots) {
    if (landed >= 2) break;
    if (plot.crop && !isReady(plot.crop) && !plot.aphids && world.random() < 0.12) {
      plot.aphids = true;
      landed++;
    }
  }
  if (landed > 0) note(world, 'Aphids landed on a crop — click it to shoo them.');
}

// One night passes: watered crops grow, moisture carries over (decaying),
// the calendar turns, and the new morning brings weather, weeds and aphids.
export function endDay(world) {
  if (world.over || world.paused) return { ok: false, why: world.over ? 'The year is over' : 'Paused' };
  const winter = seasonName(world) === 'Winter';
  for (const plot of world.plots) {
    if (!plot.crop) continue;
    const need = winter ? WINTER_MOISTURE_NEED : 1;
    // Aphids stall growth, but the soil still dries overnight.
    if (!plot.aphids && plot.moisture >= need) plot.crop.growth++;
    plot.moisture = Math.max(0, plot.moisture - MOISTURE_DECAY);
  }
  world.night++;
  world.day++;
  if (world.day > DAYS_PER_SEASON) {
    world.day = 1;
    world.seasonIndex++;
    world.seasonsDone++;
    if (world.seasonIndex >= SEASONS.length) {
      world.over = true;
      world.seasonIndex = SEASONS.length - 1;
      world.day = DAYS_PER_SEASON;
      note(world, 'The year is done — what a harvest!');
      return { ok: true, did: 'year-end' };
    }
    note(world, `${seasonName(world)} has come. Star crop: ${CROPS[starCropId(world)].name} pays double.`);
  }
  rollWeather(world);
  sproutWeeds(world);
  landAphids(world);
  return { ok: true, did: 'day', season: seasonName(world), day: world.day, weather: world.weather };
}

export function readyCount(world) {
  return world.plots.filter((p) => isReady(p.crop)).length;
}

export function growingCount(world) {
  return world.plots.filter((p) => p.crop && !isReady(p.crop)).length;
}

export function resetWorld(world, seed) {
  const fresh = createWorld(seed ?? world.seed);
  for (const key of Object.keys(fresh)) world[key] = fresh[key];
  return world;
}
