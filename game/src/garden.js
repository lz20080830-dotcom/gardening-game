// Petalbrook Garden — the garden itself: beds, soil, crops, days, weather,
// market and money. No drawing and no DOM here; render.js paints what this
// holds and input.js calls the verbs (plant, water, harvest, endDay...).

import {
  BED_COUNT, CAN_BIG, CAN_SMALL, CROPS, CROP_ORDER, DAYS_PER_SEASON,
  GOAL_BONUS_RATE, SEASON_GOALS, SEASONS, START_BEDS, START_COINS,
  START_SEEDS, UPGRADES, WATER_GAIN, WATER_PER_USE, WEATHERS,
} from './config.js';
import { makeRng } from './random.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export class Garden {
  constructor(seed = 1) {
    this.rng = makeRng(seed);
    this.coins = START_COINS;
    this.day = 1;                       // 1-based, runs across seasons
    this.weather = 'sunny';             // today's weather id
    this.forecast = this.rollWeather(); // tomorrow's, shown on the calendar
    this.prices = {};                   // today's market multiplier per crop
    this.rollPrices();
    this.beds = [];
    for (let i = 0; i < BED_COUNT; i++) {
      this.beds.push({
        unlocked: i < START_BEDS,
        crop: null,        // { type, progress, regrown } once planted
        moisture: 45,      // 0..100, carries between days
        wateredToday: false,
      });
    }
    this.seeds = { ...START_SEEDS };
    this.basket = {};                   // harvested produce waiting to sell
    for (const c of CROP_ORDER) this.basket[c] = 0;
    this.can = CAN_SMALL;               // water left in the can
    this.upgrades = { bigcan: false, fertilizer: false, sprinkler: false };
    this.seasonEarned = 0;              // coins earned inside this season
    this.lifetimeEarned = 0;
    this.harvestCount = 0;
    this.yearDone = false;
    this.log = ['Welcome to Petalbrook. The radishes believe in you.'];
  }

  // ---- calendar -----------------------------------------------------------
  get seasonIndex() { return Math.floor((this.day - 1) / DAYS_PER_SEASON) % SEASONS.length; }
  get season() { return SEASONS[this.seasonIndex]; }
  get dayInSeason() { return ((this.day - 1) % DAYS_PER_SEASON) + 1; }
  get year() { return Math.floor((this.day - 1) / (DAYS_PER_SEASON * SEASONS.length)) + 1; }
  get seasonGoal() { return SEASON_GOALS[this.seasonIndex]; }
  get canCapacity() { return this.upgrades.bigcan ? CAN_BIG : CAN_SMALL; }

  rollWeather() {
    const r = this.rng();
    const rainP = this.season.rain;
    if (r < rainP) return 'rainy';
    if (r < rainP + 0.32) return 'cloudy';
    return 'sunny';
  }

  rollPrices() {
    for (const c of CROP_ORDER) this.prices[c] = 0.85 + this.rng() * 0.4;
  }

  // ---- prices ---------------------------------------------------------------
  // What one fruit of `type` sells for today: market swing, x1.5 in its
  // favourite season, +25% beside a mature sunflower (its bees help).
  priceOf(type, bedIndex = -1) {
    const crop = CROPS[type];
    let p = crop.sell * this.prices[type];
    if (this.season.id === crop.fav) p *= 1.5;
    if (bedIndex >= 0 && this.hasBeeNeighbour(bedIndex)) p *= 1.25;
    return Math.max(1, Math.round(p));
  }

  hasBeeNeighbour(bedIndex) {
    const col = bedIndex % 5;
    for (const d of [-1, 1, -5, 5]) {
      const j = bedIndex + d;
      if (j < 0 || j >= BED_COUNT) continue;
      if (d === -1 && col === 0) continue;
      if (d === 1 && col === 4) continue;
      const b = this.beds[j];
      if (b.crop && b.crop.type === 'sunflower' && this.stageOf(b) === 3) return true;
    }
    return false;
  }

  // Growth stage 0..3: seed, sprout, growing, mature.
  stageOf(bed) {
    if (!bed.crop) return -1;
    const need = CROPS[bed.crop.type].grow;
    return Math.min(3, Math.floor((bed.crop.progress / need) * 3 + 0.0001));
  }
  isMature(bed) { return !!bed.crop && bed.crop.progress >= CROPS[bed.crop.type].grow; }
  isWilted(bed) { return !!bed.crop && bed.moisture < 15; }

  // ---- verbs ------------------------------------------------------------------
  say(text) { this.log.push(text); if (this.log.length > 4) this.log.shift(); }

  plant(i, type) {
    const bed = this.beds[i];
    if (!bed || !bed.unlocked || bed.crop) return false;
    if (this.seeds[type] <= 0) {
      // An empty pouch buys one seed on the spot when the coins allow.
      if (this.coins < CROPS[type].seed) { this.say(`No ${CROPS[type].name} seeds and not enough coins.`); return false; }
      this.coins -= CROPS[type].seed;
      this.say(`Bought a ${CROPS[type].name} seed as you planted it.`);
    } else {
      this.seeds[type]--;
    }
    bed.crop = { type, progress: 0, regrown: false };
    return true;
  }

  water(i) {
    const bed = this.beds[i];
    if (!bed || !bed.unlocked) return false;
    if (this.can < WATER_PER_USE) { this.say('The can is empty. Click the well to refill.'); return false; }
    this.can -= WATER_PER_USE;
    bed.moisture = clamp(bed.moisture + WATER_GAIN, 0, 100);
    bed.wateredToday = true;
    return true;
  }

  refillCan() {
    if (this.can >= this.canCapacity) return false;
    this.can = this.canCapacity;
    this.say('Can filled at the well.');
    return true;
  }

  // Returns the coins the fruit will fetch, or 0 when nothing was ripe.
  harvest(i) {
    const bed = this.beds[i];
    if (!bed || !this.isMature(bed)) return 0;
    const type = bed.crop.type;
    const value = this.priceOf(type, i);
    this.basket[type]++;
    this.harvestCount++;
    if (CROPS[type].special === 'regrow' && !bed.crop.regrown) {
      bed.crop = { type, progress: CROPS[type].grow / 2, regrown: true };
      this.say('The tomato plant stays in and fruits again.');
    } else {
      bed.crop = null;
    }
    return value; // paid when the basket is sold; value shown as a popup here
  }

  clear(i) {
    const bed = this.beds[i];
    if (!bed || !bed.crop) return false;
    bed.crop = null;
    return true;
  }

  buySeed(type) {
    const cost = CROPS[type].seed;
    if (this.coins < cost) { this.say(`A ${CROPS[type].name} seed costs ${cost} coins.`); return false; }
    this.coins -= cost;
    this.seeds[type]++;
    return true;
  }

  // Clear one specific overgrown bed (clicking that bed), at the bed price.
  unlockBed(i) {
    const bed = this.beds[i];
    if (!bed || bed.unlocked) return false;
    if (this.coins < UPGRADES.bed.price) { this.say(`Clearing a bed costs ${UPGRADES.bed.price} coins.`); return false; }
    this.coins -= UPGRADES.bed.price;
    bed.unlocked = true;
    this.say('A fresh bed is dug and ready.');
    return true;
  }

  buyUpgrade(id) {
    if (id === 'bed') {
      const bed = this.beds.find((b) => !b.unlocked);
      if (!bed) { this.say('Every bed is open already.'); return false; }
      if (this.coins < UPGRADES.bed.price) { this.say(`A new bed costs ${UPGRADES.bed.price} coins.`); return false; }
      this.coins -= UPGRADES.bed.price;
      bed.unlocked = true;
      this.say('A fresh bed is dug and ready.');
      return true;
    }
    if (this.upgrades[id]) return false;
    if (this.coins < UPGRADES[id].price) { this.say(`${UPGRADES[id].name} costs ${UPGRADES[id].price} coins.`); return false; }
    this.coins -= UPGRADES[id].price;
    this.upgrades[id] = true;
    if (id === 'bigcan') this.can = this.canCapacity;
    this.say(`${UPGRADES[id].name} is yours.`);
    return true;
  }

  basketValue() {
    let total = 0;
    for (const c of CROP_ORDER) total += this.basket[c] * this.priceOf(c);
    return total;
  }

  sellAll() {
    const total = this.basketValue();
    if (total <= 0) return 0;
    for (const c of CROP_ORDER) this.basket[c] = 0;
    this.coins += total;
    this.seasonEarned += total;
    this.lifetimeEarned += total;
    this.say(`Sold the basket for ${total} coins.`);
    return total;
  }

  // ---- the day turns ---------------------------------------------------------
  // Advances one day: crops drink and grow, soil dries or is rained on, the
  // sprinkler does its dawn round, weather and market roll on, and a season
  // that ends pays its goal bonus. Returns short event strings for popups.
  endDay() {
    const events = [];
    const w = WEATHERS[this.weather];
    const winter = this.season.id === 'winter';
    for (const bed of this.beds) {
      if (!bed.unlocked) continue;
      if (bed.crop) {
        const crop = CROPS[bed.crop.type];
        const drank = bed.wateredToday || bed.moisture >= crop.thirst * 0.55;
        if (drank && bed.moisture >= 15) {
          let gain = 1;
          if (winter && bed.crop.type !== 'carrot') gain = 0.5;   // frost slows all but carrots
          if (this.upgrades.fertilizer) gain *= 1.25;
          bed.crop.progress = Math.min(crop.grow, bed.crop.progress + gain);
        }
        bed.moisture = clamp(bed.moisture - Math.round(crop.thirst * 0.45), 0, 100);
      }
      bed.moisture = clamp(bed.moisture - w.drying + w.wet, 0, 100);
      bed.wateredToday = false;
    }
    if (this.upgrades.sprinkler) {
      const planted = this.beds
        .map((b, i) => ({ b, i }))
        .filter(({ b }) => b.unlocked && b.crop)
        .sort((a, z) => a.b.moisture - z.b.moisture)
        .slice(0, 3);
      for (const { b } of planted) b.moisture = clamp(b.moisture + 40, 0, 100);
      if (planted.length) events.push('sprinkler');
    }
    const wasLastDay = this.dayInSeason === DAYS_PER_SEASON;
    this.day++;
    this.weather = this.forecast;
    this.forecast = this.rollWeather();
    this.rollPrices();
    if (wasLastDay) {
      if (this.seasonEarned >= this.seasonGoal) {
        const bonus = Math.round(this.seasonGoal * GOAL_BONUS_RATE);
        this.coins += bonus;
        events.push(`goal:+${bonus}`);
        this.say(`Season goal met! The village fair pays a ${bonus} coin bonus.`);
      } else {
        this.say(`Season over: ${this.seasonEarned} of ${this.seasonGoal} coins earned, no bonus.`);
      }
      this.seasonEarned = 0;
      if (this.seasonIndex === 0 && this.day > 1) this.yearDone = true; // wrapped into a new spring
    }
    return events;
  }
}
