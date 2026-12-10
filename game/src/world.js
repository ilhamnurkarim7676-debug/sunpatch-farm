// Sunpatch Farm — the farm itself: plots, crops, days, weather, chickens,
// money, seeds, produce and upgrades. One job: the rules. No drawing here,
// no input here; every function takes the state and returns what happened.

import {
  BARN_GOAL_EARNED, CROP_ORDER, CROPS, EGG_PRICE, FIELD, RAIN_CHANCE,
  SEASONS, SEASON_DAYS, START_COINS, START_SEEDS, UPGRADES,
} from './config.js';
import { int, makeRng, pick, shuffled } from './random.js';

/** A fresh farm. `seed` drives weather and chicken wander, nothing else. */
export function createWorld(seed = 1) {
  const rng = makeRng(seed);
  const plots = [];
  for (let row = 0; row < FIELD.rowsMax; row += 1) {
    for (let col = 0; col < FIELD.cols; col += 1) {
      plots.push({ row, col, locked: row >= FIELD.rowsStart, tilled: false, crop: null });
    }
  }
  return {
    seed,
    rng,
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
    plots,
    rowsUnlocked: FIELD.rowsStart,
    upgrades: { rows1: false, rows2: false, can: false, hoe: false, boots: false },
    barnBuilt: false,
    chickens: [
      { x: 1060, y: 540, tx: 1060, ty: 540, pause: 0, phase: rng() * 6 },
      { x: 1140, y: 570, tx: 1140, ty: 570, pause: 1, phase: rng() * 6 },
    ],
    eggsOnGround: [],
    farmer: { x: 640, y: 610, tx: 640, ty: 610, dir: 'up', moving: false, swing: 0, swingTool: null },
    particles: [],
    floaters: [],
    time: 0,
    rainDrops: [],
  };
}

export function seasonOf(state) {
  return SEASONS[state.seasonIndex];
}

export function plotAt(state, col, row) {
  if (col < 0 || col >= FIELD.cols || row < 0 || row >= FIELD.rowsMax) return null;
  return state.plots[row * FIELD.cols + col];
}

export function plotRect(plot) {
  return {
    x: FIELD.x + plot.col * 62,
    y: FIELD.y + plot.row * 62,
    w: 58,
    h: 58,
  };
}

/** Which plot, if any, holds canvas point (x, y). */
export function plotAtPoint(state, x, y) {
  const col = Math.floor((x - FIELD.x) / 62);
  const row = Math.floor((y - FIELD.y) / 62);
  const plot = plotAt(state, col, row);
  return plot && !plot.locked ? plot : null;
}

/** Tiles the tool hits: one plot, or a patch for upgraded tools. */
export function toolTargets(state, plot, tool) {
  if (!plot) return [];
  if (tool === 'water' && state.upgrades.can) {
    const out = [];
    for (let dr = -1; dr <= 1; dr += 1) {
      for (let dc = -1; dc <= 1; dc += 1) {
        const p = plotAt(state, plot.col + dc, plot.row + dr);
        if (p && !p.locked) out.push(p);
      }
    }
    return out;
  }
  if (tool === 'hoe' && state.upgrades.hoe) {
    const out = [];
    for (let dc = -1; dc <= 1; dc += 1) {
      const p = plotAt(state, plot.col + dc, plot.row);
      if (p && !p.locked) out.push(p);
    }
    return out;
  }
  return [plot];
}

function addFloater(state, x, y, text, color = '#fff') {
  state.floaters.push({ x, y, text, color, life: 1.1 });
}

function burst(state, x, y, color, n = 8) {
  for (let i = 0; i < n; i += 1) {
    const a = state.rng() * Math.PI * 2;
    const speed = 30 + state.rng() * 70;
    state.particles.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - 30, life: 0.6 + state.rng() * 0.4, color, size: 2 + state.rng() * 3 });
  }
}

