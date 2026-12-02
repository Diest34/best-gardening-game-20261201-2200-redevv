// Hollowbrook Garden: every number the garden runs on.
// Crops pay off on different schedules; each season rewards one star crop double.
export const GRID_COLS = 6;
export const GRID_ROWS = 4;
export const DAYS_PER_SEASON = 10;
export const START_COINS = 40;
export const WATER_PER_CAN = 60;
export const MOISTURE_DECAY = 35;
export const RAIN_BONUS = 50;
export const WINTER_MOISTURE_NEED = 50;

export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const STAR_CROP = {
  Spring: 'radish',
  Summer: 'sunpetal',
  Autumn: 'pumpkin',
  Winter: 'lettuce',
};

export const WEATHERS = ['sunny', 'cloudy', 'rain'];
export const WEATHER_LABEL = { sunny: 'Sunny', cloudy: 'Cloudy', rain: 'Rain' };

// growth: nights of watered growth a crop needs before it is ready to pick.
// stage: 0 seed, 1 sprout, 2 growing, 3 mature, 4 ready (derived from growth).
export const CROPS = {
  radish: {
    id: 'radish', name: 'Ember Radish', days: 2, cost: 3, sell: 8,
    leaf: '#3f9e4d', fruit: '#e2492f', accent: '#ffffff',
    blurb: 'Quick and fiery. Ready in 2 days.',
  },
  lettuce: {
    id: 'lettuce', name: 'Moon Lettuce', days: 3, cost: 5, sell: 14,
    leaf: '#7cc24a', fruit: '#a8d94e', accent: '#e8f7c9',
    blurb: 'Cool leaves, steady earner. Ready in 3 days.',
  },
  sunpetal: {
    id: 'sunpetal', name: 'Sunpetal', days: 4, cost: 8, sell: 22,
    leaf: '#4c8a3f', fruit: '#f7c531', accent: '#7a4a12',
    blurb: 'Turns its face to the sun. Ready in 4 days.',
  },
  tomato: {
    id: 'tomato', name: 'Ruby Tomato', days: 5, cost: 10, sell: 30,
    leaf: '#3e7d32', fruit: '#d92626', accent: '#8fbf6a',
    blurb: 'Fat red fruit on a tall vine. Ready in 5 days.',
  },
  pumpkin: {
    id: 'pumpkin', name: 'Hollow Pumpkin', days: 7, cost: 15, sell: 50,
    leaf: '#4a7d3a', fruit: '#ef7d1a', accent: '#b85c0e',
    blurb: 'The valley prize. Slow, heavy, worth it. Ready in 7 days.',
  },
};
export const CROP_ORDER = ['radish', 'lettuce', 'sunpetal', 'tomato', 'pumpkin'];

export const TOOLS = {
  hoe: { id: 'hoe', key: '1', name: 'Hoe', hint: 'Till soil · clear weeds' },
  seed: { id: 'seed', key: '2', name: 'Seeds', hint: 'Plant the chosen seed' },
  can: { id: 'can', key: '3', name: 'Watering Can', hint: 'Water a plot' },
  harvest: { id: 'harvest', key: '4', name: 'Harvest Basket', hint: 'Pick a ready crop' },
  weed: { id: 'weed', key: '5', name: 'Weed Puller', hint: 'Pull weeds · shoo aphids' },
};
export const TOOL_ORDER = ['hoe', 'seed', 'can', 'harvest', 'weed'];

export const START_SEEDS = { radish: 4, lettuce: 3, sunpetal: 2, tomato: 1, pumpkin: 0 };
