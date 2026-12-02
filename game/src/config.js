// Petalbrook Garden — data tables: seasons, weather, crops, tools, upgrades.
// Everything the rules of the garden need lives here; the logic in garden.js
// reads these numbers and never hard-codes its own.

export const DAYS_PER_SEASON = 8;
export const DAY_SECONDS = 75; // one in-game day of real time before dusk

export const SEASONS = [
  { id: 'spring', name: 'Spring', sky: ['#7ec3ea', '#d6f0f4'], grass: '#7ab648', soilTint: '#8a5a36', rain: 0.30 },
  { id: 'summer', name: 'Summer', sky: ['#5fb2ec', '#d9f4e2'], grass: '#69a843', soilTint: '#96633a', rain: 0.18 },
  { id: 'autumn', name: 'Autumn', sky: ['#e0a869', '#f6e2bd'], grass: '#a39a4b', soilTint: '#7d4f2e', rain: 0.30 },
  { id: 'winter', name: 'Winter', sky: ['#aec3d6', '#eef3f6'], grass: '#c3cfc0', soilTint: '#6e5138', rain: 0.22 },
];

// drying: moisture a bed loses on such a day; wet: moisture rain adds.
export const WEATHERS = {
  sunny:  { name: 'Sunny',  glyph: 'sun',    drying: 34, wet: 0 },
  cloudy: { name: 'Cloudy', glyph: 'cloud',  drying: 22, wet: 0 },
  rainy:  { name: 'Rainy',  glyph: 'rain',   drying: 6,  wet: 42 },
};

// grow: days of watered growth to mature. fav: season that pays x1.5.
// special: 'regrow' fruits twice, 'bees' lifts neighbouring harvest prices.
export const CROPS = {
  radish:    { name: 'Ruby Radish',  seed: 4,  grow: 2, sell: 11, fav: 'spring', thirst: 40, body: '#e5486c', leaf: '#3f9e4d' },
  carrot:    { name: 'Amber Carrot', seed: 7,  grow: 3, sell: 20, fav: 'autumn', thirst: 46, body: '#ef7d1a', leaf: '#4da34f' },
  sunflower: { name: 'Sunflower',    seed: 10, grow: 4, sell: 30, fav: 'summer', thirst: 52, body: '#f6b81e', leaf: '#4c9a45', special: 'bees' },
  tomato:    { name: 'Sun Tomato',   seed: 12, grow: 4, sell: 34, fav: 'summer', thirst: 55, body: '#e23b2e', leaf: '#3c8f46', special: 'regrow' },
  pumpkin:   { name: 'Giant Pumpkin',seed: 20, grow: 6, sell: 78, fav: 'autumn', thirst: 58, body: '#ef8f1f', leaf: '#4b9440' },
};
export const CROP_ORDER = ['radish', 'carrot', 'sunflower', 'tomato', 'pumpkin'];

export const TOOLS = [
  { id: 'plant',   name: 'Plant',   key: '1' },
  { id: 'water',   name: 'Water',   key: '2' },
  { id: 'harvest', name: 'Harvest', key: '3' },
  { id: 'hoe',     name: 'Clear',   key: '4' },
];

export const UPGRADES = {
  bed:       { name: 'New Bed',      price: 25,  blurb: 'Open one more bed for planting.' },
  bigcan:    { name: 'Big Can',      price: 60,  blurb: 'The watering can holds 160 instead of 100.' },
  fertilizer:{ name: 'Fertilizer',   price: 80,  blurb: 'Watered crops grow a quarter faster.' },
  sprinkler: { name: 'Sprinkler',    price: 150, blurb: 'Each dawn it waters your three driest crops.' },
};

// Coins to earn inside one season to win its bonus at the season's end.
export const SEASON_GOALS = [120, 180, 260, 200];
export const GOAL_BONUS_RATE = 0.25;

export const START_COINS = 40;
export const START_SEEDS = { radish: 3, carrot: 2, sunflower: 0, tomato: 0, pumpkin: 0 };
export const BED_COUNT = 20;      // 5 x 4 beds
export const BED_COLS = 5;
export const START_BEDS = 12;     // the rest are bought one by one
export const CAN_SMALL = 100;
export const CAN_BIG = 160;
export const WATER_PER_USE = 20;  // can water spent per bed watered
export const WATER_GAIN = 55;     // moisture a watering adds
