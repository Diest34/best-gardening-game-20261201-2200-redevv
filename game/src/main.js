// Hollowbrook Garden: the loop that ties the garden to the page — tools, the
// calendar, the seed shop, the harvest basket, and the day that ends cleanly.
import { CROPS, CROP_ORDER, DAYS_PER_SEASON, SEASONS, STAR_CROP, TOOLS, TOOL_ORDER, WEATHER_LABEL } from './config.js';
import { createWorld, endDay, harvestPlot, isReady, plantPlot, readyCount, growingCount, resetWorld, score, sellPrice, starCropId, tillPlot, waterPlot, weedPlot, buySeed } from './world.js';
import { createInput, attachInput } from './input.js';
import { CANVAS_W, CANVAS_H, drawGarden, gardenLayout, plotIndexAtLayout } from './render.js';
import { playSound } from './sound.js';
import { applyShot, shotFromUrl } from './shots.js';

const canvas = document.getElementById('garden');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;
const ctx = canvas.getContext('2d');
const input = createInput(canvas);

const { shot, seed } = shotFromUrl();
const world = createWorld(seed);
let tool = 'can';
let selectedCrop = 'radish';
let shotMouse = null;

if (shot) {
  const scene = applyShot(world, shot);
  tool = scene.tool;
  selectedCrop = scene.crop ?? selectedCrop;
  shotMouse = scene.mouse ?? null;
  if (shotMouse) {
    input.mouseX = shotMouse.x;
    input.mouseY = shotMouse.y;
    input.mouseIn = true;
  }
}

const $ = (id) => document.getElementById(id);
const els = {
  season: $('season-name'),
  dayDots: $('day-dots'),
  weather: $('weather'),
  coins: $('coins'),
  score: $('score'),
  dayLabel: $('day-label'),
  tools: $('tools'),
  seeds: $('seeds'),
  basket: $('basket'),
  log: $('garden-log'),
  titleOverlay: $('title-overlay'),
  endOverlay: $('end-overlay'),
  endStats: $('end-stats'),
  endDayBtn: $('end-day'),
  toast: $('toast'),
};

let toastTimer = 0;
function toast(text) {
  els.toast.textContent = text;
  els.toast.classList.add('show');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => els.toast.classList.remove('show'), 2200);
}

function useTool(index) {
  if (world.over || !world.started) return;
  let result;
  if (tool === 'hoe') result = tillPlot(world, index);
  else if (tool === 'seed') result = plantPlot(world, index, selectedCrop);
  else if (tool === 'can') result = waterPlot(world, index);
  else if (tool === 'harvest') result = harvestPlot(world, index);
  else result = weedPlot(world, index);
  if (!result.ok) {
    toast(result.why);
    playSound(world, 'error');
    return;
  }
  if (result.did === 'till') playSound(world, 'till');
  else if (result.did === 'plant') playSound(world, 'plant');
  else if (result.did === 'water') playSound(world, 'water');
  else if (result.did === 'harvest') { playSound(world, 'harvest'); playSound(world, 'coin'); }
  else if (result.did === 'weed' || result.did === 'aphids') playSound(world, 'weed');
  refreshHud();
}

function selectTool(id) {
  tool = id;
  refreshHud();
}

function selectCrop(id) {
  selectedCrop = id;
  tool = 'seed';
  refreshHud();
}

function advanceDay() {
  if (world.over || !world.started || world.paused) return;
  const before = world.day;
  const result = endDay(world);
  if (!result.ok) return;
  if (result.did === 'year-end') {
    playSound(world, 'year');
    showEnd();
  } else {
    playSound(world, 'day');
    toast(result.weather === 'rain' ? `Day ${world.day} of ${SEASONS[world.seasonIndex]} — rain watered the beds.` : `Day ${world.day} of ${SEASONS[world.seasonIndex]} dawns ${result.weather}.`);
    void before;
  }
  refreshHud();
}

function showEnd() {
  els.endStats.innerHTML =
    `<p>Coins earned: <b>${world.coinsEarned}</b> · Harvests: <b>${world.harvests}</b></p>` +
    `<p>Planted: <b>${world.stats.planted}</b> · Watered: <b>${world.stats.watered}</b> · Weeds pulled: <b>${world.stats.weedsPulled}</b></p>` +
    `<p>Final score: <b>${score(world)}</b></p>`;
  els.endOverlay.classList.remove('hidden');
}

function restart() {
  resetWorld(world, world.seed);
  if (shot) {
    const scene = applyShot(world, shot);
    tool = scene.tool;
    selectedCrop = scene.crop ?? 'radish';
  } else {
    tool = 'can';
    selectedCrop = 'radish';
    world.started = false;
  }
  els.endOverlay.classList.add('hidden');
  els.titleOverlay.classList.toggle('hidden', world.started);
  refreshHud();
}

function buildTools() {
  els.tools.innerHTML = '';
  for (const id of TOOL_ORDER) {
    const def = TOOLS[id];
    const btn = document.createElement('button');
    btn.className = 'tool';
    btn.dataset.tool = id;
    btn.innerHTML = `<b>${def.key}</b> ${def.name}<span>${def.hint}</span>`;
    btn.addEventListener('click', () => selectTool(id));
    els.tools.appendChild(btn);
  }
}

