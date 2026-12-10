// Sunpatch Farm — bootstrap and game loop.
// One job: wire the farm, the farmer, the input, the sounds and the page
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
let farm = createWorld(shotSeed);
let screen = 'title';
if (shotName) {
  staged = stageShot(shotName, shotSeed);
  farm = staged.state;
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

/** One row of the top bar: which element it fills and how its text reads. */
const HUD_FIELDS = [
  ['day', (f) => `Day ${f.day}`],
  ['season', (f) => {
    const s = seasonOf(f);
    return `${s.emoji} ${s.name} · Day ${f.seasonDay}/${SEASON_DAYS}`;
  }],
  ['weather', (f) => (f.weather === 'rainy' ? '🌧️ Rainy — free watering!' : '☀️ Sunny')],
  ['coins', (f) => `🪙 ${f.coins}`],
  ['seeds', (f) => `🌱 ${CROP_ORDER.reduce((n, k) => n + f.seeds[k], 0)} seeds`],
  ['produce', (f) => `🧺 ${CROP_ORDER.reduce((n, k) => n + f.produce[k], 0)} produce`],
  ['eggs', (f) => `🥚 ${f.eggs} eggs`],
  ['barn', (f) => (f.barnBuilt ? '🏆 Golden Barn built!' : `🏚️ Barn goal: ${f.earned}/500 🪙 earned`)],
];

function updateHud() {
  const key = HUD_FIELDS.map(([id, text]) => `${id}=${text(farm)}`).join('|');
  if (key === lastHud) return;
  lastHud = key;
  for (const [id, text] of HUD_FIELDS) $(id).textContent = text(farm);
  // Seed packet counts on the toolbar (the spans themselves carry the ids).
  for (const k of CROP_ORDER) {
    const el = $(`seed-${k}`);
    if (el) el.textContent = `×${farm.seeds[k]}`;
  }
}

function selectTool(tool, seedKey) {
  selectedTool = tool;
  if (seedKey) selectedSeed = seedKey;
  document.querySelectorAll('#toolbar .tool').forEach((el) => {
    const matches = el.dataset.tool === tool && (tool !== 'seed' || el.dataset.seed === selectedSeed);
    el.classList.toggle('active', matches);
  });
  lastHud = '';
  updateHud();
}

function openShop(open) {
  $('shop').classList.toggle('open', open);
  if (open) renderShop();
}

/** One shop row: a label on the left, buttons on the right. */
function shopRow(labelHtml) {
  const row = document.createElement('div');
  row.className = 'shop-row';
  row.innerHTML = labelHtml;
  return row;
}

function seedRow(key) {
  const crop = CROPS[key];
  const row = shopRow(`<span>${crop.emoji} ${crop.name} seeds — ${crop.seedPrice} 🪙 each (own ${farm.seeds[key]})</span>`);
  for (const qty of [1, 5]) {
    const buy = document.createElement('button');
    buy.textContent = `Buy ${qty}`;
    buy.addEventListener('click', () => {
      unlockAudio();
      if (buySeeds(farm, key, qty)) {
        sfx.buy();
        renderShop();
      } else {
        sfx.error();
        showToast('Not enough coins!');
      }
    });
    row.appendChild(buy);
  }
  return row;
}

function upgradeRow(key) {
  const up = UPGRADES[key];
  const owned = farm.upgrades[key];
  const needs = up.needs && !farm.upgrades[up.needs];
  const row = shopRow(`<span>${up.emoji} ${up.name} — ${owned ? 'OWNED ✓' : `${up.price} 🪙`}<br><small>${up.blurb}</small></span>`);
  const buy = document.createElement('button');
  buy.textContent = owned ? 'Owned' : 'Buy';
  buy.disabled = owned || needs;
  buy.addEventListener('click', () => {
    unlockAudio();
    const result = buyUpgrade(farm, key);
    if (result === 'bought') {
      sfx.buy();
      showToast(`${up.name} bought!`);
      renderShop();
    } else if (result === 'poor') {
      sfx.error();
      showToast('Not enough coins yet — sell some produce!');
    } else if (result === 'needs') {
      sfx.error();
      showToast('Buy the smaller field first.');
    }
  });
  row.appendChild(buy);
  return row;
}

function renderShop() {
  const list = $('shop-items');
  list.innerHTML = '';
  for (const key of CROP_ORDER) list.appendChild(seedRow(key));
  for (const key of UPGRADE_ORDER) list.appendChild(upgradeRow(key));
  $('shop-coins').textContent = `🪙 ${farm.coins}`;
}

function sleep() {
  unlockAudio();
  const weather = endDay(farm);
  sfx.sleep();
  showToast(weather === 'rainy'
    ? `Day ${farm.day} — rain waters every crop for free! 🌧️`
    : `Day ${farm.day} — a fresh ${seasonOf(farm).name} morning! ☀️`);
  lastHud = '';
  updateHud();
}

function sell() {
  unlockAudio();
  const earned = sellAll(farm);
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
  if (collectEggAt(farm, x, y)) {
    sfx.cluck();
    lastHud = '';
    updateHud();
    return;
  }
  const report = useToolAt(farm, x, y, selectedTool, selectedSeed);
  if (report.done) {
    const sounds = { till: 'till', water: 'water', plant: 'plant', harvest: 'harvest' };
    if (sounds[report.kind]) sfx[sounds[report.kind]]();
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

/** What each key does while playing (the title screen takes Enter/Space). */
const KEY_ACTIONS = {
  1: () => selectTool('hoe'),
  2: () => selectTool('water'),
  3: () => selectTool('seed', 'turnip'),
  4: () => selectTool('seed', 'carrot'),
  5: () => selectTool('seed', 'corn'),
  6: () => selectTool('seed', 'pumpkin'),
  7: () => selectTool('sickle'),
  e: () => sleep(),
  b: () => openShop(true),
  escape: () => openShop(false),
  m: () => {
    setMuted(!isMuted());
    $('btn-sound').textContent = isMuted() ? '🔇 Sound off' : '🔊 Sound on';
  },
  ' ': () => {
    // Use the tool on the plot in front of the farmer.
    const f = farm.farmer;
    const ahead = { up: [f.x, f.y - 46], down: [f.x, f.y + 46], left: [f.x - 46, f.y], right: [f.x + 46, f.y] }[f.dir];
    useToolOn(ahead[0], ahead[1]);
  },
};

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
  const action = KEY_ACTIONS[key];
  if (action) action();
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (screen === 'play') {
    handleKeys();
    const click = takeClick(input);
    if (click) {
      farm.farmer.tx = click.x;
      farm.farmer.ty = click.y;
      useToolOn(click.x, click.y);
    }
    updateFarmer(farm, dt, input);
    // Chickens wander and the farm ticks even while the player thinks.
    updateChickens(farm, dt);
    updateEffects(farm, dt);
    updateHud();
  }
  draw(ctx, farm);
  if (staged && !window.__ready) {
    // The staged frame is drawn: tell the screenshot runner it may shoot.
    window.__ready = true;
  }
  requestAnimationFrame(frame);
}

// Test hook: the play-test driver reads the live farm through this.
window.__farm = { get state() { return farm; }, get screen() { return screen; } };

bindToolbar();
updateHud();
if (staged) {
  if (staged.toast) showToast(staged.toast);
  if (staged.shopOpen) openShop(true);
  screen = staged.screen;
  draw(ctx, farm);
  window.__ready = true;
} else {
  $('title').classList.add('open');
}
requestAnimationFrame(frame);
