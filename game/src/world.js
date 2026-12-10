// Sunpatch Farm — the farm itself: plots, crops, days, weather, chickens,
// coins, seeds, produce and upgrades. This is the rules file: it draws
// nothing and reads no input. Each function takes the farm and reports
// what happened, so the rest of the game stays thin.

import {
  BARN_GOAL_EARNED, CROP_ORDER, CROPS, EGG_PRICE, FIELD, RAIN_CHANCE,
  SEASONS, SEASON_DAYS, START_COINS, START_SEEDS, UPGRADES,
} from './config.js';
import { int, makeRng, pick, shuffled } from './random.js';

/** The plots of a fresh field: 5 open rows, the rest locked for the shop. */
function makePlots() {
  const cells = [];
  for (let row = 0; row < FIELD.rowsMax; row += 1) {
    for (let col = 0; col < FIELD.cols; col += 1) {
      cells.push({ row, col, locked: row >= FIELD.rowsStart, tilled: false, crop: null });
    }
  }
  return cells;
}

/** A fresh farm. Only the weather and the chickens' wandering use `seed`. */
export function createWorld(seed = 1) {
  const rand = makeRng(seed);
  const farm = {
    seed,
    rng: rand,
    day: 1,
    seasonIndex: 0,
    seasonDay: 1,
    weather: 'sunny',
    coins: START_COINS,
    earned: 0,
    harvested: 0,
    seeds: { ...START_SEEDS },
    produce: { turnip: 0, carrot: 0, corn: 0, pumpkin: 0 },
    eggs: 0,
    plots: makePlots(),
    rowsUnlocked: FIELD.rowsStart,
    upgrades: { rows1: false, rows2: false, can: false, hoe: false, boots: false },
    barnBuilt: false,
    chickens: [
      { x: 1060, y: 540, tx: 1060, ty: 540, pause: 0, phase: rand() * 6 },
      { x: 1140, y: 570, tx: 1140, ty: 570, pause: 1, phase: rand() * 6 },
    ],
    eggsOnGround: [],
    farmer: { x: 640, y: 610, tx: 640, ty: 610, dir: 'up', moving: false, swing: 0, swingTool: null },
    particles: [],
    floaters: [],
    time: 0,
    rainDrops: [],
  };
  return farm;
}

export function seasonOf(farm) {
  return SEASONS[farm.seasonIndex];
}

export function plotAt(farm, col, row) {
  if (col < 0 || col >= FIELD.cols || row < 0 || row >= FIELD.rowsMax) return null;
  return farm.plots[row * FIELD.cols + col];
}

export function plotRect(plot) {
  return {
    x: FIELD.x + plot.col * 62,
    y: FIELD.y + plot.row * 62,
    w: 58,
    h: 58,
  };
}

/** The unlocked plot under canvas point (x, y), if there is one. */
export function plotAtPoint(farm, x, y) {
  const col = Math.floor((x - FIELD.x) / 62);
  const row = Math.floor((y - FIELD.y) / 62);
  const found = plotAt(farm, col, row);
  return found && !found.locked ? found : null;
}

/** Neighbour offsets a tool upgrade reaches, relative to the aim plot. */
const CAN_PATCH = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 0], [0, 1], [1, -1], [1, 0], [1, 1]];
const HOE_ROW = [[0, -1], [0, 0], [0, 1]];

/** The plots a tool swing hits: one plot, or a patch for better tools. */
export function toolTargets(farm, plot, tool) {
  if (!plot) return [];
  const offsets = tool === 'water' && farm.upgrades.can
    ? CAN_PATCH
    : tool === 'hoe' && farm.upgrades.hoe
      ? HOE_ROW
      : null;
  if (!offsets) return [plot];
  const hit = [];
  for (const [dr, dc] of offsets) {
    const near = plotAt(farm, plot.col + dc, plot.row + dr);
    if (near && !near.locked) hit.push(near);
  }
  return hit;
}

