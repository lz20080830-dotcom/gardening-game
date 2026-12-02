// Petalbrook Garden — staged scenes for the maker's screenshots.
// Open the game with ?shot=cover (or plant / harvest / rain) and it builds
// that moment and holds it: the day clock stops, the tools stay where the
// scene puts them, and a browser screenshot is a real render of the game.

import { CROPS } from './config.js';

function setBed(g, i, type, progress, moisture, regrown = false) {
  const bed = g.beds[i];
  bed.unlocked = true;
  bed.moisture = moisture;
  bed.crop = type ? { type, progress, regrown } : null;
}
const mature = (type) => CROPS[type].grow;
const growing = (type) => CROPS[type].grow * 0.8;   // stage 2
const sprout = (type) => CROPS[type].grow * 0.4;    // stage 1

export function applyShot(g, ui, name) {
  ui.shotMode = true;
  if (name === 'cover') {
    g.day = 11; // Summer, day 3
    g.weather = 'sunny'; g.forecast = 'rainy';
    g.coins = 86; g.can = 60;
    g.seasonEarned = 74;
    setBed(g, 0, 'radish', mature('radish'), 62);
    setBed(g, 1, 'tomato', growing('tomato'), 58);
    setBed(g, 2, 'sunflower', mature('sunflower'), 66);
    setBed(g, 3, 'carrot', sprout('carrot'), 48);
    setBed(g, 4, null, 0, 30);
    setBed(g, 5, 'tomato', mature('tomato'), 70, true);
    setBed(g, 6, 'radish', growing('radish'), 52);
    setBed(g, 7, 'pumpkin', growing('pumpkin'), 44);
    setBed(g, 8, 'sunflower', sprout('sunflower'), 57);
    setBed(g, 9, 'carrot', mature('carrot'), 63);
    setBed(g, 10, 'radish', 0, 72);
    setBed(g, 11, null, 0, 25);
    g.seeds = { radish: 2, carrot: 3, sunflower: 1, tomato: 1, pumpkin: 0 };
    g.basket = { radish: 3, carrot: 0, sunflower: 0, tomato: 2, pumpkin: 0 };
    ui.tool = 'water';
    const r = ui.layout.beds[1];
    ui.mouse.x = r.x + r.w / 2 - 12; ui.mouse.y = r.y + 54;
    ui.hoverBed = 1; ui.pouring = true; ui.noTooltip = true;
    g.say('The tomatoes are thirsty — good thing the can is in hand.');
  } else if (name === 'plant') {
    g.day = 2; // Spring, day 2
    g.weather = 'cloudy'; g.forecast = 'rainy';
    g.coins = 34; g.can = 100;
    setBed(g, 0, 'radish', sprout('radish'), 66);
    setBed(g, 1, 'radish', 0, 74);
    setBed(g, 2, 'carrot', 0, 70);
    setBed(g, 3, null, 0, 55);
    setBed(g, 5, 'radish', mature('radish'), 58);
    setBed(g, 6, 'carrot', sprout('carrot'), 61);
    g.seeds = { radish: 2, carrot: 4, sunflower: 1, tomato: 0, pumpkin: 0 };
    ui.tool = 'plant'; ui.seed = 'carrot';
    const r = ui.layout.beds[3];
    ui.mouse.x = r.x + r.w / 2; ui.mouse.y = r.y + 40;
    ui.hoverBed = 3;
    g.say('Spring planting: carrots in the soft soil, rain tomorrow.');
  } else if (name === 'harvest') {
    g.day = 22; // Autumn, day 6
    g.weather = 'sunny'; g.forecast = 'cloudy';
    g.coins = 246; g.can = 80;
    g.seasonEarned = 231;
    g.upgrades.fertilizer = true;
    for (let i = 12; i < 16; i++) g.beds[i].unlocked = true;
    setBed(g, 0, 'pumpkin', mature('pumpkin'), 60);
    setBed(g, 1, 'carrot', mature('carrot'), 55);
    setBed(g, 2, 'pumpkin', growing('pumpkin'), 47);
    setBed(g, 3, 'tomato', mature('tomato'), 64, true);
    setBed(g, 5, 'pumpkin', mature('pumpkin'), 68);
    setBed(g, 6, 'carrot', sprout('carrot'), 40);
    setBed(g, 7, 'sunflower', mature('sunflower'), 59);
    setBed(g, 10, 'carrot', mature('carrot'), 62);
    setBed(g, 12, 'pumpkin', mature('pumpkin'), 66);
    setBed(g, 13, 'radish', growing('radish'), 50);
    g.seeds = { radish: 1, carrot: 2, sunflower: 0, tomato: 1, pumpkin: 1 };
    g.basket = { radish: 0, carrot: 4, sunflower: 1, tomato: 1, pumpkin: 2 };
    ui.tool = 'harvest';
    const r = ui.layout.beds[0];
    ui.mouse.x = r.x + r.w / 2; ui.mouse.y = r.y + 34;
    ui.hoverBed = 0;
    ui.popups.push({ x: r.x + r.w / 2, y: r.y + 36, text: `+${g.priceOf('pumpkin', 0)}c!`, color: '#ffe98a', age: 0.15 });
    const r2 = ui.layout.beds[12];
    ui.popups.push({ x: r2.x + r2.w / 2, y: r2.y + 36, text: `+${g.priceOf('pumpkin', 12)}c`, color: '#ffe98a', age: 0.5 });
    g.say('Pumpkin day! The basket is heavy and the fair is close.');
  } else if (name === 'rain') {
    g.day = 13; // Summer, day 5
    g.weather = 'rainy'; g.forecast = 'sunny';
    g.coins = 132; g.can = 100;
    g.upgrades.sprinkler = true;
    setBed(g, 0, 'tomato', growing('tomato'), 92);
    setBed(g, 1, 'sunflower', growing('sunflower'), 88);
    setBed(g, 2, 'radish', mature('radish'), 95);
    setBed(g, 3, 'carrot', growing('carrot'), 85);
    setBed(g, 5, 'tomato', sprout('tomato'), 90);
    setBed(g, 6, 'pumpkin', sprout('pumpkin'), 83);
    setBed(g, 7, 'carrot', mature('carrot'), 94);
    setBed(g, 8, null, 0, 97);
    g.seeds = { radish: 3, carrot: 2, sunflower: 2, tomato: 2, pumpkin: 1 };
    g.basket = { radish: 1, carrot: 2, sunflower: 0, tomato: 0, pumpkin: 0 };
    ui.tool = 'harvest';
    const r = ui.layout.beds[2];
    ui.mouse.x = r.x + r.w / 2; ui.mouse.y = r.y + 30;
    ui.hoverBed = 2;
    g.say('Rain all day: every bed drinks free, the soil remembers it tomorrow.');
  }
}
