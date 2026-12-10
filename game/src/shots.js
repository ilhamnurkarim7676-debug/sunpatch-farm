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
 * Stage the named scene on a fresh world and return what the page should
 * show over it: { screen, shopOpen, toast }. Any other name is 'planting'.
 */
export function stageShot(name, seed = 1) {
  const farm = createWorld(seed);
  if (name === 'cover') {
    // A thriving mid-summer farm: every stage on show, farmer mid-field.
    stockSeeds(farm, 20);
    buyUpgrade(farm, 'rows1');
    tillAll(farm);
    plantMix(farm, ['turnip', 'carrot', 'corn', 'pumpkin']);
    sleepDays(farm, 2);
    waterAll(farm);
    // Re-plant a few fresh sprouts so all four stages read at once.
    for (const plot of farm.plots.slice(0, 4)) {
      if (plot.crop) { plot.crop = null; }
      plantSeed(farm, plot, 'turnip');
    }
    setCalendar(farm, 12, 1, 2);
    farm.coins = 342;
    farm.earned = 210;
    farm.farmer.x = 640;
    farm.farmer.y = 470;
    farm.farmer.dir = 'up';
    farm.farmer.swing = 0.2;
    farm.farmer.swingTool = 'water';
    farm.produce = { turnip: 6, carrot: 4, corn: 2, pumpkin: 1 };
    farm.eggs = 3;
    farm.eggsOnGround = [{ x: 1080, y: 560 }, { x: 1120, y: 585 }];
    return finish(farm, { state: farm, screen: 'play', shopOpen: false, toast: '' });
  }
  if (name === 'harvest') {
    // Golden autumn morning: pumpkins and corn ripe, basket full.
    stockSeeds(farm, 20);
    buyUpgrade(farm, 'rows1');
    buyUpgrade(farm, 'can');
    tillAll(farm);
    plantMix(farm, ['pumpkin', 'corn', 'pumpkin', 'carrot']);
    sleepDays(farm, 5);
    waterAll(farm);
    setCalendar(farm, 28, 2, 8);
    farm.coins = 486;
    farm.earned = 430;
    farm.farmer.x = 560;
    farm.farmer.y = 430;
    farm.farmer.dir = 'right';
    farm.farmer.swing = 0.2;
    farm.farmer.swingTool = 'sickle';
    farm.produce = { turnip: 9, carrot: 7, corn: 5, pumpkin: 4 };
    farm.eggs = 5;
    farm.eggsOnGround = [{ x: 1090, y: 555 }];
    return finish(farm, { state: farm, screen: 'play', shopOpen: false, toast: 'Ripe pumpkins! Press 7 and click to harvest.' });
  }
  if (name === 'market') {
    // Shop open over a rich late-summer farm, inventory full.
    stockSeeds(farm, 12);
    buyUpgrade(farm, 'rows1');
    buyUpgrade(farm, 'boots');
    tillAll(farm);
    plantMix(farm, ['corn', 'carrot', 'turnip', 'pumpkin']);
    sleepDays(farm, 3);
    waterAll(farm);
    setCalendar(farm, 19, 1, 9);
    farm.coins = 268;
    farm.earned = 320;
    farm.farmer.x = 700;
    farm.farmer.y = 520;
    farm.farmer.dir = 'down';
    farm.produce = { turnip: 12, carrot: 8, corn: 6, pumpkin: 2 };
    farm.eggs = 4;
    return finish(farm, { state: farm, screen: 'play', shopOpen: true, toast: '' });
  }
  // 'planting': day 2 of spring, fresh rows, hoe in hand.
  stockSeeds(farm, 20);
  tillAll(farm);
  plantMix(farm, ['turnip', 'carrot']);
  waterAll(farm);
  setCalendar(farm, 2, 0, 2);
  farm.coins = 48;
  farm.earned = 0;
  farm.farmer.x = 520;
  farm.farmer.y = 420;
  farm.farmer.dir = 'up';
  farm.farmer.swing = 0.2;
  farm.farmer.swingTool = 'hoe';
  return finish(farm, { state: farm, screen: 'play', shopOpen: false, toast: 'Hoe the soil, plant seeds, water them, sleep to grow!' });
}

/** The staged scenes, in screenshot order. */
export const SHOT_NAMES = ['cover', 'planting', 'harvest', 'market'];

export { CROPS, CROP_ORDER };
