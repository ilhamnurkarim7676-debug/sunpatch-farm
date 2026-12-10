// Sunpatch Farm — the farmer: walking, facing, and swinging tools.
// One job: move the character and apply the selected tool where aimed.

import { BOOTS_MULTIPLIER, FARMER_SPEED, SWING_SECONDS } from './config.js';
import { harvestPlot, plantSeed, plotAtPoint, tillPlot, toolTargets, waterPlot } from './world.js';

/** Walk toward the click target, or with the held movement keys. */
export function updateFarmer(farm, dt, input) {
  const f = farm.farmer;
  if (f.swing > 0) f.swing -= dt;
  const speed = FARMER_SPEED * (farm.upgrades.boots ? BOOTS_MULTIPLIER : 1);
  let mx = 0;
  let my = 0;
  if (input.keys.has('arrowleft') || input.keys.has('a')) mx -= 1;
  if (input.keys.has('arrowright') || input.keys.has('d')) mx += 1;
  if (input.keys.has('arrowup') || input.keys.has('w')) my -= 1;
  if (input.keys.has('arrowdown') || input.keys.has('s')) my += 1;
  if (mx !== 0 || my !== 0) {
    const len = Math.hypot(mx, my);
    f.x += (mx / len) * speed * dt;
    f.y += (my / len) * speed * dt;
    f.moving = true;
    f.dir = Math.abs(mx) > Math.abs(my) ? (mx > 0 ? 'right' : 'left') : my > 0 ? 'down' : 'up';
    f.tx = f.x;
    f.ty = f.y;
  } else if (Math.hypot(f.tx - f.x, f.ty - f.y) > 4) {
    const dx = f.tx - f.x;
    const dy = f.ty - f.y;
    const len = Math.hypot(dx, dy);
    f.x += (dx / len) * speed * dt;
    f.y += (dy / len) * speed * dt;
    f.moving = true;
    f.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
  } else {
    f.moving = false;
  }
  f.x = Math.max(24, Math.min(1256, f.x));
  f.y = Math.max(120, Math.min(640, f.y));
}

/**
 * Swing the selected tool at a canvas point. Returns a short report for
 * sounds and toasts: { done, kind, detail }.
 */
export function useToolAt(farm, x, y, tool, seedKey) {
  const f = farm.farmer;
  f.swing = SWING_SECONDS;
  f.swingTool = tool;
  f.dir = x < f.x - 10 ? 'left' : x > f.x + 10 ? 'right' : y < f.y ? 'up' : 'down';
  const plot = plotAtPoint(farm, x, y);
  if (tool === 'hoe') {
    if (!plot) return { done: false, kind: 'miss', detail: 'Aim at a field plot to hoe it.' };
    if (plot.locked) return { done: false, kind: 'locked', detail: 'That row is locked — buy it in the shop.' };
    let tilled = 0;
    for (const target of toolTargets(farm, plot, 'hoe')) {
      if (tillPlot(farm, target) === 'tilled') tilled += 1;
    }
    if (tilled === 0) return { done: false, kind: 'already', detail: 'Already tilled. Plant a seed here!' };
    return { done: true, kind: 'till', detail: '' };
  }
  if (tool === 'water') {
    if (!plot) return { done: false, kind: 'miss', detail: 'Aim at a planted crop to water it.' };
    const n = waterPlot(farm, plot);
    if (n === 0) {
      if (!plot.crop) return { done: false, kind: 'dry', detail: 'Nothing to water — plant a seed first.' };
      return { done: false, kind: 'wet', detail: 'Already watered for today.' };
    }
    return { done: true, kind: 'water', detail: '' };
  }
  if (tool === 'seed') {
    if (!plot) return { done: false, kind: 'miss', detail: 'Aim at a tilled plot to plant.' };
    const result = plantSeed(farm, plot, seedKey);
    if (result === 'planted') return { done: true, kind: 'plant', detail: '' };
    if (result === 'no-seed') return { done: false, kind: 'no-seed', detail: 'Out of those seeds — buy more in the shop.' };
    if (result === 'not-tilled') return { done: false, kind: 'not-tilled', detail: 'Hoe this plot first.' };
    if (result === 'occupied') return { done: false, kind: 'occupied', detail: 'Something already grows here.' };
    return { done: false, kind: 'locked', detail: 'That row is locked — buy it in the shop.' };
  }
  if (tool === 'sickle') {
    if (!plot) return { done: false, kind: 'miss', detail: 'Aim at a ripe crop to harvest it.' };
    const key = harvestPlot(farm, plot);
    if (!key) {
      if (!plot.crop) return { done: false, kind: 'empty', detail: 'Nothing grows here yet.' };
      return { done: false, kind: 'unripe', detail: 'Not ripe yet — water it and sleep to grow it.' };
    }
    return { done: true, kind: 'harvest', detail: key };
  }
  return { done: false, kind: 'miss', detail: '' };
}
