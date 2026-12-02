// Petalbrook Garden — every pixel the player sees. Canvas 2D, flat
// hand-drawn shapes, no images: soil beds whose colour follows moisture,
// each crop drawn at its growth stage, the tool you hold drawn at your
// cursor (the watering can, mid-pour, included), and the HUD: season
// calendar up top, seed pouch left, harvest basket and upgrades right.

import { BED_COLS, CROPS, CROP_ORDER, DAYS_PER_SEASON, SEASONS, TOOLS, UPGRADES, WEATHERS } from './config.js';

export const VIEW = { w: 1280, h: 800 };

const INK = '#3d2b1f';
const PANEL = '#fdf6e0';
const PANEL_EDGE = '#8a6d3b';

// ---- layout: one place computes every clickable/drawn rectangle -----------
export function computeLayout() {
  const beds = [];
  const gx = 184, gy = 148, bw = 170, bh = 138, gapY = 12;
  const gapsX = [15, 16, 15, 16];
  for (let r = 0; r < 4; r++) {
    let x = gx;
    for (let c = 0; c < BED_COLS; c++) {
      beds.push({ x, y: gy + r * (bh + gapY), w: bw, h: bh });
      x += bw + (gapsX[c] ?? 15);
    }
  }
  const tools = {};
  TOOLS.forEach((t, i) => { tools[t.id] = { x: 10, y: 128 + i * 58, w: 156, h: 50 }; });
  const seeds = {};
  CROP_ORDER.forEach((c, i) => {
    const y = 396 + i * 66;
    seeds[c] = { row: { x: 10, y, w: 156, h: 60 }, buy: { x: 118, y: y + 30, w: 44, h: 26 } };
  });
  const basket = {};
  CROP_ORDER.forEach((c, i) => { basket[c] = { x: 1114, y: 132 + i * 40, w: 156, h: 36 }; });
  const upgrades = {};
  ['bed', 'bigcan', 'fertilizer', 'sprinkler'].forEach((id, i) => {
    upgrades[id] = { x: 1114, y: 452 + i * 74, w: 156, h: 68 };
  });
  return {
    beds, tools, seeds, basket, upgrades,
    sell: { x: 1114, y: 340, w: 156, h: 44 },
    well: { x: 10, y: 736, w: 156, h: 54 },
    endDay: { x: 890, y: 744, w: 200, h: 44 },
  };
}

// ---- small drawing helpers ---------------------------------------------------
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PANEL; rr(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = PANEL_EDGE; ctx.lineWidth = 2; rr(ctx, x, y, w, h, 10); ctx.stroke();
}
function text(ctx, s, x, y, size, color = INK, align = 'left', bold = false) {
  ctx.fillStyle = color;
  ctx.font = `${bold ? '700 ' : ''}${size}px system-ui, 'Segoe UI', sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}
function lerpColor(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(',')})`;
}
export function inRect(x, y, r) { return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; }

function drawWeatherGlyph(ctx, kind, x, y, s) {
  ctx.save(); ctx.translate(x, y);
  if (kind === 'sun') {
    ctx.strokeStyle = '#e8a812'; ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * s * 0.75, Math.sin(a) * s * 0.75);
      ctx.lineTo(Math.cos(a) * s, Math.sin(a) * s);
      ctx.stroke();
    }
    ctx.fillStyle = '#f7c948'; ctx.beginPath(); ctx.arc(0, 0, s * 0.55, 0, 7); ctx.fill();
  } else {
    ctx.fillStyle = '#eef3f6';
    ctx.beginPath();
    ctx.arc(-s * 0.3, s * 0.1, s * 0.45, 0, 7); ctx.arc(s * 0.25, -s * 0.1, s * 0.55, 0, 7); ctx.arc(s * 0.35, s * 0.2, s * 0.4, 0, 7);
    ctx.fill();
    ctx.strokeStyle = '#9db6c4'; ctx.lineWidth = 1.5; ctx.stroke();
    if (kind === 'rain') {
      ctx.strokeStyle = '#4a90c2'; ctx.lineWidth = 2;
      for (const dx of [-0.4, 0, 0.4]) {
        ctx.beginPath(); ctx.moveTo(dx * s, s * 0.55); ctx.lineTo(dx * s - s * 0.15, s * 0.95); ctx.stroke();
      }
    }
  }
  ctx.restore();
}