function buildSeeds() {
  els.seeds.innerHTML = '';
  for (const id of CROP_ORDER) {
    const crop = CROPS[id];
    const star = starCropId(world) === id;
    const row = document.createElement('div');
    row.className = 'seed-row' + (selectedCrop === id && tool === 'seed' ? ' picked' : '');
    row.innerHTML =
      `<button class="seed-pick" data-crop="${id}"><span class="dot" style="background:${crop.fruit}"></span>` +
      `${crop.name}${star ? ' ★' : ''}<span class="seed-count">${world.seeds[id]} in pocket</span></button>` +
      `<span class="seed-meta">${crop.days}d · ${crop.cost}c → ${sellPrice(world, id)}c</span>` +
      `<button class="buy" data-buy="${id}">Buy ${crop.cost}c</button>`;
    row.querySelector('.seed-pick').addEventListener('click', () => selectCrop(id));
    row.querySelector('.buy').addEventListener('click', () => {
      const result = buySeed(world, id);
      if (result.ok) playSound(world, 'buy');
      else { toast(result.why); playSound(world, 'error'); }
      refreshHud();
    });
    els.seeds.appendChild(row);
  }
}

function buildBasket() {
  els.basket.innerHTML = '';
  let any = false;
  for (const id of CROP_ORDER) {
    if (world.basket[id] > 0) {
      any = true;
      const row = document.createElement('div');
      row.className = 'basket-row';
      row.innerHTML = `<span class="dot" style="background:${CROPS[id].fruit}"></span>${CROPS[id].name}<b>× ${world.basket[id]}</b>`;
      els.basket.appendChild(row);
    }
  }
  if (!any) {
    const empty = document.createElement('div');
    empty.className = 'basket-empty';
    empty.textContent = 'Nothing picked yet — harvest a ready crop.';
    els.basket.appendChild(empty);
  }
}

let lastHud = '';
function refreshHud() {
  const season = SEASONS[world.seasonIndex];
  const dots = Array.from({ length: DAYS_PER_SEASON }, (_, i) =>
    `<span class="dot-day${i + 1 === world.day ? ' today' : ''}${i + 1 < world.day ? ' done' : ''}"></span>`).join('');
  const key = [season, world.day, world.weather, world.coins, score(world), tool, selectedCrop,
    JSON.stringify(world.seeds), JSON.stringify(world.basket), world.log[0] ?? ''].join('|');
  els.season.textContent = `${season} · Day ${world.day}/${DAYS_PER_SEASON}`;
  els.dayDots.innerHTML = dots;
  els.weather.textContent = `${world.weather === 'sunny' ? '☀' : world.weather === 'rain' ? '🌧' : '☁'} ${WEATHER_LABEL[world.weather]}`;
  els.coins.textContent = `🪙 ${world.coins}`;
  els.score.textContent = `Score ${score(world)}`;
  els.dayLabel.textContent = `Star crop: ${CROPS[STAR_CROP[season]].name} pays double`;
  for (const btn of els.tools.querySelectorAll('.tool')) {
    btn.classList.toggle('active', btn.dataset.tool === tool);
  }
  if (key !== lastHud) {
    lastHud = key;
    buildSeeds();
    buildBasket();
    els.log.innerHTML = world.log.map((line) => `<div>${line}</div>`).join('');
  }
  els.titleOverlay.classList.toggle('hidden', world.started);
  els.endDayBtn.disabled = world.over || !world.started;
}

attachInput(input, (x, y) => {
  if (!world.started || world.over || world.paused) return;
  const index = plotIndexAtLayout(gardenLayout(), x, y);
  if (index >= 0) useTool(index);
}, (key) => {
  if (key === '1') selectTool('hoe');
  else if (key === '2') selectTool('seed');
  else if (key === '3') selectTool('can');
  else if (key === '4') selectTool('harvest');
  else if (key === '5') selectTool('weed');
  else if (key === 'n') advanceDay();
  else if (key === 'p') { world.paused = !world.paused; toast(world.paused ? 'Paused.' : 'Back to the garden.'); }
  else if (key === 'm') { world.muted = !world.muted; toast(world.muted ? 'Sound off.' : 'Sound on.'); }
  else if (key === 'r') restart();
  refreshHud();
});

$('start-btn').addEventListener('click', () => {
  world.started = true;
  playSound(world, 'day');
  refreshHud();
});
els.endDayBtn.addEventListener('click', advanceDay);
$('pause-btn').addEventListener('click', () => {
  world.paused = !world.paused;
  refreshHud();
});
$('mute-btn').addEventListener('click', () => {
  world.muted = !world.muted;
  refreshHud();
});
$('restart-btn').addEventListener('click', restart);
$('again-btn').addEventListener('click', restart);

buildTools();
refreshHud();

let last = 0;
function frame(time) {
  const dt = time - last;
  last = time;
  void dt;
  if (shotMouse) {
    input.mouseX = shotMouse.x;
    input.mouseY = shotMouse.y;
    input.mouseIn = true;
  }
  drawGarden(ctx, world, input, tool, selectedCrop, time);
  window.requestAnimationFrame(frame);
}
window.requestAnimationFrame(frame);

// A ready crop count for the page's own status line, kept fresh once a second.
window.setInterval(() => {
  const ready = readyCount(world);
  const growing = growingCount(world);
  const status = $('status-line');
  if (status) status.textContent = world.over ? 'The year is done.' : `${ready} ready to pick · ${growing} still growing`;
}, 1000);
