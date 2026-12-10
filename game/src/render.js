// Sunpatch Farm — everything the player sees: sky, farmhouse, barn, pond,
// fence, field, crops at every stage, chickens, the farmer and his tools.
// One job: draw the farm. It never changes the farm.

import { CROPS, FIELD, SEASONS, VIEW } from './config.js';
import { plotRect, seasonOf } from './world.js';

function rrect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function oval(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawSky(ctx, farm) {
  const season = seasonOf(farm);
  const sky = ctx.createLinearGradient(0, 0, 0, 200);
  sky.addColorStop(0, season.sky);
  sky.addColorStop(1, '#fff3c4');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, 200);
  // Sun, top right.
  ctx.fillStyle = '#ffd23f';
  oval(ctx, 1150, 62, 34, 34);
  ctx.fillStyle = '#ffedb0';
  oval(ctx, 1150, 62, 24, 24);
  // Clouds drift with the clock.
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (let i = 0; i < 3; i += 1) {
    const cx = ((farm.time * 6 + i * 430) % 1500) - 120;
    const cy = 48 + i * 34;
    oval(ctx, cx, cy, 52, 18);
    oval(ctx, cx + 34, cy + 6, 40, 15);
    oval(ctx, cx - 36, cy + 8, 36, 13);
  }
  // Rolling hills behind the farm.
  ctx.fillStyle = '#8fc97a';
  ctx.beginPath();
  ctx.moveTo(0, 190);
  ctx.quadraticCurveTo(320, 120, 640, 178);
  ctx.quadraticCurveTo(960, 226, 1280, 150);
  ctx.lineTo(1280, 220);
  ctx.lineTo(0, 220);
  ctx.closePath();
  ctx.fill();
}

function drawGround(ctx, farm) {
  const season = seasonOf(farm);
  ctx.fillStyle = season.grass;
  ctx.fillRect(0, 200, VIEW.width, VIEW.height - 200);
  // Mown stripes across the lawn.
  ctx.fillStyle = season.grassDark;
  for (let i = 0; i < 6; i += 1) {
    if (i % 2 === 0) ctx.fillRect(0, 200 + i * 78, VIEW.width, 39);
  }
  // Dirt path from the bottom edge up to the field.
  ctx.fillStyle = '#d9b380';
  ctx.beginPath();
  ctx.moveTo(600, 660);
  ctx.lineTo(612, 470);
  ctx.lineTo(668, 470);
  ctx.lineTo(680, 660);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c9a06a';
  for (let i = 0; i < 5; i += 1) {
    oval(ctx, 640, 500 + i * 34, 16, 6);
  }
}

function drawFarmhouse(ctx) {
  // Little white farmhouse, left of the field.
  ctx.fillStyle = '#fff6e8';
  ctx.fillRect(64, 210, 150, 96);
  ctx.fillStyle = '#c65b4e';
  ctx.beginPath();
  ctx.moveTo(52, 212);
  ctx.lineTo(139, 152);
  ctx.lineTo(226, 212);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7a4a2b';
  ctx.fillRect(126, 258, 28, 48);
  ctx.fillStyle = '#9fd8ef';
  ctx.fillRect(80, 228, 28, 26);
  ctx.fillRect(172, 228, 28, 26);
  ctx.strokeStyle = '#7a4a2b';
  ctx.lineWidth = 2;
  ctx.strokeRect(80, 228, 28, 26);
  ctx.strokeRect(172, 228, 28, 26);
  ctx.fillStyle = '#c65b4e';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SUNPATCH', 139, 330);
}

function drawBarn(ctx, farm) {
  // Red barn, right of the field — golden once the barn goal is met.
  const gold = farm.barnBuilt;
  ctx.fillStyle = gold ? '#e8a91c' : '#b8442f';
  ctx.fillRect(1024, 216, 170, 92);
  ctx.fillStyle = gold ? '#f7c948' : '#8f2f20';
  ctx.beginPath();
  ctx.moveTo(1014, 218);
  ctx.lineTo(1109, 158);
  ctx.lineTo(1204, 218);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(1072, 216);
  ctx.lineTo(1072, 308);
  ctx.moveTo(1024, 262);
  ctx.lineTo(1194, 262);
  ctx.stroke();
  ctx.fillStyle = '#6b3419';
  ctx.fillRect(1093, 262, 32, 46);
  if (gold) {
    ctx.fillStyle = '#fff3b0';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('★ GOLDEN BARN ★', 1109, 336);
  }
}

