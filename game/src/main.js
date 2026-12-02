// Petalbrook Garden — boot and the living loop: the day clock, dusk
// rollover, particles and popups, and the wiring between the garden
// (garden.js), the painting (render.js) and the hands (input.js).

import { DAY_SECONDS } from './config.js';
import { Garden } from './garden.js';
import { VIEW, computeLayout, drawGame } from './render.js';
import { attachInput } from './input.js';
import { applyShot } from './shots.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.w;
canvas.height = VIEW.h;

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed')) || (shotName ? 7 : (Date.now() % 90000) + 1);

const garden = new Garden(seed);
const ui = {
  layout: computeLayout(),
  tool: 'plant',
  seed: 'radish',
  mouse: { x: 640, y: 420, down: false },
  hoverBed: -1,
  pouring: false,
  popups: [],
  particles: [],
  time: 0,
  dayProgress: 0.3,
  splash: 0,
  shotMode: false,
};

const bedCenter = (i) => {
  const r = ui.layout.beds[i];
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
};

const fx = {
  pop(i, text, color) {
    const c = bedCenter(i);
    ui.popups.push({ x: c.x, y: c.y - 52, text, color, age: 0 });
  },
  sparkle(i) {
    const c = bedCenter(i);
    for (let k = 0; k < 10; k++) {
      ui.particles.push({
        kind: 'spark', x: c.x + (Math.random() - 0.5) * 90, y: c.y + (Math.random() - 0.5) * 50,
        vx: (Math.random() - 0.5) * 14, vy: -12 - Math.random() * 18,
        life: 0.9, maxLife: 0.9, rot: 0,
      });
    }
  },
  pour(i) { ui.pourTarget = i; },
  endDay,
};

function endDay() {
  const events = garden.endDay();
  sfx.day();
  ui.dayProgress = 0;
  ui.splash = 1.8;
  if (events.includes('sprinkler')) {
    garden.beds.forEach((b, i) => {
      if (b.crop && Math.random() < 0.4) fx.sparkle(i);
    });
  }
  const goal = events.find((e) => e.startsWith('goal:'));
  if (goal) sfx.coin();
}

attachInput(canvas, garden, ui, fx);
if (shotName) applyShot(garden, ui, shotName);

const status = document.getElementById('status');
let last = performance.now();
let statusTimer = 0;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  ui.time += dt;
  if (ui.splash > 0) ui.splash -= dt;

  if (!ui.shotMode && !garden.yearDone) {
    ui.dayProgress += dt / DAY_SECONDS;
    if (ui.dayProgress >= 1) endDay();
  }

  // watering droplets while the can is tipped over a bed
  if (ui.pouring && ui.hoverBed >= 0) {
    const r = ui.layout.beds[ui.hoverBed];
    for (let k = 0; k < 4; k++) {
      ui.particles.push({
        kind: 'drop',
        x: ui.mouse.x + 30 + (Math.random() - 0.5) * 8,
        y: ui.mouse.y + 2,
        vx: (r.x + r.w / 2 - ui.mouse.x) * 0.9 + (Math.random() - 0.5) * 20,
        vy: 60 + Math.random() * 40,
        life: 0.55, maxLife: 0.55, rot: 0,
      });
    }
  }
  // ambient drifting leaves in spring and autumn
  if ((garden.season.id === 'spring' || garden.season.id === 'autumn') && Math.random() < dt * 1.4) {
    ui.particles.push({
      kind: 'leaf', x: 200 + Math.random() * 880, y: 110,
      vx: -14 - Math.random() * 12, vy: 16 + Math.random() * 10,
      life: 4, maxLife: 4, rot: Math.random() * 3,
      color: garden.season.id === 'spring' ? '#f3b8d0' : '#e0913d',
    });
  }
  // a mature crop twinkles now and then
  if (Math.random() < dt * 2) {
    const ripe = garden.beds.map((b, i) => (garden.isMature(b) ? i : -1)).filter((i) => i >= 0);
    if (ripe.length) {
      const i = ripe[Math.floor(Math.random() * ripe.length)];
      const c = bedCenter(i);
      ui.particles.push({
        kind: 'spark', x: c.x + (Math.random() - 0.5) * 70, y: c.y - 20 + (Math.random() - 0.5) * 30,
        vx: 0, vy: -8, life: 0.8, maxLife: 0.8, rot: 0,
      });
    }
  }

  for (const p of ui.particles) {
    p.life -= dt;
    p.x += (p.vx ?? 0) * dt;
    p.y += (p.vy ?? 0) * dt;
    if (p.kind === 'drop') p.vy += 300 * dt;
    if (p.kind === 'leaf') p.rot += dt * 2;
  }
  ui.particles = ui.particles.filter((p) => p.life > 0);
  for (const p of ui.popups) p.age += dt;
  ui.popups = ui.popups.filter((p) => p.age < 1.4);

  statusTimer += dt;
  if (statusTimer > 1) {
    statusTimer = 0;
    status.textContent = `Day ${garden.dayInSeason} of ${garden.season.name}, ${garden.coins} coins, ${garden.harvestCount} harvests so far.`;
  }

  drawGame(ctx, garden, ui);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