function addFloater(farm, x, y, text, color = '#fff') {
  farm.floaters.push({ x, y, text, color, life: 1.1 });
}

function burst(farm, x, y, color, n = 8) {
  for (let i = 0; i < n; i += 1) {
    const angle = farm.rng() * Math.PI * 2;
    const speed = 30 + farm.rng() * 70;
    farm.particles.push({
      x, y,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 30,
      life: 0.6 + farm.rng() * 0.4, color, size: 2 + farm.rng() * 3,
    });
  }
}

export function tillPlot(farm, plot) {
  if (!plot || plot.locked) return 'locked';
  if (plot.tilled) return 'already';
  plot.tilled = true;
  const rect = plotRect(plot);
  burst(farm, rect.x + 29, rect.y + 29, '#8a6b46', 6);
  return 'tilled';
}

export function plantSeed(farm, plot, key) {
  if (!plot || plot.locked) return 'locked';
  if (!plot.tilled) return 'not-tilled';
  if (plot.crop) return 'occupied';
  if (farm.seeds[key] <= 0) return 'no-seed';
  farm.seeds[key] -= 1;
  plot.crop = { type: key, growth: 0, stage: 0, watered: false, sparkle: 0 };
  const rect = plotRect(plot);
  burst(farm, rect.x + 29, rect.y + 29, '#a8d86e', 5);
  return 'planted';
}

export function waterPlot(farm, plot) {
  if (!plot || plot.locked || !plot.crop || plot.crop.watered) return 0;
  plot.crop.watered = true;
  const rect = plotRect(plot);
  burst(farm, rect.x + 29, rect.y + 29, '#7ec8e3', 5);
  return 1;
}

export function harvestPlot(farm, plot) {
  if (!plot || !plot.crop || plot.crop.stage < 3) return null;
  const key = plot.crop.type;
  const crop = CROPS[key];
  farm.produce[key] += 1;
  farm.harvested += 1;
  const rect = plotRect(plot);
  burst(farm, rect.x + 29, rect.y + 29, crop.color, 10);
  addFloater(farm, rect.x + 29, rect.y, `+1 ${crop.emoji}`, crop.color);
  plot.crop = null;
  return key;
}

export function collectEggAt(farm, x, y) {
  const hit = farm.eggsOnGround.findIndex((egg) => (x - egg.x) ** 2 + (y - egg.y) ** 2 < 30 ** 2);
  if (hit < 0) return false;
  farm.eggsOnGround.splice(hit, 1);
  farm.eggs += 1;
  addFloater(farm, x, y - 10, '+1 🥚', '#fff8e6');
  return true;
}

export function buySeeds(farm, key, n) {
  const price = CROPS[key].seedPrice * n;
  if (farm.coins < price) return false;
  farm.coins -= price;
  farm.seeds[key] += n;
  return true;
}

/** Cash out the whole basket: produce plus eggs, at the going prices. */
export function sellAll(farm) {
  const earned = CROP_ORDER.reduce((sum, key) => sum + farm.produce[key] * CROPS[key].sellPrice, 0)
    + farm.eggs * EGG_PRICE;
  if (earned <= 0) return 0;
  farm.produce = { turnip: 0, carrot: 0, corn: 0, pumpkin: 0 };
  farm.eggs = 0;
  farm.coins += earned;
  farm.earned += earned;
  if (!farm.barnBuilt && farm.earned >= BARN_GOAL_EARNED) farm.barnBuilt = true;
  return earned;
}

export function buyUpgrade(farm, key) {
  const up = UPGRADES[key];
  if (!up) return 'missing';
  if (farm.upgrades[key]) return 'owned';
  if (up.needs && !farm.upgrades[up.needs]) return 'needs';
  if (farm.coins < up.price) return 'poor';
  farm.coins -= up.price;
  farm.upgrades[key] = true;
  if (key === 'rows1' || key === 'rows2') {
    // Unlock the next band of field rows for planting.
    const from = farm.rowsUnlocked;
    const to = Math.min(FIELD.rowsMax, from + 2);
    for (const plot of farm.plots) {
      if (plot.row >= from && plot.row < to) plot.locked = false;
    }
    farm.rowsUnlocked = to;
  }
  return 'bought';
}