/** Till one plot (or a row with the Golden Hoe). Returns 'tilled' | 'already' | 'locked'. */
export function tillPlot(state, plot) {
  if (!plot || plot.locked) return 'locked';
  if (plot.tilled) return 'already';
  plot.tilled = true;
  const r = plotRect(plot);
  burst(state, r.x + r.w / 2, r.y + r.h / 2, '#8a5a32', 10);
  return 'tilled';
}

/** Water one plot (or 3x3 with the Brass Can). Returns how many plots got water. */
export function waterPlot(state, plot) {
  if (!plot || plot.locked) return 0;
  let n = 0;
  for (const target of toolTargets(state, plot, 'water')) {
    if (target.crop && !target.crop.watered && target.crop.stage < 3) {
      target.crop.watered = true;
      n += 1;
      const r = plotRect(target);
      burst(state, r.x + r.w / 2, r.y + 14, '#5aa9e6', 6);
    }
  }
  return n;
}

/** Plant a seed on a tilled, empty plot. Returns 'planted' | 'no-seed' | 'not-tilled' | 'occupied'. */
export function plantSeed(state, plot, cropKey) {
  if (!plot || plot.locked) return 'locked';
  if (!plot.tilled) return 'not-tilled';
  if (plot.crop) return 'occupied';
  if ((state.seeds[cropKey] ?? 0) <= 0) return 'no-seed';
  state.seeds[cropKey] -= 1;
  plot.crop = { type: cropKey, stage: 0, watered: false, growth: 0 };
  const r = plotRect(plot);
  burst(state, r.x + r.w / 2, r.y + r.h / 2, CROPS[cropKey].leaf, 8);
  return 'planted';
}

/** Harvest a ripe crop. Returns the crop key, or null. */
export function harvestPlot(state, plot) {
  if (!plot || !plot.crop || plot.crop.stage < 3) return null;
  const key = plot.crop.type;
  plot.crop = null;
  state.produce[key] += 1;
  state.harvested += 1;
  const r = plotRect(plot);
  burst(state, r.x + r.w / 2, r.y + r.h / 2, CROPS[key].fruit, 12);
  addFloater(state, r.x + r.w / 2, r.y, `+1 ${CROPS[key].name}`, '#ffe066');
  return key;
}

/** Pick up an egg lying on the ground. Returns true when one was taken. */
export function collectEggAt(state, x, y) {
  for (let i = 0; i < state.eggsOnGround.length; i += 1) {
    const egg = state.eggsOnGround[i];
    if (Math.abs(egg.x - x) < 26 && Math.abs(egg.y - y) < 26) {
      state.eggsOnGround.splice(i, 1);
      state.eggs += 1;
      addFloater(state, egg.x, egg.y - 10, '+1 🥚', '#fff');
      return true;
    }
  }
  return false;
}

/** Sell everything in the basket. Returns coins earned. */
export function sellAll(state) {
  let earned = 0;
  for (const key of CROP_ORDER) {
    earned += state.produce[key] * CROPS[key].sellPrice;
    state.produce[key] = 0;
  }
  earned += state.eggs * EGG_PRICE;
  state.eggs = 0;
  if (earned > 0) {
    state.coins += earned;
    state.earned += earned;
    addFloater(state, 640, 120, `+${earned} 🪙`, '#ffd23f');
    checkBarn(state);
  }
  return earned;
}

/** Buy `qty` seeds of a crop. Returns true when the purchase went through. */
export function buySeeds(state, cropKey, qty) {
  const cost = CROPS[cropKey].seedPrice * qty;
  if (state.coins < cost) return false;
  state.coins -= cost;
  state.seeds[cropKey] += qty;
  return true;
}

/** Buy an upgrade. Returns 'bought' | 'owned' | 'needs' | 'poor'. */
export function buyUpgrade(state, key) {
  const up = UPGRADES[key];
  if (state.upgrades[key]) return 'owned';
  if (up.needs && !state.upgrades[up.needs]) return 'needs';
  if (state.coins < up.price) return 'poor';
  state.coins -= up.price;
  state.upgrades[key] = true;
  if (key === 'rows1') unlockRows(state, 7);
  if (key === 'rows2') unlockRows(state, 9);
  return 'bought';
}