function drawPond(ctx, farm) {
  ctx.fillStyle = '#6fb7d9';
  oval(ctx, 180, 545, 110, 42);
  ctx.fillStyle = '#8fd0ea';
  oval(ctx, 165, 538, 70, 26);
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(180 + Math.sin(farm.time * 0.8) * 8, 545, 46, 10, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#4e9a3d';
  oval(ctx, 90, 505, 18, 12);
  oval(ctx, 272, 580, 20, 13);
}

function drawCoop(ctx) {
  ctx.fillStyle = '#a9804e';
  ctx.fillRect(1060, 500, 110, 64);
  ctx.fillStyle = '#8a5f33';
  ctx.beginPath();
  ctx.moveTo(1052, 502);
  ctx.lineTo(1115, 462);
  ctx.lineTo(1178, 502);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5a3d1e';
  ctx.beginPath();
  ctx.arc(1115, 540, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('COOP', 1115, 592);
}

function drawFence(ctx) {
  ctx.strokeStyle = '#a9804e';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  const x0 = FIELD.x - 18;
  const x1 = FIELD.x + FIELD.cols * 62 + 14;
  const y0 = FIELD.y - 18;
  const y1 = FIELD.y + FIELD.rowsMax * 62 + 10;
  ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
  ctx.fillStyle = '#a9804e';
  for (let x = x0; x <= x1; x += 62) {
    ctx.fillRect(x - 3, y0 - 8, 6, 18);
    ctx.fillRect(x - 3, y1 - 8, 6, 18);
  }
  for (let y = y0; y <= y1; y += 62) {
    ctx.fillRect(x0 - 8, y - 3, 18, 6);
    ctx.fillRect(x1 - 8, y - 3, 18, 6);
  }
}

function drawPlot(ctx, farm, plot) {
  const rect = plotRect(plot);
  if (plot.locked) {
    ctx.fillStyle = 'rgba(90, 120, 60, 0.55)';
    rrect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🔒', rect.x + rect.w / 2, rect.y + rect.h / 2 + 5);
    return;
  }
  if (!plot.tilled) {
    ctx.fillStyle = 'rgba(120, 170, 80, 0.5)';
    rrect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(rect.x + 12, rect.y + rect.h / 2);
    ctx.quadraticCurveTo(rect.x + rect.w / 2, rect.y + 12, rect.x + rect.w - 12, rect.y + rect.h / 2);
    ctx.stroke();
    return;
  }
  ctx.fillStyle = plot.crop && plot.crop.watered ? '#6b4226' : '#8a5a32';
  rrect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  for (let i = 1; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.moveTo(rect.x + 6, rect.y + (rect.h / 3) * i);
    ctx.lineTo(rect.x + rect.w - 6, rect.y + (rect.h / 3) * i);
    ctx.stroke();
  }
  if (plot.crop && plot.crop.watered) {
    ctx.fillStyle = 'rgba(90, 169, 230, 0.5)';
    rrect(ctx, rect.x + 4, rect.y + rect.h - 12, rect.w - 8, 6, 3);
    ctx.fill();
  }
}

function drawCrop(ctx, plot) {
  const crop = plot.crop;
  if (!crop) return;
  const cropDef = CROPS[crop.type];
  const rect = plotRect(plot);
  const cx = rect.x + rect.w / 2;
  const base = rect.y + rect.h - 6;
  if (crop.stage === 0) {
    // Sprout: two small leaves.
    ctx.strokeStyle = cropDef.leaf;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, base);
    ctx.quadraticCurveTo(cx - 8, base - 12, cx - 12, base - 16);
    ctx.moveTo(cx, base);
    ctx.quadraticCurveTo(cx + 8, base - 12, cx + 12, base - 16);
    ctx.stroke();
    return;
  }
  if (crop.stage === 1) {
    // Growing bush.
    ctx.fillStyle = cropDef.leaf;
    oval(ctx, cx - 8, base - 10, 10, 8);
    oval(ctx, cx + 8, base - 10, 10, 8);
    oval(ctx, cx, base - 16, 11, 9);
    return;
  }
  if (crop.stage === 2) {
    // Almost ripe: tall plant, fruit just showing.
    ctx.strokeStyle = cropDef.stem;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, base);
    ctx.lineTo(cx, base - 26);
    ctx.stroke();
    ctx.fillStyle = cropDef.leaf;
    oval(ctx, cx - 12, base - 16, 11, 6);
    oval(ctx, cx + 12, base - 18, 11, 6);
    ctx.fillStyle = cropDef.fruit;
    oval(ctx, cx, base - 8, 7, 6);
    return;
  }
  // Ripe: the produce itself, big and unmistakable, with a sparkle.
  if (crop.type === 'turnip') {
    ctx.fillStyle = cropDef.leaf;
    oval(ctx, cx - 8, base - 26, 8, 12);
    oval(ctx, cx + 8, base - 26, 8, 12);
    ctx.fillStyle = cropDef.fruit;
    oval(ctx, cx, base - 10, 14, 12);
    ctx.fillStyle = '#fff';
    oval(ctx, cx - 5, base - 14, 4, 3);
  } else if (crop.type === 'carrot') {
    ctx.fillStyle = cropDef.leaf;
    oval(ctx, cx - 9, base - 30, 9, 13);
    oval(ctx, cx + 9, base - 30, 9, 13);
    oval(ctx, cx, base - 34, 8, 14);
    ctx.fillStyle = cropDef.fruit;
    ctx.beginPath();
    ctx.moveTo(cx - 10, base - 20);
    ctx.lineTo(cx + 10, base - 20);
    ctx.lineTo(cx, base + 2);
    ctx.closePath();
    ctx.fill();
  } else if (crop.type === 'corn') {
    ctx.strokeStyle = cropDef.stem;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx, base);
    ctx.lineTo(cx, base - 38);
    ctx.stroke();
    ctx.fillStyle = cropDef.leaf;
    oval(ctx, cx - 13, base - 20, 12, 6);
    oval(ctx, cx + 13, base - 26, 12, 6);
    ctx.fillStyle = cropDef.fruit;
    rrect(ctx, cx - 7, base - 36, 14, 24, 7);
    ctx.fill();
    ctx.fillStyle = '#e8b93c';
    ctx.fillRect(cx - 7, base - 30, 14, 3);
    ctx.fillRect(cx - 7, base - 22, 14, 3);
  } else {
    ctx.fillStyle = cropDef.leaf;
    oval(ctx, cx - 14, base - 12, 13, 7);
    oval(ctx, cx + 14, base - 12, 13, 7);
    ctx.fillStyle = cropDef.fruit;
    oval(ctx, cx, base - 10, 17, 13);
    ctx.strokeStyle = cropDef.stem;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, base - 22);
    ctx.quadraticCurveTo(cx + 4, base - 28, cx + 8, base - 26);
    ctx.stroke();
  }
  // A ripe sparkle so ripeness reads at a glance — on half the ripe
  // crops only, so the field does not glitter all over.
  if ((plot.col + plot.row) % 2 === 0) {
    const tw = 0.6 + 0.4 * Math.sin(performance.now() / 240 + cx);
    ctx.fillStyle = `rgba(255, 210, 63, ${0.5 * tw})`;
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✦', cx + 20, base - 26);
  }
}

