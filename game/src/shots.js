// Sunpatch Farm — staged screenshot scenes behind ?shot=<name>&seed=<n>.
// One job: play the real rules forward from a fresh farm to a fixed,
// photogenic moment, so every screenshot is what real play looks like
// and the same seed always gives the same frame.

import { CROP_ORDER, CROPS } from './config.js';
import {
  buySeeds, buyUpgrade, createWorld, endDay, harvestPlot, plantSeed,
  plotAt, sellAll, shuffledPlots, tillPlot, waterPlot,
} from './world.js';

/** Till every open plot. */
function tillAll(farm) {
  for (const plot of shuffledPlots(farm)) tillPlot(farm, plot);
}

/** Plant a repeating mix of crops over the open plots. */
function plantMix(farm, order) {
  const plots = shuffledPlots(farm);
  let i = 0;
  for (const plot of plots) {
    if (!plot.tilled || plot.crop) continue;
    plantSeed(farm, plot, order[i % order.length]);
    i += 1;
  }
}

/** Water every planted plot. */
function waterAll(farm) {
  for (const plot of farm.plots) {
    if (plot.crop && !plot.crop.watered) waterPlot(farm, plot);
  }
}

/** Sleep `n` days, watering each morning so crops actually grow. */
function sleepDays(farm, n) {
  for (let i = 0; i < n; i += 1) {
    waterAll(farm);
    endDay(farm);
  }
}

/** Buy a big seed stock for the scene (coins are topped up first). */
function stockSeeds(farm, n) {
  farm.coins = 5000;
  for (const key of ['turnip', 'carrot', 'corn', 'pumpkin']) buySeeds(farm, key, n);
}

/** Set the calendar after the sleeps, so sleeping cannot roll it past. */
function setCalendar(farm, day, seasonIndex, seasonDay) {
  farm.day = day;
  farm.seasonIndex = seasonIndex;
  farm.seasonDay = seasonDay;
}

/** Staged scenes freeze mid-action: drop one-shot particles and floaters
 * so the screenshot is clean (gameplay spawns them again on the next action). */
function finish(farm, shot) {
  farm.particles = [];
  farm.floaters = [];
  return shot;
}

/** Harvest every ripe crop, then sell it all. */
function harvestAndSell(farm) {
  for (const plot of farm.plots) harvestPlot(farm, plot);
  sellAll(farm);
}

/**
 * What each scene is made of: the seed stock, the upgrades, the crop
 * mix, the sleeps, the calendar it claims, the farmer's spot, and the
 * basket it shows. The stager below plays the same steps for all of them.
 */
const SCENES = {
  cover: {
    seeds: 20, upgrades: ['rows1'], mix: ['turnip', 'carrot', 'corn', 'pumpkin'], sleeps: 2,
    replant: true, calendar: [12, 1, 2], coins: 342, earned: 210,
    farmer: { x: 640, y: 470, dir: 'up', swing: 0.2, tool: 'water' },
    produce: { turnip: 6, carrot: 4, corn: 2, pumpkin: 1 }, eggs: 3,
    groundEggs: [{ x: 1080, y: 560 }, { x: 1120, y: 585 }],
    shop: false, toast: '',
  },
  harvest: {
    seeds: 20, upgrades: ['rows1', 'can'], mix: ['pumpkin', 'corn', 'pumpkin', 'carrot'], sleeps: 5,
    replant: false, calendar: [28, 2, 8], coins: 486, earned: 430,
    farmer: { x: 560, y: 430, dir: 'right', swing: 0.2, tool: 'sickle' },
    produce: { turnip: 9, carrot: 7, corn: 5, pumpkin: 4 }, eggs: 5,
    groundEggs: [{ x: 1090, y: 555 }],
    shop: false, toast: 'Ripe pumpkins! Press 7 and click to harvest.',
  },
  market: {
    seeds: 12, upgrades: ['rows1', 'boots'], mix: ['corn', 'carrot', 'turnip', 'pumpkin'], sleeps: 3,
    replant: false, calendar: [19, 1, 9], coins: 268, earned: 320,
    farmer: { x: 700, y: 520, dir: 'down', swing: 0, tool: null },
    produce: { turnip: 12, carrot: 8, corn: 6, pumpkin: 2 }, eggs: 4,
    groundEggs: [],
    shop: true, toast: '',
  },
  planting: {
    seeds: 20, upgrades: [], mix: ['turnip', 'carrot'], sleeps: 0,
    replant: false, calendar: [2, 0, 2], coins: 48, earned: 0,
    farmer: { x: 520, y: 420, dir: 'up', swing: 0.2, tool: 'hoe' },
    produce: { turnip: 0, carrot: 0, corn: 0, pumpkin: 0 }, eggs: 0,
    groundEggs: [],
    shop: false, toast: 'Hoe the soil, plant seeds, water them, sleep to grow!',
  },
};

/** Play one scene's steps forward from a fresh farm and dress the result. */
function stageFrom(desc, seed) {
  const farm = createWorld(seed);
  stockSeeds(farm, desc.seeds);
  for (const key of desc.upgrades) buyUpgrade(farm, key);
  tillAll(farm);
  plantMix(farm, desc.mix);
  sleepDays(farm, desc.sleeps);
  waterAll(farm);
  if (desc.replant) {
    // Re-plant a few fresh sprouts so all four stages read at once.
    for (const plot of farm.plots.slice(0, 4)) {
      if (plot.crop) plot.crop = null;
      plantSeed(farm, plot, 'turnip');
    }
  }
  setCalendar(farm, desc.calendar[0], desc.calendar[1], desc.calendar[2]);
  farm.coins = desc.coins;
  farm.earned = desc.earned;
  farm.farmer.x = desc.farmer.x;
  farm.farmer.y = desc.farmer.y;
  farm.farmer.dir = desc.farmer.dir;
  farm.farmer.swing = desc.farmer.swing;
  farm.farmer.swingTool = desc.farmer.tool;
  farm.produce = { ...desc.produce };
  farm.eggs = desc.eggs;
  farm.eggsOnGround = desc.groundEggs.map((e) => ({ ...e }));
  return finish(farm, { state: farm, screen: 'play', shopOpen: desc.shop, toast: desc.toast });
}

/**
 * Stage the named scene on a fresh world and return what the page should
 * show over it: { screen, shopOpen, toast }. Any other name is 'planting'.
 */
export function stageShot(name, seed = 1) {
  return stageFrom(SCENES[name] ?? SCENES.planting, seed);
}

/** The staged scenes, in screenshot order. */
export const SHOT_NAMES = ['cover', 'planting', 'harvest', 'market'];

export { CROPS, CROP_ORDER };
