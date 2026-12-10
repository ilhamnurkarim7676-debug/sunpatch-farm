// Sunpatch Farm — everything the player sees: sky, farmhouse, barn, pond,
// fence, field, crops at every stage, chickens, the farmer and his tools.
// The picture is built as lists of small shapes and painted in order;
// nothing here changes the farm, it only shows it.
//
// A shape is a short array whose first item names the operation:
//   ['rect', x, y, w, h, color]            filled rectangle
//   ['rrect', x, y, w, h, r, color]        filled rounded rectangle
//   ['oval', x, y, rx, ry, color]          filled ellipse
//   ['disc', x, y, r, color]               filled circle
//   ['poly', [[x, y], ...], color]         filled polygon
//   ['seg', x1, y1, x2, y2, color, width]  stroked straight line
//   ['bend', x1, y1, cx, cy, x2, y2, color, width]  stroked quadratic curve
//   ['arc', x, y, r, a0, a1, color, width] stroked arc
//   ['box', x, y, w, h, color, width]     stroked rectangle
//   ['words', text, x, y, font, color]     filled text, centred

import { CROPS, FIELD, SEASONS, VIEW } from './config.js';
import { plotRect, seasonOf } from './world.js';

function paint(ctx, shapes) {
  for (const s of shapes) {
    const op = s[0];
    if (op === 'rect') {
      ctx.fillStyle = s[5];
      ctx.fillRect(s[1], s[2], s[3], s[4]);
    } else if (op === 'rrect') {
      ctx.fillStyle = s[6];
      ctx.beginPath();
      ctx.moveTo(s[1] + s[5], s[2]);
      ctx.arcTo(s[1] + s[3], s[2], s[1] + s[3], s[2] + s[4], s[5]);
      ctx.arcTo(s[1] + s[3], s[2] + s[4], s[1], s[2] + s[4], s[5]);
      ctx.arcTo(s[1], s[2] + s[4], s[1], s[2], s[5]);
      ctx.arcTo(s[1], s[2], s[1] + s[3], s[2], s[5]);
      ctx.closePath();
      ctx.fill();
    } else if (op === 'oval') {
      ctx.fillStyle = s[5];
      ctx.beginPath();
      ctx.ellipse(s[1], s[2], s[3], s[4], 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (op === 'disc') {
      ctx.fillStyle = s[4];
      ctx.beginPath();
      ctx.arc(s[1], s[2], s[3], 0, Math.PI * 2);
      ctx.fill();
    } else if (op === 'poly') {
      ctx.fillStyle = s[2];
      ctx.beginPath();
      ctx.moveTo(s[1][0][0], s[1][0][1]);
      for (let i = 1; i < s[1].length; i += 1) ctx.lineTo(s[1][i][0], s[1][i][1]);
      ctx.closePath();
      ctx.fill();
    } else if (op === 'seg') {
      ctx.strokeStyle = s[5];
      ctx.lineWidth = s[6];
      ctx.beginPath();
      ctx.moveTo(s[1], s[2]);
      ctx.lineTo(s[3], s[4]);
      ctx.stroke();
    } else if (op === 'bend') {
      ctx.strokeStyle = s[7];
      ctx.lineWidth = s[8];
      ctx.beginPath();
      ctx.moveTo(s[1], s[2]);
      ctx.quadraticCurveTo(s[3], s[4], s[5], s[6]);
      ctx.stroke();
    } else if (op === 'arc') {
      ctx.strokeStyle = s[6];
      ctx.lineWidth = s[7];
      ctx.beginPath();
      ctx.arc(s[1], s[2], s[3], s[4], s[5]);
      ctx.stroke();
    } else if (op === 'box') {
      ctx.strokeStyle = s[5];
      ctx.lineWidth = s[6];
      ctx.strokeRect(s[1], s[2], s[3], s[4]);
    } else if (op === 'words') {
      ctx.fillStyle = s[5];
      ctx.font = s[4];
      ctx.textAlign = 'center';
      ctx.fillText(s[1], s[2], s[3]);
    }
  }
}

function drawSky(ctx, farm) {
  const season = seasonOf(farm);
  const sky = ctx.createLinearGradient(0, 0, 0, 200);
  sky.addColorStop(0, season.sky);
  sky.addColorStop(1, '#fff3c4');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, 200);
  const shapes = [
    ['disc', 1150, 62, 34, '#ffd23f'],
    ['disc', 1150, 62, 24, '#ffedb0'],
  ];
  // Clouds drift with the clock.
  for (let i = 0; i < 3; i += 1) {
    const cx = ((farm.time * 6 + i * 430) % 1500) - 120;
    const cy = 48 + i * 34;
    shapes.push(
      ['oval', cx, cy, 52, 18, 'rgba(255,255,255,0.9)'],
      ['oval', cx + 34, cy + 6, 40, 15, 'rgba(255,255,255,0.9)'],
      ['oval', cx - 36, cy + 8, 36, 13, 'rgba(255,255,255,0.9)'],
    );
  }
  paint(ctx, shapes);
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
  const shapes = [['rect', 0, 200, VIEW.width, VIEW.height - 200, season.grass]];
  // Mown stripes across the lawn.
  for (let i = 0; i < 6; i += 1) {
    if (i % 2 === 0) shapes.push(['rect', 0, 200 + i * 78, VIEW.width, 39, season.grassDark]);
  }
  // Dirt path from the bottom edge up to the field.
  shapes.push(['poly', [[600, 660], [612, 470], [668, 470], [680, 660]], '#d9b380']);
  for (let i = 0; i < 5; i += 1) {
    shapes.push(['oval', 640, 500 + i * 34, 16, 6, '#c9a06a']);
  }
  paint(ctx, shapes);
}

function drawFarmhouse(ctx) {
  // Little white farmhouse, left of the field.
  paint(ctx, [
    ['rect', 64, 210, 150, 96, '#fff6e8'],
    ['poly', [[52, 212], [139, 152], [226, 212]], '#c65b4e'],
    ['rect', 126, 258, 28, 48, '#7a4a2b'],
    ['rect', 80, 228, 28, 26, '#9fd8ef'],
    ['rect', 172, 228, 28, 26, '#9fd8ef'],
    ['box', 80, 228, 28, 26, '#7a4a2b', 2],
    ['box', 172, 228, 28, 26, '#7a4a2b', 2],
    ['words', 'SUNPATCH', 139, 330, 'bold 15px sans-serif', '#c65b4e'],
  ]);
}

function drawBarn(ctx, farm) {
  // Red barn, right of the field — golden once the barn goal is met.
  const gold = farm.barnBuilt;
  paint(ctx, [
    ['rect', 1024, 216, 170, 92, gold ? '#e8a91c' : '#b8442f'],
    ['poly', [[1014, 218], [1109, 158], [1204, 218]], gold ? '#f7c948' : '#8f2f20'],
    ['seg', 1072, 216, 1072, 308, '#fff', 4],
    ['seg', 1024, 262, 1194, 262, '#fff', 4],
    ['rect', 1093, 262, 32, 46, '#6b3419'],
  ]);
  if (gold) {
    paint(ctx, [['words', '★ GOLDEN BARN ★', 1109, 336, 'bold 15px sans-serif', '#fff3b0']]);
  }
}

function drawPond(ctx, farm) {
  paint(ctx, [
    ['oval', 180, 545, 110, 42, '#6fb7d9'],
    ['oval', 165, 538, 70, 26, '#8fd0ea'],
    ['oval', 90, 505, 18, 12, '#4e9a3d'],
    ['oval', 272, 580, 20, 13, '#4e9a3d'],
  ]);
  // A ripple that slides across the water.
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(180 + Math.sin(farm.time * 0.8) * 8, 545, 46, 10, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function drawCoop(ctx) {
  paint(ctx, [
    ['rect', 1060, 500, 110, 64, '#a9804e'],
    ['poly', [[1052, 502], [1115, 462], [1178, 502]], '#8a5f33'],
    ['disc', 1115, 540, 14, '#5a3d1e'],
    ['words', 'COOP', 1115, 592, 'bold 13px sans-serif', '#fff'],
  ]);
}

function drawFence(ctx) {
  const x0 = FIELD.x - 18;
  const x1 = FIELD.x + FIELD.cols * 62 + 14;
  const y0 = FIELD.y - 18;
  const y1 = FIELD.y + FIELD.rowsMax * 62 + 10;
  const shapes = [['box', x0, y0, x1 - x0, y1 - y0, '#a9804e', 5]];
  for (let x = x0; x <= x1; x += 62) {
    shapes.push(['rect', x - 3, y0 - 8, 6, 18, '#a9804e']);
    shapes.push(['rect', x - 3, y1 - 8, 6, 18, '#a9804e']);
  }
  for (let y = y0; y <= y1; y += 62) {
    shapes.push(['rect', x0 - 8, y - 3, 18, 6, '#a9804e']);
    shapes.push(['rect', x1 - 8, y - 3, 18, 6, '#a9804e']);
  }
  ctx.lineCap = 'round';
  paint(ctx, shapes);
}

function drawPlot(ctx, farm, plot) {
  const rect = plotRect(plot);
  const shapes = [];
  if (plot.locked) {
    shapes.push(
      ['rrect', rect.x, rect.y, rect.w, rect.h, 8, 'rgba(90, 120, 60, 0.55)'],
      ['words', '🔒', rect.x + rect.w / 2, rect.y + rect.h / 2 + 5, 'bold 13px sans-serif', 'rgba(255,255,255,0.85)'],
    );
    paint(ctx, shapes);
    return;
  }
  if (!plot.tilled) {
    shapes.push(
      ['rrect', rect.x, rect.y, rect.w, rect.h, 8, 'rgba(120, 170, 80, 0.5)'],
      ['bend', rect.x + 12, rect.y + rect.h / 2, rect.x + rect.w / 2, rect.y + 12, rect.x + rect.w - 12, rect.y + rect.h / 2, 'rgba(255,255,255,0.35)', 2],
    );
    paint(ctx, shapes);
    return;
  }
  shapes.push(['rrect', rect.x, rect.y, rect.w, rect.h, 8, plot.crop && plot.crop.watered ? '#6b4226' : '#8a5a32']);
  for (let i = 1; i <= 2; i += 1) {
    shapes.push(['seg', rect.x + 6, rect.y + (rect.h / 3) * i, rect.x + rect.w - 6, rect.y + (rect.h / 3) * i, 'rgba(0,0,0,0.18)', 2]);
  }
  if (plot.crop && plot.crop.watered) {
    shapes.push(['rrect', rect.x + 4, rect.y + rect.h - 12, rect.w - 8, 6, 3, 'rgba(90, 169, 230, 0.5)']);
  }
  paint(ctx, shapes);
}

/** Shape lists for a sprout, a bush and an almost-ripe plant. */
function youngCropShapes(cx, base, cropDef, stage) {
  if (stage === 0) {
    return [
      ['bend', cx, base, cx - 8, base - 12, cx - 12, base - 16, cropDef.leaf, 3],
      ['bend', cx, base, cx + 8, base - 12, cx + 12, base - 16, cropDef.leaf, 3],
    ];
  }
  if (stage === 1) {
    return [
      ['oval', cx - 8, base - 10, 10, 8, cropDef.leaf],
      ['oval', cx + 8, base - 10, 10, 8, cropDef.leaf],
      ['oval', cx, base - 16, 11, 9, cropDef.leaf],
    ];
  }
  return [
    ['seg', cx, base, cx, base - 26, cropDef.stem, 4],
    ['oval', cx - 12, base - 16, 11, 6, cropDef.leaf],
    ['oval', cx + 12, base - 18, 11, 6, cropDef.leaf],
    ['oval', cx, base - 8, 7, 6, cropDef.fruit],
  ];
}

/** Shape lists for each ripe crop, drawn big and unmistakable. */
function ripeCropShapes(cx, base, cropDef, type) {
  if (type === 'turnip') {
    return [
      ['oval', cx - 8, base - 26, 8, 12, cropDef.leaf],
      ['oval', cx + 8, base - 26, 8, 12, cropDef.leaf],
      ['oval', cx, base - 10, 14, 12, cropDef.fruit],
      ['oval', cx - 5, base - 14, 4, 3, '#fff'],
    ];
  }
  if (type === 'carrot') {
    return [
      ['oval', cx - 9, base - 30, 9, 13, cropDef.leaf],
      ['oval', cx + 9, base - 30, 9, 13, cropDef.leaf],
      ['oval', cx, base - 34, 8, 14, cropDef.leaf],
      ['poly', [[cx - 10, base - 20], [cx + 10, base - 20], [cx, base + 2]], cropDef.fruit],
    ];
  }
  if (type === 'corn') {
    return [
      ['seg', cx, base, cx, base - 38, cropDef.stem, 5],
      ['oval', cx - 13, base - 20, 12, 6, cropDef.leaf],
      ['oval', cx + 13, base - 26, 12, 6, cropDef.leaf],
      ['rrect', cx - 7, base - 36, 14, 24, 7, cropDef.fruit],
      ['rect', cx - 7, base - 30, 14, 3, '#e8b93c'],
      ['rect', cx - 7, base - 22, 14, 3, '#e8b93c'],
    ];
  }
  return [
    ['oval', cx - 14, base - 12, 13, 7, cropDef.leaf],
    ['oval', cx + 14, base - 12, 13, 7, cropDef.leaf],
    ['oval', cx, base - 10, 17, 13, cropDef.fruit],
    ['bend', cx, base - 22, cx + 4, base - 28, cx + 8, base - 26, cropDef.stem, 3],
  ];
}

function drawCrop(ctx, plot) {
  const crop = plot.crop;
  if (!crop) return;
  const cropDef = CROPS[crop.type];
  const rect = plotRect(plot);
  const cx = rect.x + rect.w / 2;
  const base = rect.y + rect.h - 6;
  const shapes = crop.stage < 3
    ? youngCropShapes(cx, base, cropDef, crop.stage)
    : ripeCropShapes(cx, base, cropDef, crop.type);
  paint(ctx, shapes);
  // A ripe sparkle so ripeness reads at a glance — on half the ripe
  // crops only, so the field does not glitter all over.
  if (crop.stage === 3 && (plot.col + plot.row) % 2 === 0) {
    const tw = 0.6 + 0.4 * Math.sin(performance.now() / 240 + cx);
    paint(ctx, [['words', '✦', cx + 20, base - 26, '12px sans-serif', `rgba(255, 210, 63, ${0.5 * tw})`]]);
  }
}

function drawEgg(ctx, egg) {
  paint(ctx, [
    ['oval', egg.x, egg.y, 8, 10, '#fff8e6'],
    ['oval', egg.x - 2, egg.y + 3, 4, 5, '#f7e3b0'],
  ]);
}

function drawChicken(ctx, chicken) {
  const bob = Math.sin(chicken.phase * 6) * 1.5;
  const x = chicken.x;
  const y = chicken.y + bob;
  paint(ctx, [
    ['oval', x, y, 13, 10, '#fff'],
    ['oval', x + 10, y - 8, 7, 7, '#fff'],
    ['poly', [[x + 8, y - 14], [x + 12, y - 18], [x + 14, y - 12]], '#ff6b5e'],
    ['poly', [[x + 17, y - 8], [x + 23, y - 6], [x + 17, y - 4]], '#ffa726'],
    ['disc', x + 12, y - 9, 1.6, '#333'],
    ['seg', x - 4, y + 9, x - 4, y + 14, '#ffa726', 2],
    ['seg', x + 4, y + 9, x + 4, y + 14, '#ffa726', 2],
  ]);
}

function drawFarmer(ctx, farm) {
  const f = farm.farmer;
  const bob = f.moving ? Math.sin(farm.time * 12) * 2 : 0;
  const swing = f.swing > 0 ? Math.sin((f.swing / 0.28) * Math.PI) : 0;
  ctx.save();
  ctx.translate(f.x, f.y + bob);
  paint(ctx, [
    ['oval', 0, 12 - bob, 16, 5, 'rgba(0,0,0,0.2)'],
    ['rect', -8, 2, 6, 10, '#4a6fa5'],
    ['rect', 2, 2, 6, 10, '#4a6fa5'],
    ['rrect', -11, -12, 22, 16, 6, '#4a6fa5'],
    ['rect', -11, -12, 22, 7, '#e2574c'],
  ]);
  // Arm + tool, swinging when in use.
  const armAngle = f.dir === 'left' ? Math.PI : f.dir === 'right' ? 0 : -Math.PI / 2;
  const swingAngle = armAngle + (f.dir === 'left' ? swing * 1.2 : -swing * 1.2);
  ctx.save();
  ctx.rotate(swingAngle);
  paint(ctx, [['seg', 0, -6, 20, -6, '#8a5a32', 4]]);
  drawToolHead(ctx, f.swingTool, 22, -6);
  ctx.restore();
  paint(ctx, [
    ['oval', 0, -20, 10, 10, '#ffcf9e'],
    ['oval', 0, -26, 16, 5, '#e8b93c'],
    ['rect', -8, -36, 16, 8, '#d9a521'],
    ['disc', -4, -21, 1.5, '#333'],
    ['disc', 4, -21, 1.5, '#333'],
  ]);
  ctx.restore();
}

/** The head of the tool the farmer holds, at the end of the handle. */
function drawToolHead(ctx, tool, x, y) {
  if (tool === 'hoe') {
    paint(ctx, [['poly', [[x, y - 7], [x + 10, y], [x, y + 7]], '#9aa5ad']]);
  } else if (tool === 'water') {
    paint(ctx, [
      ['rrect', x - 2, y - 8, 14, 16, 4, '#5aa9e6'],
      ['seg', x + 12, y - 2, x + 18, y + 4, '#5aa9e6', 2],
    ]);
  } else if (tool === 'sickle') {
    paint(ctx, [['arc', x + 6, y, 9, Math.PI * 0.9, Math.PI * 2.1, '#cfd8dc', 4]]);
  } else if (tool === 'seed') {
    paint(ctx, [
      ['oval', x + 6, y, 5, 6, '#c9a0e8'],
      ['oval', x + 12, y + 3, 4, 5, '#c9a0e8'],
    ]);
  }
}

function drawParticles(ctx, farm) {
  const shapes = [];
  for (const p of farm.particles) {
    shapes.push(['oval', p.x, p.y, p.size, p.size, p.color]);
  }
  ctx.save();
  // Fade each particle with its remaining life.
  for (let i = 0; i < shapes.length; i += 1) {
    ctx.globalAlpha = Math.max(0, farm.particles[i].life);
    paint(ctx, [shapes[i]]);
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

function drawFloaters(ctx, farm) {
  for (const f of farm.floaters) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, f.life);
    paint(ctx, [['words', f.text, f.x, f.y, 'bold 16px sans-serif', f.color]]);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

function drawRain(ctx, farm) {
  if (farm.weather !== 'rainy') return;
  const shapes = [];
  for (const d of farm.rainDrops) {
    shapes.push(['seg', d.x, d.y, d.x - 6, d.y + 16, 'rgba(174, 214, 241, 0.7)', 2]);
  }
  paint(ctx, shapes);
  paint(ctx, [['rect', 0, 0, VIEW.width, VIEW.height, 'rgba(120, 150, 190, 0.12)']]);
}

function drawSeasonTint(ctx, farm) {
  paint(ctx, [['rect', 0, 0, VIEW.width, VIEW.height, seasonOf(farm).tint]]);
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