function drawEgg(ctx, egg) {
  ctx.fillStyle = '#fff8e6';
  oval(ctx, egg.x, egg.y, 8, 10);
  ctx.fillStyle = '#f7e3b0';
  oval(ctx, egg.x - 2, egg.y + 3, 4, 5);
}

function drawChicken(ctx, chicken) {
  const bob = Math.sin(chicken.phase * 6) * 1.5;
  ctx.fillStyle = '#fff';
  oval(ctx, chicken.x, chicken.y + bob, 13, 10);
  ctx.fillStyle = '#fff';
  oval(ctx, chicken.x + 10, chicken.y - 8 + bob, 7, 7);
  ctx.fillStyle = '#ff6b5e';
  ctx.beginPath();
  ctx.moveTo(chicken.x + 8, chicken.y - 14 + bob);
  ctx.lineTo(chicken.x + 12, chicken.y - 18 + bob);
  ctx.lineTo(chicken.x + 14, chicken.y - 12 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffa726';
  ctx.beginPath();
  ctx.moveTo(chicken.x + 17, chicken.y - 8 + bob);
  ctx.lineTo(chicken.x + 23, chicken.y - 6 + bob);
  ctx.lineTo(chicken.x + 17, chicken.y - 4 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#333';
  ctx.beginPath();
  ctx.arc(chicken.x + 12, chicken.y - 9 + bob, 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffa726';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(chicken.x - 4, chicken.y + 9);
  ctx.lineTo(chicken.x - 4, chicken.y + 14);
  ctx.moveTo(chicken.x + 4, chicken.y + 9);
  ctx.lineTo(chicken.x + 4, chicken.y + 14);
  ctx.stroke();
}

function drawFarmer(ctx, farm) {
  const f = farm.farmer;
  const bob = f.moving ? Math.sin(farm.time * 12) * 2 : 0;
  const swing = f.swing > 0 ? Math.sin((f.swing / 0.28) * Math.PI) : 0;
  ctx.save();
  ctx.translate(f.x, f.y + bob);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  oval(ctx, 0, 12 - bob, 16, 5);
  // Legs.
  ctx.fillStyle = '#4a6fa5';
  ctx.fillRect(-8, 2, 6, 10);
  ctx.fillRect(2, 2, 6, 10);
  // Body: blue overalls.
  ctx.fillStyle = '#4a6fa5';
  rrect(ctx, -11, -12, 22, 16, 6);
  ctx.fill();
  ctx.fillStyle = '#e2574c';
  ctx.fillRect(-11, -12, 22, 7);
  // Arm + tool, swinging when in use.
  const armAngle = f.dir === 'left' ? Math.PI : f.dir === 'right' ? 0 : -Math.PI / 2;
  const swingAngle = armAngle + (f.dir === 'left' ? swing * 1.2 : -swing * 1.2);
  ctx.save();
  ctx.rotate(swingAngle);
  ctx.strokeStyle = '#8a5a32';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, -6);
  ctx.lineTo(20, -6);
  ctx.stroke();
  drawToolHead(ctx, f.swingTool, 22, -6);
  ctx.restore();
  // Head + straw hat.
  ctx.fillStyle = '#ffcf9e';
  oval(ctx, 0, -20, 10, 10);
  ctx.fillStyle = '#e8b93c';
  oval(ctx, 0, -26, 16, 5);
  ctx.fillStyle = '#d9a521';
  ctx.fillRect(-8, -36, 16, 8);
  ctx.fillStyle = '#333';
  ctx.beginPath();
  ctx.arc(-4, -21, 1.5, 0, Math.PI * 2);
  ctx.arc(4, -21, 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawToolHead(ctx, tool, x, y) {
  if (tool === 'hoe') {
    ctx.fillStyle = '#9aa5ad';
    ctx.beginPath();
    ctx.moveTo(x, y - 7);
    ctx.lineTo(x + 10, y);
    ctx.lineTo(x, y + 7);
    ctx.closePath();
    ctx.fill();
  } else if (tool === 'water') {
    ctx.fillStyle = '#5aa9e6';
    rrect(ctx, x - 2, y - 8, 14, 16, 4);
    ctx.fill();
    ctx.strokeStyle = '#5aa9e6';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 12, y - 2);
    ctx.lineTo(x + 18, y + 4);
    ctx.stroke();
  } else if (tool === 'sickle') {
    ctx.strokeStyle = '#cfd8dc';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x + 6, y, 9, Math.PI * 0.9, Math.PI * 2.1);
    ctx.stroke();
  } else if (tool === 'seed') {
    ctx.fillStyle = '#c9a0e8';
    oval(ctx, x + 6, y, 5, 6);
    oval(ctx, x + 12, y + 3, 4, 5);
  }
}

function drawParticles(ctx, farm) {
  for (const p of farm.particles) {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    oval(ctx, p.x, p.y, p.size, p.size);
  }
  ctx.globalAlpha = 1;
}

function drawFloaters(ctx, farm) {
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  for (const f of farm.floaters) {
    ctx.globalAlpha = Math.min(1, f.life);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function drawRain(ctx, farm) {
  if (farm.weather !== 'rainy') return;
  ctx.strokeStyle = 'rgba(174, 214, 241, 0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (const d of farm.rainDrops) {
    ctx.moveTo(d.x, d.y);
    ctx.lineTo(d.x - 6, d.y + 16);
  }
  ctx.stroke();
  ctx.fillStyle = 'rgba(120, 150, 190, 0.12)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

function drawSeasonTint(ctx, farm) {
  ctx.fillStyle = seasonOf(farm).tint;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

/** The whole farm, one frame. */
export function draw(ctx, farm) {
  drawSky(ctx, farm);
  drawGround(ctx, farm);
  drawFarmhouse(ctx);
  drawBarn(ctx, farm);
  drawPond(ctx, farm);
  drawCoop(ctx);
  drawFence(ctx);
  for (const plot of farm.plots) {
    drawPlot(ctx, farm, plot);
    drawCrop(ctx, plot);
  }
  for (const egg of farm.eggsOnGround) drawEgg(ctx, egg);
  for (const chicken of farm.chickens) drawChicken(ctx, chicken);
  drawFarmer(ctx, farm);
  drawParticles(ctx, farm);
  drawFloaters(ctx, farm);
  drawSeasonTint(ctx, farm);
  drawRain(ctx, farm);
}
