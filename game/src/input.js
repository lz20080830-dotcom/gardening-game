// Petalbrook Garden — mouse and keyboard. Clicks land on the layout
// rectangles render.js computes; the garden (garden.js) decides what a
// click means, and main.js dresses the result in sound and particles
// through the fx callbacks.

import { CROP_ORDER, TOOLS, UPGRADES } from './config.js';
import { inRect } from './render.js';
import { sfx } from './audio.js';

export function attachInput(canvas, g, ui, fx) {
  const toGame = (e) => {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * 1280,
      y: ((e.clientY - r.top) / r.height) * 800,
    };
  };

  const bedAt = (x, y) => ui.layout.beds.findIndex((r) => inRect(x, y, r));

  function clickBed(i) {
    const bed = g.beds[i];
    if (!bed.unlocked) {
      if (g.unlockBed(i)) { sfx.buy(); fx.pop(i, `New bed! -${UPGRADES.bed.price}c`, '#ffd94d'); }
      else sfx.error();
      return;
    }
    if (g.isMature(bed)) {           // any tool harvests a ripe crop
      const v = g.harvest(i);
      if (v > 0) { sfx.harvest(); fx.pop(i, `+${v}c in basket`, '#ffe98a'); fx.sparkle(i); }
      return;
    }
    if (ui.tool === 'plant') {
      if (bed.crop) { sfx.error(); return; }
      if (g.plant(i, ui.seed)) { sfx.plant(); fx.pop(i, 'Planted', '#bfe3a8'); }
      else sfx.error();
    } else if (ui.tool === 'water') {
      if (g.water(i)) { sfx.water(); fx.pour(i); }
      else sfx.error();
    } else if (ui.tool === 'harvest') {
      sfx.error();
      g.say('Nothing ripe there yet — mature crops glow gold.');
    } else if (ui.tool === 'hoe') {
      if (g.clear(i)) { sfx.plant(); fx.pop(i, 'Cleared', '#d8cfc0'); }
    }
  }

  function click(x, y) {
    const L = ui.layout;
    if (g.yearDone) { g.yearDone = false; return; }
    for (const t of TOOLS) if (inRect(x, y, L.tools[t.id])) { ui.tool = t.id; sfx.buy(); return; }
    for (const c of CROP_ORDER) {
      const s = L.seeds[c];
      if (inRect(x, y, s.buy)) { if (g.buySeed(c)) sfx.coin(); else sfx.error(); return; }
      if (inRect(x, y, s.row)) { ui.seed = c; ui.tool = 'plant'; sfx.buy(); return; }
    }
    if (inRect(x, y, L.sell)) { const v = g.sellAll(); if (v > 0) { sfx.coin(); } else sfx.error(); return; }
    for (const id of ['bed', 'bigcan', 'fertilizer', 'sprinkler']) {
      if (inRect(x, y, L.upgrades[id])) { if (g.buyUpgrade(id)) sfx.buy(); else sfx.error(); return; }
    }
    if (inRect(x, y, L.well)) { if (g.refillCan()) sfx.water(); return; }
    if (inRect(x, y, L.endDay)) { fx.endDay(); return; }
    const i = bedAt(x, y);
    if (i >= 0) clickBed(i);
  }

  canvas.addEventListener('pointermove', (e) => {
    const p = toGame(e);
    ui.mouse.x = p.x; ui.mouse.y = p.y;
    ui.hoverBed = bedAt(p.x, p.y);
    ui.pouring = ui.mouse.down && ui.tool === 'water' && ui.hoverBed >= 0 && g.beds[ui.hoverBed]?.unlocked;
  });
  canvas.addEventListener('pointerdown', (e) => {
    const p = toGame(e);
    ui.mouse.x = p.x; ui.mouse.y = p.y; ui.mouse.down = true;
    click(p.x, p.y);
    ui.pouring = ui.tool === 'water' && bedAt(p.x, p.y) >= 0;
  });
  window.addEventListener('pointerup', () => { ui.mouse.down = false; ui.pouring = false; });

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    const tool = TOOLS.find((t) => t.key === k);
    if (tool) { ui.tool = tool.id; return; }
    if (k === 'q' || k === 'e') {
      const i = CROP_ORDER.indexOf(ui.seed);
      ui.seed = CROP_ORDER[(i + (k === 'e' ? 1 : CROP_ORDER.length - 1)) % CROP_ORDER.length];
      ui.tool = 'plant';
    } else if (k === 'r') { if (g.refillCan()) sfx.water(); }
    else if (k === 's') { if (g.sellAll() > 0) sfx.coin(); }
    else if (k === 'n' || k === 'enter') fx.endDay();
    else if (k === 'm') sfx.toggleMute();
  });
}
