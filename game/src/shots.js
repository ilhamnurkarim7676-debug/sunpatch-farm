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
function tillAll(state) {
  for (const plot of shuffledPlots(state)) tillPlot(state, plot);
}

/** Plant a repeating mix of crops over the open plots. */
function plantMix(state, order) {
  const plots = shuffledPlots(state);
  let i = 0;
  for (const plot of plots) {
    if (!plot.tilled || plot.crop) continue;
    plantSeed(state, plot, order[i % order.length]);
    i += 1;
  }
}

/** Water every planted plot. */
function waterAll(state) {
  for (const plot of state.plots) {
    if (plot.crop && !plot.crop.watered) waterPlot(state, plot);
  }
}

/** Sleep `n` days, watering each morning so crops actually grow. */
function sleepDays(state, n) {
  for (let i = 0; i < n; i += 1) {
    waterAll(state);
    endDay(state);
  }
}

/** Buy a big seed stock for the scene (coins are topped up first). */
function stockSeeds(state, n) {
  state.coins = 5000;
  for (const key of ['turnip', 'carrot', 'corn', 'pumpkin']) buySeeds(state, key, n);
}

/** Set the calendar after the sleeps, so sleeping cannot roll it past. */
function setCalendar(state, day, seasonIndex, seasonDay) {
  state.day = day;
  state.seasonIndex = seasonIndex;
  state.seasonDay = seasonDay;
}

/** Staged scenes freeze mid-action: drop one-shot particles and floaters
 * so the screenshot is clean (gameplay spawns them again on the next action). */
function finish(state, shot) {
  state.particles = [];
  state.floaters = [];
  return shot;
}

/** Harvest every ripe crop, then sell it all. */
function harvestAndSell(state) {
  for (const plot of state.plots) harvestPlot(state, plot);
  sellAll(state);
}

/**
 * Stage the named scene on a fresh world and return what the page should
 * show over it: { screen, shopOpen, toast }. Any other name is 'planting'.
 */
export function stageShot(name, seed = 1) {
  const state = createWorld(seed);
  if (name === 'cover') {
    // A thriving mid-summer farm: every stage on show, farmer mid-field.
    stockSeeds(state, 20);
    buyUpgrade(state, 'rows1');
    tillAll(state);
    plantMix(state, ['turnip', 'carrot', 'corn', 'pumpkin']);
    sleepDays(state, 2);
    waterAll(state);
    // Re-plant a few fresh sprouts so all four stages read at once.
    for (const plot of state.plots.slice(0, 4)) {
      if (plot.crop) { plot.crop = null; }
      plantSeed(state, plot, 'turnip');
    }
    setCalendar(state, 12, 1, 2);
    state.coins = 342;
    state.earned = 210;
    state.farmer.x = 640;
    state.farmer.y = 470;
    state.farmer.dir = 'up';
    state.farmer.swing = 0.2;
    state.farmer.swingTool = 'water';
    state.produce = { turnip: 6, carrot: 4, corn: 2, pumpkin: 1 };
    state.eggs = 3;
    state.eggsOnGround = [{ x: 1080, y: 560 }, { x: 1120, y: 585 }];
    return finish(state, { state, screen: 'play', shopOpen: false, toast: '' });
  }
  if (name === 'harvest') {
    // Golden autumn morning: pumpkins and corn ripe, basket full.
    stockSeeds(state, 20);
    buyUpgrade(state, 'rows1');
    buyUpgrade(state, 'can');
    tillAll(state);
    plantMix(state, ['pumpkin', 'corn', 'pumpkin', 'carrot']);
    sleepDays(state, 5);
    waterAll(state);
    setCalendar(state, 28, 2, 8);
    state.coins = 486;
    state.earned = 430;
    state.farmer.x = 560;
    state.farmer.y = 430;
    state.farmer.dir = 'right';
    state.farmer.swing = 0.2;
    state.farmer.swingTool = 'sickle';
    state.produce = { turnip: 9, carrot: 7, corn: 5, pumpkin: 4 };
    state.eggs = 5;
    state.eggsOnGround = [{ x: 1090, y: 555 }];
    return finish(state, { state, screen: 'play', shopOpen: false, toast: 'Ripe pumpkins! Press 7 and click to harvest.' });
  }
  if (name === 'market') {
    // Shop open over a rich late-summer farm, inventory full.
    stockSeeds(state, 12);
    buyUpgrade(state, 'rows1');
    buyUpgrade(state, 'boots');
    tillAll(state);
    plantMix(state, ['corn', 'carrot', 'turnip', 'pumpkin']);
    sleepDays(state, 3);
    waterAll(state);
    setCalendar(state, 19, 1, 9);
    state.coins = 268;
    state.earned = 320;
    state.farmer.x = 700;
    state.farmer.y = 520;
    state.farmer.dir = 'down';
    state.produce = { turnip: 12, carrot: 8, corn: 6, pumpkin: 2 };
    state.eggs = 4;
    return finish(state, { state, screen: 'play', shopOpen: true, toast: '' });
  }
  // 'planting': day 2 of spring, fresh rows, hoe in hand.
  stockSeeds(state, 20);
  tillAll(state);
  plantMix(state, ['turnip', 'carrot']);
  waterAll(state);
  setCalendar(state, 2, 0, 2);
  state.coins = 48;
  state.earned = 0;
  state.farmer.x = 520;
  state.farmer.y = 420;
  state.farmer.dir = 'up';
  state.farmer.swing = 0.2;
  state.farmer.swingTool = 'hoe';
  return finish(state, { state, screen: 'play', shopOpen: false, toast: 'Hoe the soil, plant seeds, water them, sleep to grow!' });
}

/** The staged scenes, in screenshot order. */
export const SHOT_NAMES = ['cover', 'planting', 'harvest', 'market'];

export { CROPS, CROP_ORDER };
