// Sunpatch Farm — the farm itself: plots, crops, days, weather, chickens,
// coins, seeds, produce and upgrades. This is the rules file: it draws
// nothing and reads no input. Each function takes the farm and reports
// what happened, so the rest of the game stays thin.

import {
  BARN_GOAL_EARNED, CROP_ORDER, CROPS, EGG_PRICE, FIELD, RAIN_CHANCE,
  SEASONS, SEASON_DAYS, START_COINS, START_SEEDS, UPGRADES,
} from './config.js';
import { int, makeRng, pick, shuffled } from './random.js';

/** A fresh farm. Only the weather and the chickens' wandering use `seed`. */
export function createWorld(seed = 1) {
  const rand = makeRng(seed);
  const cells = [];
  for (let row = 0; row < FIELD.rowsMax; row += 1) {
    for (let col = 0; col < FIELD.cols; col += 1) {
      cells.push({ row, col, locked: row >= FIELD.rowsStart, tilled: false, crop: null });
    }
  }
  return {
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
    plots: cells,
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

/** The plots a tool swing hits: one plot, or a patch for better tools. */
export function toolTargets(farm, plot, tool) {
  if (!plot) return [];
  if (tool === 'water' && farm.upgrades.can) {
    const patch = [];
    for (let dr = -1; dr <= 1; dr += 1) {
      for (let dc = -1; dc <= 1; dc += 1) {
        const near = plotAt(farm, plot.col + dc, plot.row + dr);
        if (near && !near.locked) patch.push(near);
      }
    }
    return patch;
  }
  if (tool === 'hoe' && farm.upgrades.hoe) {
    const rowPatch = [];
    for (let dc = -1; dc <= 1; dc += 1) {
      const near = plotAt(farm, plot.col + dc, plot.row);
      if (near && !near.locked) rowPatch.push(near);
    }
    return rowPatch;
  }
  return [plot];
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

/** Till a plot (or a row with the Golden Hoe). Returns 'tilled' | 'already' | 'locked'. */
export function tillPlot(farm, plot) {
  if (!plot || plot.locked) return 'locked';
  if (plot.tilled) return 'already';
  plot.tilled = true;
  const r = plotRect(plot);
  burst(farm, r.x + r.w / 2, r.y + r.h / 2, '#8a5a32', 10);
  return 'tilled';
}

/** Water a plot (or a 3x3 patch with the Brass Can). Returns plots watered. */
export function waterPlot(farm, plot) {
  if (!plot || plot.locked) return 0;
  let watered = 0;
  for (const target of toolTargets(farm, plot, 'water')) {
    if (target.crop && !target.crop.watered && target.crop.stage < 3) {
      target.crop.watered = true;
      watered += 1;
      const r = plotRect(target);
      burst(farm, r.x + r.w / 2, r.y + 14, '#5aa9e6', 6);
    }
  }
  return watered;
}

/** Plant a seed in tilled, empty soil. Returns 'planted' | 'no-seed' | 'not-tilled' | 'occupied'. */
export function plantSeed(farm, plot, cropKey) {
  if (!plot || plot.locked) return 'locked';
  if (!plot.tilled) return 'not-tilled';
  if (plot.crop) return 'occupied';
  if ((farm.seeds[cropKey] ?? 0) <= 0) return 'no-seed';
  farm.seeds[cropKey] -= 1;
  plot.crop = { type: cropKey, stage: 0, watered: false, growth: 0 };
  const r = plotRect(plot);
  burst(farm, r.x + r.w / 2, r.y + r.h / 2, CROPS[cropKey].leaf, 8);
  return 'planted';
}

/** Harvest a ripe crop. Returns its crop key, or null when not ripe. */
export function harvestPlot(farm, plot) {
  if (!plot || !plot.crop || plot.crop.stage < 3) return null;
  const key = plot.crop.type;
  plot.crop = null;
  farm.produce[key] += 1;
  farm.harvested += 1;
  const r = plotRect(plot);
  burst(farm, r.x + r.w / 2, r.y + r.h / 2, CROPS[key].fruit, 12);
  addFloater(farm, r.x + r.w / 2, r.y, `+1 ${CROPS[key].name}`, '#ffe066');
  return key;
}

/** Pick up an egg lying near (x, y). Returns true when one was taken. */
export function collectEggAt(farm, x, y) {
  for (let i = 0; i < farm.eggsOnGround.length; i += 1) {
    const egg = farm.eggsOnGround[i];
    if (Math.abs(egg.x - x) < 26 && Math.abs(egg.y - y) < 26) {
      farm.eggsOnGround.splice(i, 1);
      farm.eggs += 1;
      addFloater(farm, egg.x, egg.y - 10, '+1 🥚', '#fff');
      return true;
    }
  }
  return false;
}

/** Sell the whole basket. Returns the coins earned. */
export function sellAll(farm) {
  let earned = 0;
  for (const key of CROP_ORDER) {
    earned += farm.produce[key] * CROPS[key].sellPrice;
    farm.produce[key] = 0;
  }
  earned += farm.eggs * EGG_PRICE;
  farm.eggs = 0;
  if (earned > 0) {
    farm.coins += earned;
    farm.earned += earned;
    addFloater(farm, 640, 120, `+${earned} 🪙`, '#ffd23f');
    checkBarn(farm);
  }
  return earned;
}

/** Buy `qty` seeds of one crop. Returns true when the coins covered it. */
export function buySeeds(farm, cropKey, qty) {
  const cost = CROPS[cropKey].seedPrice * qty;
  if (farm.coins < cost) return false;
  farm.coins -= cost;
  farm.seeds[cropKey] += qty;
  return true;
}

/** Buy an upgrade. Returns 'bought' | 'owned' | 'needs' | 'poor'. */
export function buyUpgrade(farm, key) {
  const up = UPGRADES[key];
  if (farm.upgrades[key]) return 'owned';
  if (up.needs && !farm.upgrades[up.needs]) return 'needs';
  if (farm.coins < up.price) return 'poor';
  farm.coins -= up.price;
  farm.upgrades[key] = true;
  if (key === 'rows1') unlockRows(farm, 7);
  if (key === 'rows2') unlockRows(farm, 9);
  return 'bought';
}

function unlockRows(farm, rows) {
  farm.rowsUnlocked = rows;
  for (const plot of farm.plots) {
    if (plot.row < rows) plot.locked = false;
  }
}

function checkBarn(farm) {
  if (!farm.barnBuilt && farm.earned >= BARN_GOAL_EARNED) {
    farm.barnBuilt = true;
    addFloater(farm, 640, 180, '🏆 Golden Barn built!', '#ffd23f');
  }
}

/** Roll tomorrow's weather. Rain waters every growing crop for free. */
function rollWeather(farm) {
  farm.weather = farm.rng() < RAIN_CHANCE ? 'rainy' : 'sunny';
  if (farm.weather === 'rainy') {
    for (const plot of farm.plots) {
      if (plot.crop && plot.crop.stage < 3) plot.crop.watered = true;
    }
  }
}

/** End the day: watered crops grow, chickens lay, the calendar turns. */
export function endDay(farm) {
  for (const plot of farm.plots) {
    if (plot.crop) {
      if (plot.crop.watered) {
        // One watered night moves the crop a day closer to ripe; the
        // stage is the share of its growing days that have passed.
        plot.crop.growth += 1;
        const days = CROPS[plot.crop.type].daysToGrow;
        plot.crop.stage = plot.crop.growth >= days
          ? 3
          : Math.floor((plot.crop.growth / days) * 3);
      }
      plot.crop.watered = false;
    }
  }
  for (const chicken of farm.chickens) {
    if (farm.eggsOnGround.length < 4) {
      farm.eggsOnGround.push({ x: chicken.x + 14, y: chicken.y + 10 });
    }
  }
  farm.day += 1;
  farm.seasonDay += 1;
  if (farm.seasonDay > SEASON_DAYS) {
    farm.seasonDay = 1;
    farm.seasonIndex = (farm.seasonIndex + 1) % SEASONS.length;
  }
  rollWeather(farm);
  return farm.weather;
}

/** Chickens wander the yard; the eggs stay where they were laid. */
export function updateChickens(farm, dt) {
  for (const chicken of farm.chickens) {
    chicken.phase += dt;
    if (chicken.pause > 0) {
      chicken.pause -= dt;
      continue;
    }
    const dx = chicken.tx - chicken.x;
    const dy = chicken.ty - chicken.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 4) {
      chicken.pause = 0.8 + farm.rng() * 2.2;
      chicken.tx = 1000 + farm.rng() * 220;
      chicken.ty = 500 + farm.rng() * 120;
    } else {
      const speed = 26;
      chicken.x += (dx / dist) * speed * dt;
      chicken.y += (dy / dist) * speed * dt;
    }
  }
}

/** Particles, floaters and the clock all tick forward. */
export function updateEffects(farm, dt) {
  farm.time += dt;
  for (const p of farm.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 140 * dt;
    p.life -= dt;
  }
  farm.particles = farm.particles.filter((p) => p.life > 0);
  for (const f of farm.floaters) {
    f.y -= 26 * dt;
    f.life -= dt;
  }
  farm.floaters = farm.floaters.filter((f) => f.life > 0);
  if (farm.weather === 'rainy') {
    if (farm.rainDrops.length < 60 && farm.rng() < 0.6) {
      farm.rainDrops.push({ x: farm.rng() * 1280, y: -10, speed: 420 + farm.rng() * 160 });
    }
    for (const d of farm.rainDrops) d.y += d.speed * dt;
    farm.rainDrops = farm.rainDrops.filter((d) => d.y < 680);
  } else {
    farm.rainDrops = [];
  }
}

/** Coins plus everything the basket would sell for. */
export function farmValue(farm) {
  let value = farm.coins;
  for (const key of CROP_ORDER) value += farm.produce[key] * CROPS[key].sellPrice;
  value += farm.eggs * EGG_PRICE;
  return value;
}

/** The open plots in a random order, for the screenshot stager. */
export function shuffledPlots(farm) {
  const open = farm.plots.filter((p) => !p.locked);
  return shuffled(farm.rng, open);
}

export { int, pick };