function drawCoin(ctx, x, y, s) {
  ctx.fillStyle = '#f2b01e'; ctx.beginPath(); ctx.arc(x, y, s, 0, 7); ctx.fill();
  ctx.strokeStyle = '#c07f0a'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = '#c07f0a'; ctx.font = `700 ${s}px system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('c', x, y + 1);
}

// ---- crops -------------------------------------------------------------------
// One crop, drawn from the bed's ground line up. Stage 0 seed, 1 sprout,
// 2 growing, 3 mature. `wilt` greys and droops the leaves.
function drawCrop(ctx, type, stage, cx, groundY, t, wilt) {
  const crop = CROPS[type];
  const leaf = wilt ? '#7a8a5a' : crop.leaf;
  const sway = Math.sin(t * 1.4 + cx) * (stage >= 2 ? 2 : 0.7);
  ctx.save(); ctx.translate(cx, groundY);
  // Crops are drawn big: a bed should read as full of plant, not a token.
  const S = type === 'sunflower' ? 1.35 : type === 'pumpkin' ? 1.5 : 1.65;
  ctx.scale(S, S);
  const leafPair = (y, len, ang) => {
    ctx.strokeStyle = leaf; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(0, y);
      ctx.quadraticCurveTo(s * len * 0.6, y - len * 0.5 + (wilt ? 4 : 0), s * len, y - len * ang + (wilt ? 7 : 0));
      ctx.stroke();
    }
  };
  if (stage === 0) {
    ctx.fillStyle = '#5d4028';
    for (const dx of [-16, 0, 16]) { ctx.beginPath(); ctx.ellipse(dx, -2, 4, 2.5, 0, 0, 7); ctx.fill(); }
    ctx.strokeStyle = leaf; ctx.lineWidth = 2;
    for (const dx of [-16, 0, 16]) { ctx.beginPath(); ctx.moveTo(dx, -3); ctx.lineTo(dx + sway * 0.3, -9); ctx.stroke(); }
  } else if (stage === 1) {
    ctx.strokeStyle = leaf; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(sway * 0.4, -16); ctx.stroke();
    leafPair(-14, 13, 0.9);
  } else if (type === 'sunflower') {
    const h = stage === 2 ? 52 : 84;
    ctx.strokeStyle = leaf; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(sway, -h * 0.5, sway * 1.6, -h); ctx.stroke();
    leafPair(-h * 0.45, 16, 0.8); leafPair(-h * 0.7, 13, 0.8);
    const hx = sway * 1.6, hy = -h - 6;
    if (stage === 2) {
      // a closed bud with the first yellow petal tips showing
      ctx.fillStyle = '#f6b81e';
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        ctx.beginPath(); ctx.ellipse(hx + Math.cos(a) * 8, hy + Math.sin(a) * 8, 4.5, 2.6, a, 0, 7); ctx.fill();
      }
      ctx.fillStyle = '#8fae3f'; ctx.beginPath(); ctx.arc(hx, hy, 9, 0, 7); ctx.fill();
    } else {
      ctx.fillStyle = '#f6b81e';
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        ctx.beginPath(); ctx.ellipse(hx + Math.cos(a) * 13, hy + Math.sin(a) * 13, 7, 4, a, 0, 7); ctx.fill();
      }
      ctx.fillStyle = '#6d4c1e'; ctx.beginPath(); ctx.arc(hx, hy, 10, 0, 7); ctx.fill();
    }
  } else if (type === 'pumpkin') {
    ctx.strokeStyle = leaf; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-38, -2); ctx.quadraticCurveTo(0, -12, 38, -3); ctx.stroke();
    ctx.fillStyle = leaf;
    for (const [lx, ly, s] of [[-26, -8, 11], [0, -12, 13], [27, -7, 10]]) {
      ctx.beginPath(); ctx.ellipse(lx, ly, s, s * 0.55, 0.3, 0, 7); ctx.fill();
    }
    if (stage === 2) {
      ctx.fillStyle = '#7fae4c'; ctx.beginPath(); ctx.ellipse(8, -10, 13, 10, 0, 0, 7); ctx.fill();
    } else if (stage === 3) {
      ctx.fillStyle = crop.body; ctx.beginPath(); ctx.ellipse(6, -16, 30, 21, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = '#cf7312'; ctx.lineWidth = 2;
      for (const dx of [-14, 0, 14]) { ctx.beginPath(); ctx.ellipse(6 + dx * 0.6, -16, Math.abs(dx) + 6, 20, 0, 0, 7); ctx.stroke(); }
      ctx.strokeStyle = '#5d7a2e'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(6, -36); ctx.lineTo(9, -43); ctx.stroke();
      ctx.fillStyle = crop.body; ctx.beginPath(); ctx.ellipse(-30, -9, 13, 9, 0, 0, 7); ctx.fill();
    }
  } else if (type === 'tomato') {
    ctx.strokeStyle = '#7a5a34'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-20, 0); ctx.lineTo(-20, -58); ctx.moveTo(20, 0); ctx.lineTo(20, -58); ctx.moveTo(-20, -44); ctx.lineTo(20, -44); ctx.stroke();
    ctx.fillStyle = leaf;
    const h = stage === 2 ? 40 : 56;
    for (const [lx, ly] of [[-14, -h * 0.5], [10, -h * 0.7], [0, -h], [-4, -h * 0.3], [16, -h * 0.35]]) {
      ctx.beginPath(); ctx.ellipse(lx + sway * 0.4, ly, 11, 6, 0.4, 0, 7); ctx.fill();
    }
    const fruit = stage === 2 ? '#8fbf4d' : crop.body;
    if (stage >= 2) {
      ctx.fillStyle = fruit;
      for (const [fx, fy] of [[-12, -26], [8, -38], [14, -16], [-2, -48]]) { ctx.beginPath(); ctx.arc(fx, fy, 6.5, 0, 7); ctx.fill(); }
    }
  } else if (type === 'radish') {
    leafPair(-4, 17, 1.1); leafPair(-8, 13, 1.2);
    if (stage >= 2) {
      ctx.fillStyle = crop.body;
      ctx.beginPath(); ctx.ellipse(0, -3, stage === 3 ? 13 : 8, stage === 3 ? 10 : 6, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#f6d7de'; ctx.beginPath(); ctx.ellipse(-3, -6, 4, 3, 0, 0, 7); ctx.fill();
    }
  } else if (type === 'carrot') {
    ctx.strokeStyle = leaf; ctx.lineWidth = 2.5;
    for (const dx of [-10, 0, 10]) {
      ctx.beginPath(); ctx.moveTo(dx, -2);
      ctx.quadraticCurveTo(dx + sway, -20, dx * 1.7 + sway, -30 - Math.abs(dx)); ctx.stroke();
    }
    if (stage === 3) {
      ctx.fillStyle = crop.body;
      for (const dx of [-14, 0, 14]) { ctx.beginPath(); ctx.ellipse(dx, -3, 9.5, 6, 0, 0, 7); ctx.fill(); }
      ctx.fillStyle = '#f6a95c';
      for (const dx of [-14, 0, 14]) { ctx.beginPath(); ctx.ellipse(dx - 2, -5, 3.5, 2.2, 0, 0, 7); ctx.fill(); }
    }
  }
  ctx.restore();
}

// ---- the thing in your hand ---------------------------------------------------
function drawHandTool(ctx, ui, g) {
  const { x, y } = ui.mouse;
  ctx.save(); ctx.translate(x, y);
  // a soft glove blob behind the tool
  ctx.fillStyle = '#f2c894';
  ctx.beginPath(); ctx.arc(2, 8, 10, 0, 7); ctx.fill();
  if (ui.tool === 'water') {
    ctx.rotate(ui.pouring ? -0.5 : -0.12);
    ctx.fillStyle = '#4a90c2'; rr(ctx, -6, -16, 30, 22, 5); ctx.fill();
    ctx.strokeStyle = '#2f6ea3'; ctx.lineWidth = 2; rr(ctx, -6, -16, 30, 22, 5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(24, -8); ctx.lineTo(38, -2); ctx.lineTo(24, 2); ctx.closePath();
    ctx.fillStyle = '#2f6ea3'; ctx.fill();
    ctx.strokeStyle = '#2f6ea3'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(2, -18, 8, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = '#bfe0f2'; rr(ctx, -2, -12, 10, 5, 2); ctx.fill();
  } else if (ui.tool === 'plant') {
    const crop = CROPS[ui.seed];
    ctx.rotate(-0.15);
    ctx.fillStyle = '#fff4d6'; rr(ctx, -12, -18, 26, 32, 3); ctx.fill();
    ctx.strokeStyle = PANEL_EDGE; ctx.lineWidth = 1.5; rr(ctx, -12, -18, 26, 32, 3); ctx.stroke();
    ctx.fillStyle = crop.body; ctx.beginPath(); ctx.arc(1, -4, 6, 0, 7); ctx.fill();
    ctx.fillStyle = crop.leaf; ctx.beginPath(); ctx.ellipse(1, -12, 3, 6, 0, 0, 7); ctx.fill();
  } else if (ui.tool === 'harvest') {
    ctx.strokeStyle = '#8a5a36'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-14, -6); ctx.lineTo(0, 8); ctx.lineTo(16, -6); ctx.stroke();
    ctx.fillStyle = '#c98d4e';
    ctx.beginPath(); ctx.moveTo(-16, -6); ctx.lineTo(18, -6); ctx.lineTo(12, 12); ctx.lineTo(-10, 12); ctx.closePath(); ctx.fill();
  } else {
    ctx.rotate(0.5);
    ctx.strokeStyle = '#8a5a36'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(0, 4); ctx.stroke();
    ctx.fillStyle = '#9aa3ab';
    ctx.beginPath(); ctx.moveTo(-9, 4); ctx.lineTo(11, 4); ctx.lineTo(6, 14); ctx.lineTo(-4, 14); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

// ---- the whole frame ------------------------------------------------------------
export function drawGame(ctx, g, ui) {
  const L = ui.layout;
  const season = g.season;
  // sky + ground backdrop
  const sky = ctx.createLinearGradient(0, 0, 0, 150);
  sky.addColorStop(0, season.sky[0]); sky.addColorStop(1, season.sky[1]);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.fillStyle = season.grass; ctx.fillRect(176, 96, 928, 704);
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  for (let i = 0; i < 5; i++) ctx.fillRect(176, 200 + i * 130, 928, 34);

  drawTopBar(ctx, g, ui);
  drawGardenSky(ctx, g, ui);
  drawBeds(ctx, g, ui);
  drawPanels(ctx, g, ui);

  // particles (droplets, sparkles, rain)
  for (const p of ui.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    if (p.kind === 'drop') {
      ctx.fillStyle = '#57a8dd';
      ctx.beginPath(); ctx.ellipse(p.x, p.y, 3, 4.8, 0, 0, 7); ctx.fill();
    } else if (p.kind === 'spark') {
      ctx.fillStyle = '#ffd94d';
      ctx.beginPath(); ctx.arc(p.x, p.y, 2.4, 0, 7); ctx.fill();
    } else if (p.kind === 'leaf') {
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.ellipse(p.x, p.y, 5, 3, p.rot, 0, 7); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  if (g.weather === 'rainy') drawRain(ctx, ui.time);

  // floating score popups
  for (const p of ui.popups) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / 1.4);
    text(ctx, p.text, p.x, p.y - p.age * 34, 17, p.color, 'center', true);
  }
  ctx.globalAlpha = 1;

  if (ui.hoverBed >= 0 && !ui.noTooltip) drawTooltip(ctx, g, ui);
  drawHandTool(ctx, ui, g);

  if (ui.splash > 0) {
    ctx.globalAlpha = Math.min(1, ui.splash);
    ctx.fillStyle = 'rgba(38,54,32,0.55)'; ctx.fillRect(176, 96, 928, 704);
    text(ctx, `${season.name} — Day ${g.dayInSeason}`, 640, 400, 44, '#fdf6e0', 'center', true);
    text(ctx, `${WEATHERS[g.weather].name} today · ${WEATHERS[g.forecast].name} tomorrow`, 640, 448, 20, '#fdf6e0', 'center');
    ctx.globalAlpha = 1;
  }
  if (g.yearDone && !ui.shotMode) drawYearEnd(ctx, g, ui);
}

function drawTopBar(ctx, g, ui) {
  ctx.fillStyle = '#2f5d33'; ctx.fillRect(0, 0, VIEW.w, 58);
  ctx.fillStyle = '#26492a'; ctx.fillRect(0, 58, VIEW.w, 38);
  text(ctx, 'Petalbrook Garden', 16, 29, 24, '#fdf6e0', 'left', true);
  // calendar: season, year, day pips with today's weather on the lit pip
  const cx = 400;
  text(ctx, `Year ${g.year} · ${g.season.name}`, cx, 20, 16, '#fdf6e0', 'left', true);
  for (let d = 1; d <= DAYS_PER_SEASON; d++) {
    const x = cx + (d - 1) * 30, y = 42;
    ctx.fillStyle = d < g.dayInSeason ? '#7ab648' : d === g.dayInSeason ? '#f2b01e' : '#57755a';
    ctx.beginPath(); ctx.arc(x + 9, y, 9, 0, 7); ctx.fill();
    if (d === g.dayInSeason) drawWeatherGlyph(ctx, WEATHERS[g.weather].glyph, x + 9, y, 6);
  }
  text(ctx, `Day ${g.dayInSeason}/${DAYS_PER_SEASON}`, cx + 252, 42, 14, '#d8e8d2');
  // forecast + season goal on the sub-bar
  drawWeatherGlyph(ctx, WEATHERS[g.forecast].glyph, 416, 77, 8);
  text(ctx, `Tomorrow: ${WEATHERS[g.forecast].name}`, 430, 77, 14, '#d8e8d2');
  const goalW = 220, gx = 700;
  text(ctx, `Season goal ${g.seasonEarned}/${g.seasonGoal}`, gx, 77, 14, '#d8e8d2');
  ctx.fillStyle = '#57755a'; rr(ctx, gx + 130, 70, goalW, 12, 6); ctx.fill();
  ctx.fillStyle = '#f2b01e'; rr(ctx, gx + 130, 70, goalW * Math.min(1, g.seasonEarned / g.seasonGoal), 12, 6); ctx.fill();
  // coins + can gauge
  drawCoin(ctx, 1152, 29, 10);
  text(ctx, `${g.coins}`, 1168, 29, 22, '#fdf6e0', 'left', true);
  ctx.fillStyle = '#3d2b1f'; rr(ctx, 1152, 66, 112, 16, 8); ctx.fill();
  ctx.fillStyle = '#57a8dd'; rr(ctx, 1154, 68, 108 * (g.can / g.canCapacity), 12, 6); ctx.fill();
  text(ctx, 'can', 1150, 74, 12, '#d8e8d2', 'right');
}

function drawGardenSky(ctx, g, ui) {
  // a fence line and the travelling sun above the beds
  const dayT = ui.shotMode ? 0.45 : ui.dayProgress;
  const sx = 220 + dayT * 840, sy = 128 - Math.sin(dayT * Math.PI) * 22;
  if (g.weather !== 'rainy') drawWeatherGlyph(ctx, 'sun', sx, sy, 13);
  if (g.weather !== 'sunny') {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (const [ox, oy, s] of [[330, 118, 16], [560, 110, 20], [880, 118, 15]]) {
      ctx.beginPath();
      ctx.arc(ox + Math.sin(ui.time * 0.1 + ox) * 4, oy, s * 0.5, 0, 7);
      ctx.arc(ox + s * 0.4, oy - 3, s * 0.62, 0, 7);
      ctx.arc(ox + s * 0.8, oy, s * 0.45, 0, 7);
      ctx.fill();
    }
  }
  ctx.fillStyle = '#8a5a36';
  ctx.fillRect(184, 138, 912, 5);
  for (let x = 196; x < 1096; x += 36) ctx.fillRect(x, 128, 6, 16);
}

function drawBeds(ctx, g, ui) {
  const L = ui.layout;
  g.beds.forEach((bed, i) => {
    const r = L.beds[i];
    ctx.save();
    if (!bed.unlocked) {
      ctx.fillStyle = '#5f7050'; rr(ctx, r.x, r.y, r.w, r.h, 12); ctx.fill();
      ctx.strokeStyle = '#48583d'; ctx.lineWidth = 2; rr(ctx, r.x, r.y, r.w, r.h, 12); ctx.stroke();
      text(ctx, 'Overgrown', r.x + r.w / 2, r.y + 52, 15, '#e6efdc', 'center', true);
      text(ctx, `clear for ${UPGRADES.bed.price}c`, r.x + r.w / 2, r.y + 78, 13, '#cfe0c2', 'center');
      ctx.restore();
      return;
    }
    // bed frame + soil whose colour follows moisture
    ctx.fillStyle = '#7c4f2a'; rr(ctx, r.x, r.y, r.w, r.h, 12); ctx.fill();
    const soil = lerpColor('#a9743f', '#59391f', bed.moisture / 100);
    ctx.fillStyle = soil; rr(ctx, r.x + 7, r.y + 7, r.w - 14, r.h - 14, 9); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    for (let row = 0; row < 3; row++) ctx.fillRect(r.x + 16, r.y + 34 + row * 34, r.w - 32, 5);
    if (ui.hoverBed === i) {
      ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 3; rr(ctx, r.x, r.y, r.w, r.h, 12); ctx.stroke();
    }
    if (bed.crop) {
      const stage = g.stageOf(bed);
      const mature = g.isMature(bed);
      if (mature) {
        const pulse = 0.5 + 0.5 * Math.sin(ui.time * 3 + i);
        ctx.strokeStyle = `rgba(255,217,77,${0.45 + pulse * 0.4})`;
        ctx.lineWidth = 3; rr(ctx, r.x + 4, r.y + 4, r.w - 8, r.h - 8, 10); ctx.stroke();
      }
      drawCrop(ctx, bed.crop.type, stage, r.x + r.w / 2, r.y + r.h - 22, ui.time + i * 0.7, g.isWilted(bed));
      if (g.isWilted(bed)) text(ctx, 'thirsty!', r.x + r.w / 2, r.y + 18, 12, '#ffd9d0', 'center', true);
      else if (mature) text(ctx, 'ready!', r.x + r.w / 2, r.y + 18, 12, '#ffe98a', 'center', true);
    }
    // moisture bar
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; rr(ctx, r.x + 12, r.y + r.h - 13, r.w - 24, 6, 3); ctx.fill();
    ctx.fillStyle = '#57a8dd'; rr(ctx, r.x + 13, r.y + r.h - 12, (r.w - 26) * (bed.moisture / 100), 4, 2); ctx.fill();
    ctx.restore();
  });
}

function drawPanels(ctx, g, ui) {
  const L = ui.layout;
  // tools
  text(ctx, 'Tools', 88, 112, 15, '#fdf6e0', 'center', true);
  for (const t of TOOLS) {
    const r = L.tools[t.id];
    ctx.fillStyle = ui.tool === t.id ? '#ffd94d' : PANEL; rr(ctx, r.x, r.y, r.w, r.h, 9); ctx.fill();
    ctx.strokeStyle = PANEL_EDGE; ctx.lineWidth = 2; rr(ctx, r.x, r.y, r.w, r.h, 9); ctx.stroke();
    text(ctx, `${t.name}`, r.x + 14, r.y + 18, 16, INK, 'left', true);
    text(ctx, `key ${t.key}`, r.x + 14, r.y + 37, 11, '#8a6d3b');
  }
  // seed pouch
  text(ctx, 'Seed Pouch', 88, 380, 15, '#fdf6e0', 'center', true);
  for (const c of CROP_ORDER) {
    const { row, buy } = L.seeds[c];
    const crop = CROPS[c];
    ctx.fillStyle = ui.seed === c ? '#ffe9a8' : PANEL; rr(ctx, row.x, row.y, row.w, row.h, 9); ctx.fill();
    ctx.strokeStyle = PANEL_EDGE; ctx.lineWidth = ui.seed === c ? 3 : 1.5; rr(ctx, row.x, row.y, row.w, row.h, 9); ctx.stroke();
    ctx.fillStyle = crop.body; ctx.beginPath(); ctx.arc(row.x + 18, row.y + 18, 8, 0, 7); ctx.fill();
    ctx.fillStyle = crop.leaf; ctx.beginPath(); ctx.ellipse(row.x + 18, row.y + 8, 3.5, 6, 0, 0, 7); ctx.fill();
    text(ctx, crop.name.replace('Ruby ', '').replace('Amber ', '').replace('Giant ', '').replace('Sun ', ''), row.x + 32, row.y + 18, 14, INK, 'left', true);
    text(ctx, `× ${g.seeds[c]}`, row.x + 32, row.y + 44, 14, INK, 'left', true);
    text(ctx, `${crop.grow}d · sells ${crop.sell}`, row.x + 66, row.y + 44, 11, '#8a6d3b');
    ctx.fillStyle = '#7ab648'; rr(ctx, buy.x, buy.y, buy.w, buy.h, 6); ctx.fill();
    text(ctx, `+${crop.seed}c`, buy.x + buy.w / 2, buy.y + buy.h / 2, 12, '#fff', 'center', true);
  }
  // well
  const w = L.well;
  ctx.fillStyle = '#bfe0f2'; rr(ctx, w.x, w.y, w.w, w.h, 9); ctx.fill();
  ctx.strokeStyle = '#2f6ea3'; ctx.lineWidth = 2; rr(ctx, w.x, w.y, w.w, w.h, 9); ctx.stroke();
  text(ctx, 'Well — refill can', w.x + w.w / 2, w.y + 20, 14, '#20506e', 'center', true);
  text(ctx, 'click or press R', w.x + w.w / 2, w.y + 39, 11, '#20506e', 'center');

  // harvest basket + market
  text(ctx, 'Harvest Basket', 1192, 112, 15, '#fdf6e0', 'center', true);
  for (const c of CROP_ORDER) {
    const r = L.basket[c];
    panel(ctx, r.x, r.y, r.w, r.h);
    ctx.fillStyle = CROPS[c].body; ctx.beginPath(); ctx.arc(r.x + 16, r.y + 18, 7, 0, 7); ctx.fill();
    text(ctx, `× ${g.basket[c]}`, r.x + 30, r.y + 18, 14, INK, 'left', true);
    const fav = g.season.id === CROPS[c].fav;
    text(ctx, `${g.priceOf(c)}c${fav ? ' ★' : ''}`, r.x + r.w - 8, r.y + 18, 13, fav ? '#c07f0a' : INK, 'right', fav);
  }
  const s = L.sell;
  ctx.fillStyle = g.basketValue() > 0 ? '#f2b01e' : '#cbb98d'; rr(ctx, s.x, s.y, s.w, s.h, 9); ctx.fill();
  ctx.strokeStyle = PANEL_EDGE; ctx.lineWidth = 2; rr(ctx, s.x, s.y, s.w, s.h, 9); ctx.stroke();
  text(ctx, `Sell all · ${g.basketValue()}c`, s.x + s.w / 2, s.y + s.h / 2, 15, INK, 'center', true);
  text(ctx, '★ = favourite season', 1192, 404, 11, '#d8e8d2', 'center');

  // upgrades
  text(ctx, 'Upgrades', 1192, 436, 15, '#fdf6e0', 'center', true);
  for (const id of ['bed', 'bigcan', 'fertilizer', 'sprinkler']) {
    const r = L.upgrades[id];
    const up = UPGRADES[id];
    const owned = id !== 'bed' && g.upgrades[id];
    const noBeds = id === 'bed' && g.beds.every((b) => b.unlocked);
    panel(ctx, r.x, r.y, r.w, r.h);
    text(ctx, up.name, r.x + 10, r.y + 17, 14, INK, 'left', true);
    text(ctx, owned ? 'OWNED' : noBeds ? 'ALL OPEN' : `${up.price}c`, r.x + r.w - 10, r.y + 17, 13, owned ? '#4da34f' : '#c07f0a', 'right', true);
    ctx.fillStyle = '#8a6d3b'; ctx.font = '11px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    wrapText(ctx, up.blurb, r.x + 10, r.y + 42, r.w - 20, 13);
  }

  // message line + end day
  const msg = g.log[g.log.length - 1] ?? '';
  ctx.fillStyle = 'rgba(38,54,32,0.72)'; rr(ctx, 184, 744, 690, 44, 9); ctx.fill();
  text(ctx, msg, 198, 766, 15, '#fdf6e0');
  const e = L.endDay;
  ctx.fillStyle = '#e07b39'; rr(ctx, e.x, e.y, e.w, e.h, 9); ctx.fill();
  ctx.strokeStyle = '#a34d14'; ctx.lineWidth = 2; rr(ctx, e.x, e.y, e.w, e.h, 9); ctx.stroke();
  text(ctx, 'End Day ▸', e.x + e.w / 2, e.y + e.h / 2, 17, '#fff', 'center', true);
}

function wrapText(ctx, s, x, y, maxW, lh) {
  const words = s.split(' ');
  let line = '', yy = y;
  for (const w of words) {
    if (ctx.measureText(`${line} ${w}`).width > maxW && line) { ctx.fillText(line, x, yy); line = w; yy += lh; }
    else line = line ? `${line} ${w}` : w;
  }
  if (line) ctx.fillText(line, x, yy);
}

function drawRain(ctx, time) {
  ctx.strokeStyle = 'rgba(160,200,235,0.55)'; ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i < 70; i++) {
    const x = 190 + ((i * 137 + time * 340) % 900);
    const y = 110 + ((i * 89 + time * 620) % 660);
    ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 15);
  }
  ctx.stroke();
}

function drawTooltip(ctx, g, ui) {
  const bed = g.beds[ui.hoverBed];
  if (!bed) return;
  const lines = [];
  if (!bed.unlocked) lines.push('Overgrown bed', `Click with any tool: clear for ${UPGRADES.bed.price}c`);
  else if (!bed.crop) lines.push('Empty bed', `Soil moisture ${Math.round(bed.moisture)}%`, 'Plant a seed here');
  else {
    const crop = CROPS[bed.crop.type];
    const stageName = ['Seed', 'Sprout', 'Growing', 'Mature'][g.stageOf(bed)];
    lines.push(crop.name, `${stageName} · moisture ${Math.round(bed.moisture)}%`);
    lines.push(g.isMature(bed) ? `Harvest now: worth ${g.priceOf(bed.crop.type, ui.hoverBed)}c` : 'Water it and end the day to grow');
  }
  const w = 218, h = 22 + lines.length * 19;
  let x = ui.mouse.x + 18, y = ui.mouse.y + 16;
  if (x + w > VIEW.w) x = ui.mouse.x - w - 10;
  if (y + h > VIEW.h) y = ui.mouse.y - h - 10;
  ctx.fillStyle = 'rgba(38,32,24,0.92)'; rr(ctx, x, y, w, h, 8); ctx.fill();
  lines.forEach((s, i) => text(ctx, s, x + 12, y + 20 + i * 19, i === 0 ? 14 : 12.5, i === 0 ? '#ffd94d' : '#fdf6e0', 'left', i === 0));
}

function drawYearEnd(ctx, g, ui) {
  ctx.fillStyle = 'rgba(38,54,32,0.78)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(ctx, 390, 250, 500, 300);
  text(ctx, 'One Year in Petalbrook', 640, 300, 28, INK, 'center', true);
  const earned = g.lifetimeEarned;
  const rank = earned >= 1600 ? 'Golden Gardener' : earned >= 900 ? 'Silver Gardener' : earned >= 400 ? 'Bronze Gardener' : 'Sprouting Gardener';
  text(ctx, rank, 640, 348, 22, '#c07f0a', 'center', true);
  text(ctx, `Lifetime earnings: ${earned} coins`, 640, 396, 17, INK, 'center');
  text(ctx, `Harvests gathered: ${g.harvestCount}`, 640, 428, 17, INK, 'center');
  text(ctx, 'The garden keeps growing — click anywhere for Year 2.', 640, 486, 14, '#8a6d3b', 'center');
}