function unlockRows(state, rows) {
  state.rowsUnlocked = rows;
  for (const plot of state.plots) {
    if (plot.row < rows) plot.locked = false;
  }
}

function checkBarn(state) {
  if (!state.barnBuilt && state.earned >= BARN_GOAL_EARNED) {
    state.barnBuilt = true;
    addFloater(state, 640, 180, '🏆 Golden Barn built!', '#ffd23f');
  }
}

/** Roll tomorrow's weather. Rain waters every planted crop for free. */
function rollWeather(state) {
  state.weather = state.rng() < RAIN_CHANCE ? 'rainy' : 'sunny';
  if (state.weather === 'rainy') {
    for (const plot of state.plots) {
      if (plot.crop && plot.crop.stage < 3) plot.crop.watered = true;
    }
  }
}

/** End the day: crops grow, chickens lay, the calendar turns. */
export function endDay(state) {
  for (const plot of state.plots) {
    if (plot.crop) {
      if (plot.crop.watered) {
        // A watered night grows the crop one day closer to ripe; the stage
        // is the share of its growing days that have passed.
        plot.crop.growth += 1;
        const days = CROPS[plot.crop.type].daysToGrow;
        plot.crop.stage = plot.crop.growth >= days
          ? 3
          : Math.floor((plot.crop.growth / days) * 3);
      }
      plot.crop.watered = false;
    }
  }
  for (const chicken of state.chickens) {
    if (state.eggsOnGround.length < 4) {
      state.eggsOnGround.push({ x: chicken.x + 14, y: chicken.y + 10 });
    }
  }
  state.day += 1;
  state.seasonDay += 1;
  if (state.seasonDay > SEASON_DAYS) {
    state.seasonDay = 1;
    state.seasonIndex = (state.seasonIndex + 1) % SEASONS.length;
  }
  rollWeather(state);
  return state.weather;
}

/** Chickens wander the yard; eggs sit where they were laid. */
export function updateChickens(state, dt) {
  for (const chicken of state.chickens) {
    chicken.phase += dt;
    if (chicken.pause > 0) {
      chicken.pause -= dt;
      continue;
    }
    const dx = chicken.tx - chicken.x;
    const dy = chicken.ty - chicken.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 4) {
      chicken.pause = 0.8 + state.rng() * 2.2;
      chicken.tx = 1000 + state.rng() * 220;
      chicken.ty = 500 + state.rng() * 120;
    } else {
      const speed = 26;
      chicken.x += (dx / dist) * speed * dt;
      chicken.y += (dy / dist) * speed * dt;
    }
  }
}

/** Particles, floaters and the clock all tick forward. */
export function updateEffects(state, dt) {
  state.time += dt;
  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 140 * dt;
    p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const f of state.floaters) {
    f.y -= 26 * dt;
    f.life -= dt;
  }
  state.floaters = state.floaters.filter((f) => f.life > 0);
  if (state.weather === 'rainy') {
    if (state.rainDrops.length < 60 && state.rng() < 0.6) {
      state.rainDrops.push({ x: state.rng() * 1280, y: -10, speed: 420 + state.rng() * 160 });
    }
    for (const d of state.rainDrops) d.y += d.speed * dt;
    state.rainDrops = state.rainDrops.filter((d) => d.y < 680);
  } else {
    state.rainDrops = [];
  }
}

/** A farm summary for the HUD and the title screen. */
export function farmValue(state) {
  let value = state.coins;
  for (const key of CROP_ORDER) value += state.produce[key] * CROPS[key].sellPrice;
  value += state.eggs * EGG_PRICE;
  return value;
}

/** Randomised planting order for the screenshot stager. */
export function shuffledPlots(state) {
  const open = state.plots.filter((p) => !p.locked);
  return shuffled(state.rng, open);
}

export { int, pick };
