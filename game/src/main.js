// Sunpatch Farm — bootstrap and game loop.
// One job: wire the world, the player, the input, the sounds and the page
// together, and run the loop. All DOM wiring lives here, nowhere else.

import { CROP_ORDER, CROPS, SEASON_DAYS, UPGRADES, UPGRADE_ORDER } from './config.js';
import {
  buySeeds, buyUpgrade, collectEggAt, createWorld, endDay, seasonOf, sellAll,
  updateChickens, updateEffects,
} from './world.js';
import { updateFarmer, useToolAt } from './player.js';
import { createInput, takeClick, takeKey } from './input.js';
import { draw } from './render.js';
import { stageShot } from './shots.js';
import { isMuted, setMuted, sfx, unlockAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const shotSeed = Number(params.get('seed') || '1');

// A staged screenshot scene replaces the fresh farm; normal play starts
// on the title screen instead.
let staged = null;
let state = createWorld(shotSeed);
let screen = 'title';
if (shotName) {
  staged = stageShot(shotName, shotSeed);
  state = staged.state;
  screen = staged.screen;
}

const input = createInput(canvas);
let selectedTool = 'hoe';
let selectedSeed = 'turnip';
let toastTimer = null;
let lastHud = '';

const $ = (id) => document.getElementById(id);

function showToast(text) {
  const el = $('toast');
  el.textContent = text;
  el.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

function toolLabel() {
  if (selectedTool === 'seed') return `Seeds: ${CROPS[selectedSeed].name}`;
  if (selectedTool === 'hoe') return 'Hoe';
  if (selectedTool === 'water') return 'Watering Can';
  return 'Sickle';
}

function updateHud() {
  const season = seasonOf(state);
  const produceCount = CROP_ORDER.reduce((n, k) => n + state.produce[k], 0);
  const seedCount = CROP_ORDER.reduce((n, k) => n + state.seeds[k], 0);
  const hud = [
    `Day ${state.day}`,
    `${season.emoji} ${season.name} ${state.seasonDay}/${SEASON_DAYS}`,
    state.weather === 'rainy' ? '🌧️ Rainy — crops watered free!' : '☀️ Sunny',
    `🪙 ${state.coins}`,
    `🌱 ${seedCount} seeds`,
    `🧺 ${produceCount} produce`,
    `🥚 ${state.eggs} eggs`,
    `Tool: ${toolLabel()}`,
    `Barn: ${state.barnBuilt ? 'built ★' : `${state.earned}/500 🪙`}`,
  ].join(' | ');
  if (hud === lastHud) return;
  lastHud = hud;
  $('day').textContent = `Day ${state.day}`;
  $('season').textContent = `${season.emoji} ${season.name} · Day ${state.seasonDay}/${SEASON_DAYS}`;
  $('weather').textContent = state.weather === 'rainy' ? '🌧️ Rainy — free watering!' : '☀️ Sunny';
  $('coins').textContent = `🪙 ${state.coins}`;
  $('seeds').textContent = `🌱 ${seedCount} seeds`;
  $('produce').textContent = `🧺 ${produceCount} produce`;
  $('eggs').textContent = `🥚 ${state.eggs} eggs`;
  $('barn').textContent = state.barnBuilt ? '🏆 Golden Barn built!' : `🏚️ Barn goal: ${state.earned}/500 🪙 earned`;
  // Seed packet counts on the toolbar (the spans themselves carry the ids).
  for (const key of CROP_ORDER) {
    const el = $(`seed-${key}`);
    if (el) el.textContent = `×${state.seeds[key]}`;
  }
}

function selectTool(tool, seedKey) {
  selectedTool = tool;
  if (seedKey) selectedSeed = seedKey;
  document.querySelectorAll('#toolbar .tool').forEach((el) => {
    el.classList.toggle('active', el.dataset.tool === tool && (tool !== 'seed' || el.dataset.seed === selectedSeed));
  });
  lastHud = '';
  updateHud();
}

function openShop(open) {
  $('shop').classList.toggle('open', open);
  if (open) renderShop();
}

function renderShop() {
  const list = $('shop-items');
  list.innerHTML = '';
  for (const key of CROP_ORDER) {
    const crop = CROPS[key];
    const row = document.createElement('div');
    row.className = 'shop-row';
    row.innerHTML = `<span>${crop.emoji} ${crop.name} seeds — ${crop.seedPrice} 🪙 each (own ${state.seeds[key]})</span>`;
    const buy1 = document.createElement('button');
    buy1.textContent = 'Buy 1';
    buy1.addEventListener('click', () => {
      unlockAudio();
      if (buySeeds(state, key, 1)) { sfx.buy(); renderShop(); } else { sfx.error(); showToast('Not enough coins!'); }
    });
    const buy5 = document.createElement('button');
    buy5.textContent = 'Buy 5';
    buy5.addEventListener('click', () => {
      unlockAudio();
      if (buySeeds(state, key, 5)) { sfx.buy(); renderShop(); } else { sfx.error(); showToast('Not enough coins!'); }
    });
    row.append(buy1, buy5);
    list.appendChild(row);
  }
  for (const key of UPGRADE_ORDER) {
    const up = UPGRADES[key];
    const row = document.createElement('div');
    row.className = 'shop-row';
    const owned = state.upgrades[key];
    const needs = up.needs && !state.upgrades[up.needs];
    row.innerHTML = `<span>${up.emoji} ${up.name} — ${owned ? 'OWNED ✓' : `${up.price} 🪙`}<br><small>${up.blurb}</small></span>`;
    const buy = document.createElement('button');
    buy.textContent = owned ? 'Owned' : 'Buy';
    buy.disabled = owned || needs;
    buy.addEventListener('click', () => {
      unlockAudio();
      const result = buyUpgrade(state, key);
      if (result === 'bought') { sfx.buy(); showToast(`${up.name} bought!`); renderShop(); }
      else if (result === 'poor') { sfx.error(); showToast('Not enough coins yet — sell some produce!'); }
      else if (result === 'needs') { sfx.error(); showToast('Buy the smaller field first.'); }
    });
    row.appendChild(buy);
    list.appendChild(row);
  }
  $('shop-coins').textContent = `🪙 ${state.coins}`;
}

function sleep() {
  unlockAudio();
  const weather = endDay(state);
  sfx.sleep();
  showToast(weather === 'rainy'
    ? `Day ${state.day} — rain waters every crop for free! 🌧️`
    : `Day ${state.day} — a fresh ${seasonOf(state).name} morning! ☀️`);
  lastHud = '';
  updateHud();
}

function sell() {
  unlockAudio();
  const earned = sellAll(state);
  if (earned > 0) {
    sfx.coin();
    showToast(`Sold the basket for ${earned} 🪙!`);
  } else {
    sfx.error();
    showToast('Basket is empty — harvest something first!');
  }
  lastHud = '';
  updateHud();
}

function useToolOn(x, y) {
  unlockAudio();
  if (collectEggAt(state, x, y)) {
    sfx.cluck();
    lastHud = '';
    updateHud();
    return;
  }
  const report = useToolAt(state, x, y, selectedTool, selectedSeed);
  if (report.done) {
    if (report.kind === 'till') sfx.till();
    if (report.kind === 'water') sfx.water();
    if (report.kind === 'plant') sfx.plant();
    if (report.kind === 'harvest') sfx.harvest();
  } else if (report.detail) {
    sfx.error();
    showToast(report.detail);
  }
  lastHud = '';
  updateHud();
}

function bindToolbar() {
  document.querySelectorAll('#toolbar .tool').forEach((el) => {
    el.addEventListener('click', () => {
      unlockAudio();
      sfx.click();
      selectTool(el.dataset.tool, el.dataset.seed);
    });
  });
  $('btn-shop').addEventListener('click', () => { unlockAudio(); sfx.click(); openShop(true); });
  $('btn-sell').addEventListener('click', sell);
  $('btn-sleep').addEventListener('click', sleep);
  $('btn-sound').addEventListener('click', () => {
    unlockAudio();
    setMuted(!isMuted());
    $('btn-sound').textContent = isMuted() ? '🔇 Sound off' : '🔊 Sound on';
  });
  $('shop-close').addEventListener('click', () => openShop(false));
  $('shop').addEventListener('click', (event) => {
    if (event.target.id === 'shop') openShop(false);
  });
  $('start-btn').addEventListener('click', () => {
    unlockAudio();
    sfx.buy();
    screen = 'play';
    $('title').classList.remove('open');
    showToast('Hoe the soil, plant seeds, water them, sleep to grow!');
  });
  $('how-btn').addEventListener('click', () => {
    $('howto').classList.toggle('open');
  });
}

function handleKeys() {
  const key = takeKey(input);
  if (!key) return;
  if (screen === 'title') {
    if (key === 'enter' || key === ' ') {
      screen = 'play';
      $('title').classList.remove('open');
    }
    return;
  }
  if (key === '1') selectTool('hoe');
  if (key === '2') selectTool('water');
  if (key === '3') selectTool('seed', 'turnip');
  if (key === '4') selectTool('seed', 'carrot');
  if (key === '5') selectTool('seed', 'corn');
  if (key === '6') selectTool('seed', 'pumpkin');
  if (key === '7') selectTool('sickle');
  if (key === 'e') sleep();
  if (key === 'b') openShop(true);
  if (key === 'escape') openShop(false);
  if (key === 'm') {
    setMuted(!isMuted());
    $('btn-sound').textContent = isMuted() ? '🔇 Sound off' : '🔊 Sound on';
  }
  if (key === ' ') {
    // Use the tool on the plot in front of the farmer.
    const f = state.farmer;
    const ahead = { up: [f.x, f.y - 46], down: [f.x, f.y + 46], left: [f.x - 46, f.y], right: [f.x + 46, f.y] }[f.dir];
    useToolOn(ahead[0], ahead[1]);
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (screen === 'play') {
    handleKeys();
    const click = takeClick(input);
    if (click) {
      state.farmer.tx = click.x;
      state.farmer.ty = click.y;
      useToolOn(click.x, click.y);
    }
    updateFarmer(state, dt, input);
    // Chickens wander and the farm ticks even while the player thinks.
    updateChickens(state, dt);
    updateEffects(state, dt);
    updateHud();
  }
  draw(ctx, state);
  if (staged && !window.__ready) {
    // The staged frame is drawn: tell the screenshot runner it may shoot.
    window.__ready = true;
  }
  requestAnimationFrame(frame);
}

// Test hook: the play-test driver reads the live state through this.
window.__farm = { get state() { return state; }, get screen() { return screen; } };

bindToolbar();
updateHud();
if (staged) {
  if (staged.toast) showToast(staged.toast);
  if (staged.shopOpen) openShop(true);
  screen = staged.screen;
  draw(ctx, state);
  window.__ready = true;
} else {
  $('title').classList.add('open');
}
requestAnimationFrame(frame);
