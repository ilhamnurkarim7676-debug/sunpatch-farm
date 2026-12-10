// Sunpatch Farm — every number the game balances on, in one place.
// Crops, seasons, prices, upgrades and goals live here, so tuning a
// value never means hunting through the rules or the drawing code.

export const VIEW = { width: 1280, height: 660 };

export const TILE = 62;
export const FIELD = {
  cols: 8,
  rowsStart: 5,
  rowsMax: 9,
  x: 392,
  y: 96,
};

/** The four growth steps, from fresh sprout to ready to pick. */
export const STAGES = ['sprout', 'growing', 'almost', 'ripe'];

export const CROPS = {
  turnip: {
    name: 'Turnip', plural: 'Turnips', emoji: '🟣',
    daysToGrow: 2, seedPrice: 5, sellPrice: 12,
    leaf: '#69b34c', fruit: '#c9a0e8', stem: '#4e9a3d',
    blurb: 'Fast and forgiving. Ready in 2 days.',
  },
  carrot: {
    name: 'Carrot', plural: 'Carrots', emoji: '🥕',
    daysToGrow: 3, seedPrice: 10, sellPrice: 26,
    leaf: '#4e9a3d', fruit: '#ff8c42', stem: '#3d7a2e',
    blurb: 'A steady earner. Ready in 3 days.',
  },
  corn: {
    name: 'Sweet Corn', plural: 'Corn', emoji: '🌽',
    daysToGrow: 4, seedPrice: 18, sellPrice: 48,
    leaf: '#5da83f', fruit: '#ffd23f', stem: '#4c8a34',
    blurb: 'Tall, golden, worth the wait. Ready in 4 days.',
  },
  pumpkin: {
    name: 'Pumpkin', plural: 'Pumpkins', emoji: '🎃',
    daysToGrow: 5, seedPrice: 30, sellPrice: 85,
    leaf: '#3f7d33', fruit: '#ff7b24', stem: '#2f6126',
    blurb: 'The big one. Slow, heavy, very profitable.',
  },
};
export const CROP_ORDER = ['turnip', 'carrot', 'corn', 'pumpkin'];

export const SEASONS = [
  {
    name: 'Spring', emoji: '🌸',
    grass: '#7ec850', grassDark: '#6ab844', sky: '#aee2ff',
    tint: 'rgba(255, 220, 240, 0.05)',
  },
  {
    name: 'Summer', emoji: '☀️',
    grass: '#5da83f', grassDark: '#4c8f36', sky: '#8ed0ff',
    tint: 'rgba(255, 240, 150, 0.06)',
  },
  {
    name: 'Autumn', emoji: '🍂',
    grass: '#a8a03c', grassDark: '#8f8734', sky: '#ffd9a0',
    tint: 'rgba(255, 150, 60, 0.08)',
  },
  {
    name: 'Winter', emoji: '❄️',
    grass: '#b8c4b0', grassDark: '#a3b098', sky: '#cfe0ea',
    tint: 'rgba(200, 220, 255, 0.10)',
  },
];
export const SEASON_DAYS = 10;

export const START_COINS = 60;
export const START_SEEDS = { turnip: 4, carrot: 2, corn: 0, pumpkin: 0 };
export const EGG_PRICE = 8;
export const RAIN_CHANCE = 0.25;

export const UPGRADES = {
  rows1: {
    emoji: '🌱', name: 'New Field Row', price: 150,
    blurb: '+2 tilled rows (7 rows total)',
  },
  rows2: {
    emoji: '🌾', name: 'Big Field Row', price: 300,
    blurb: '+2 tilled rows (9 rows total)', needs: 'rows1',
  },
  can: {
    emoji: '🚿', name: 'Brass Watering Can', price: 80,
    blurb: 'Waters a 3x3 patch at once',
  },
  hoe: {
    emoji: '✨', name: 'Golden Hoe', price: 120,
    blurb: 'Tills 3 plots in one swing',
  },
  boots: {
    emoji: '🥾', name: 'Swift Boots', price: 60,
    blurb: 'Walk 40% faster around the farm',
  },
};
export const UPGRADE_ORDER = ['rows1', 'rows2', 'can', 'hoe', 'boots'];

/** The long goal: earn enough to raise the Golden Barn. */
export const BARN_GOAL_EARNED = 500;

export const FARMER_SPEED = 230;
export const BOOTS_MULTIPLIER = 1.4;
export const SWING_SECONDS = 0.28;