/** Grow one crop overnight: a watered day counts, a dry day is lost. */
function growOvernight(farm, plot) {
  const crop = plot.crop;
  if (!crop) return;
  if (crop.watered) {
    crop.growth += 1;
    const days = CROPS[crop.type].daysToGrow;
    crop.stage = Math.min(3, Math.floor((crop.growth / days) * 3));
    if (crop.growth >= days) crop.stage = 3;
  }
  crop.watered = false;
  if (farm.weather === 'rainy') crop.watered = true;
}

function layEggs(farm) {
  // One egg per chicken, laid near the coop when they feel like it.
  for (const chicken of farm.chickens) {
    if (farm.rng() < 0.4) {
      farm.eggsOnGround.push({ x: 1040 + farm.rng() * 100, y: 540 + farm.rng() * 60 });
    }
  }
}

function advanceCalendar(farm) {
  farm.day += 1;
  farm.seasonDay += 1;
  if (farm.seasonDay > SEASON_DAYS) {
    farm.seasonDay = 1;
    farm.seasonIndex = (farm.seasonIndex + 1) % SEASONS.length;
  }
  farm.weather = farm.rng() < RAIN_CHANCE ? 'rainy' : 'sunny';
  if (farm.weather === 'rainy') {
    farm.rainDrops = Array.from({ length: 80 }, () => ({
      x: farm.rng() * 1280, y: farm.rng() * 660, speed: 500 + farm.rng() * 300,
    }));
  }
}

export function endDay(farm) {
  for (const plot of farm.plots) growOvernight(farm, plot);
  layEggs(farm);
  advanceCalendar(farm);
  return farm.weather;
}

/** The tilled plots in random order — the shop seeds a fresh mix this way. */
export function shuffledPlots(farm) {
  return shuffled(farm.rng, farm.plots.filter((p) => !p.locked));
}

/** One chicken's wandering: pause, pick a spot near the coop, stroll. */
function wander(farm, chicken, dt) {
  if (chicken.pause > 0) {
    chicken.pause -= dt;
    chicken.phase += dt;
    return;
  }
  const dx = chicken.tx - chicken.x;
  const dy = chicken.ty - chicken.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 4) {
    chicken.pause = 1 + farm.rng() * 2.5;
    chicken.tx = 1000 + farm.rng() * 200;
    chicken.ty = 500 + farm.rng() * 100;
    return;
  }
  const speed = 26;
  chicken.x += (dx / dist) * speed * dt;
  chicken.y += (dy / dist) * speed * dt;
  chicken.phase += dt;
}

export function updateChickens(farm, dt) {
  for (const chicken of farm.chickens) wander(farm, chicken, dt);
}

function tickParticles(farm, dt) {
  for (const p of farm.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 200 * dt;
    p.life -= dt;
  }
  farm.particles = farm.particles.filter((p) => p.life > 0);
}

function tickFloaters(farm, dt) {
  for (const f of farm.floaters) {
    f.y -= 30 * dt;
    f.life -= dt;
  }
  farm.floaters = farm.floaters.filter((f) => f.life > 0);
}

function tickRain(farm, dt) {
  if (farm.weather !== 'rainy') return;
  for (const drop of farm.rainDrops) {
    drop.y += drop.speed * dt;
    drop.x -= 60 * dt;
    if (drop.y > 660) {
      drop.y = -20;
      drop.x = farm.rng() * 1280 + 100;
    }
  }
}

export function updateEffects(farm, dt) {
  farm.time += dt;
  tickParticles(farm, dt);
  tickFloaters(farm, dt);
  tickRain(farm, dt);
  for (const plot of farm.plots) {
    if (plot.crop && plot.crop.stage === 3) {
      plot.crop.sparkle = (plot.crop.sparkle || 0) + dt;
    }
  }
}
