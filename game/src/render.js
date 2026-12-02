// Hollowbrook Garden: everything the eye sees, drawn on one canvas with plain
// shapes — no images, no files. The beds are the hero; the interface around
// them lives in the page.
import { CROPS, GRID_COLS, GRID_ROWS } from './config.js';
import { cropStage, isReady, seasonName } from './world.js';

export const CANVAS_W = 960;
export const CANVAS_H = 600;

export function gardenLayout() {
  return { x0: 56, y0: 84, plotW: 112, plotH: 96, gap: 12 };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.22, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

const SEASON_SKY = {
  Spring: ['#bfe8c9', '#e8f7e0'],
  Summer: ['#a8d8f0', '#eaf7ff'],
  Autumn: ['#f2d3a0', '#fbeed3'],
  Winter: ['#c3d4e6', '#eef3f8'],
};

function drawSky(ctx, world, time) {
  const season = seasonName(world);
  const [top, bottom] = SEASON_SKY[season];
  const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  grad.addColorStop(0, top);
  grad.addColorStop(1, bottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  // Sun (or a pale winter sun), drifting slowly with the day.
  const sunX = 880 + Math.sin(time / 9000) * 12;
  const sunY = 44;
  ctx.fillStyle = world.weather === 'rain' ? '#e8d98a' : '#ffd94d';
  ellipse(ctx, sunX, sunY, 26, 26);
  ctx.strokeStyle = 'rgba(255, 217, 77, 0.55)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + time / 6000;
    ctx.beginPath();
    ctx.moveTo(sunX + Math.cos(a) * 32, sunY + Math.sin(a) * 32);
    ctx.lineTo(sunX + Math.cos(a) * 42, sunY + Math.sin(a) * 42);
    ctx.stroke();
  }
  // Clouds; rain adds falling streaks.
  const clouds = world.weather === 'sunny' ? 1 : world.weather === 'cloudy' ? 3 : 4;
  ctx.fillStyle = world.weather === 'rain' ? '#9aa7b5' : 'rgba(255,255,255,0.9)';
  for (let i = 0; i < clouds; i++) {
    const cx = 120 + i * 210 + Math.sin(time / 12000 + i * 2) * 18;
    const cy = 34 + (i % 2) * 16;
    ellipse(ctx, cx, cy, 34, 14);
    ellipse(ctx, cx + 22, cy + 4, 26, 11);
    ellipse(ctx, cx - 24, cy + 5, 24, 10);
  }
  if (world.weather === 'rain') {
    ctx.strokeStyle = 'rgba(90, 130, 180, 0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 26; i++) {
      const rx = (i * 73 + (time / 14) % 960) % 960;
      const ry = (i * 47 + (time / 9) % 600) % 600;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 5, ry + 14);
      ctx.stroke();
    }
  }
}

function soilColor(moisture) {
  if (moisture >= 70) return '#5f4526';
  if (moisture >= 30) return '#7d5a33';
  if (moisture > 0) return '#9c7648';
  return '#b98a56';
}

function drawPlot(ctx, world, plot, index, layout, time) {
  const col = index % GRID_COLS;
  const row = Math.floor(index / GRID_COLS);
  const x = layout.x0 + col * (layout.plotW + layout.gap);
  const y = layout.y0 + row * (layout.plotH + layout.gap);
  const cx = x + layout.plotW / 2;
  const groundY = y + layout.plotH - 14;
  // Grass base for untilled plots.
  ctx.fillStyle = '#79b657';
  roundRect(ctx, x, y, layout.plotW, layout.plotH, 10);
  ctx.fill();
  if (!plot.tilled) {
    ctx.strokeStyle = '#5d9c42';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      const gx = x + 14 + i * 20;
      ctx.beginPath();
      ctx.moveTo(gx, groundY);
      ctx.lineTo(gx + 3, groundY - 12);
      ctx.moveTo(gx + 6, groundY);
      ctx.lineTo(gx + 9, groundY - 10);
      ctx.stroke();
    }
    return { x, y, cx, groundY };
  }
  // Tilled soil, darker the wetter it is.
  ctx.fillStyle = soilColor(plot.moisture);
  roundRect(ctx, x + 3, y + 3, layout.plotW - 6, layout.plotH - 6, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 1;
  for (let r = 0; r < 3; r++) {
    ctx.beginPath();
    ctx.moveTo(x + 10, y + 22 + r * 26);
    ctx.lineTo(x + layout.plotW - 10, y + 22 + r * 26);
    ctx.stroke();
  }
  if (plot.tilled && plot.moisture === 0) {
    // Cracked dry soil.
    ctx.strokeStyle = 'rgba(60, 35, 10, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - 18, y + 30);
    ctx.lineTo(cx - 6, y + 44);
    ctx.lineTo(cx - 16, y + 58);
    ctx.moveTo(cx + 14, y + 26);
    ctx.lineTo(cx + 4, y + 42);
    ctx.lineTo(cx + 16, y + 54);
    ctx.stroke();
  }
  if (plot.moisture >= 70) {
    ctx.fillStyle = 'rgba(140, 190, 255, 0.35)';
    ellipse(ctx, cx, y + layout.plotH - 12, 34, 6);
  }
  if (plot.crop) drawCrop(ctx, plot.crop, cx, groundY, time);
  if (plot.weed) drawWeed(ctx, cx, groundY);
  if (plot.aphids) drawAphids(ctx, cx, groundY - 34, time);
  if (plot.crop && isReady(plot.crop)) {
    const pulse = 1 + Math.sin(time / 280) * 0.08;
    ctx.save();
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, groundY - 26, 30 * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#7a4a12';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('READY', cx, y + 16);
  }
  return { x, y, cx, groundY };
}

function drawCrop(ctx, crop, cx, groundY, time) {
  const def = CROPS[crop.id];
  const stage = cropStage(crop);
  const sway = Math.sin(time / 700 + cx) * 2;
  if (stage === 0) {
    ctx.fillStyle = def.leaf;
    ellipse(ctx, cx - 6, groundY - 4, 4, 3);
    ellipse(ctx, cx + 6, groundY - 4, 4, 3);
    ctx.fillStyle = '#5b3a1e';
    ellipse(ctx, cx, groundY - 2, 3, 2);
    return;
  }
  if (crop.id === 'radish') {
    leaf(ctx, cx, groundY - 8, 22, -0.5 + sway / 40, def.leaf);
    leaf(ctx, cx, groundY - 8, 22, 0.5 + sway / 40, def.leaf);
    leaf(ctx, cx, groundY - 8, 26, sway / 40, '#57b368');
    if (stage >= 2) {
      const r = stage === 2 ? 9 : stage === 3 ? 13 : 16;
      ctx.fillStyle = def.fruit;
      ellipse(ctx, cx, groundY - 4, r, r * 0.85);
      ctx.fillStyle = def.accent;
      ellipse(ctx, cx - r * 0.35, groundY - 8, r * 0.25, r * 0.18);
    }
  } else if (crop.id === 'lettuce') {
    const r = stage === 1 ? 10 : stage === 2 ? 16 : 22;
    ctx.fillStyle = def.leaf;
    ellipse(ctx, cx, groundY - r * 0.5, r, r * 0.7);
    ctx.fillStyle = def.fruit;
    ellipse(ctx, cx, groundY - r * 0.7, r * 0.7, r * 0.5);
    ctx.fillStyle = def.accent;
    ellipse(ctx, cx - r * 0.3, groundY - r * 0.9, r * 0.3, r * 0.2);
  } else if (crop.id === 'sunpetal') {
    const h = stage === 1 ? 18 : stage === 2 ? 34 : 52;
    ctx.strokeStyle = def.leaf;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, groundY);
    ctx.quadraticCurveTo(cx + sway, groundY - h / 2, cx + sway, groundY - h);
    ctx.stroke();
    leaf(ctx, cx, groundY - h * 0.5, 16, -0.9, def.leaf);
    if (stage >= 2) {
      const pr = stage === 2 ? 9 : stage === 3 ? 13 : 17;
      const fx = cx + sway;
      const fy = groundY - h;
      ctx.fillStyle = def.fruit;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ellipse(ctx, fx + Math.cos(a) * pr * 0.85, fy + Math.sin(a) * pr * 0.85, pr * 0.45, pr * 0.45);
      }
      ctx.fillStyle = def.accent;
      ellipse(ctx, fx, fy, pr * 0.55, pr * 0.55);
    }
  } else if (crop.id === 'tomato') {
    const h = stage === 1 ? 20 : stage === 2 ? 36 : 50;
    ctx.strokeStyle = '#8a6b3f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 12, groundY);
    ctx.lineTo(cx - 12, groundY - h);
    ctx.moveTo(cx + 12, groundY);
    ctx.lineTo(cx + 12, groundY - h);
    ctx.stroke();
    ctx.strokeStyle = def.leaf;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, groundY);
    ctx.quadraticCurveTo(cx + sway, groundY - h * 0.6, cx + sway, groundY - h);
    ctx.stroke();
    leaf(ctx, cx, groundY - h * 0.45, 18, -0.8, def.leaf);
    leaf(ctx, cx, groundY - h * 0.7, 18, 0.8, def.leaf);
    if (stage >= 2) {
      const fruits = stage === 2 ? 1 : stage === 3 ? 2 : 3;
      for (let i = 0; i < fruits; i++) {
        const fx = cx + sway + (i - 1) * 13;
        const fy = groundY - h * 0.55 - (i % 2) * 12;
        ctx.fillStyle = stage === 2 ? '#7fb069' : def.fruit;
        ellipse(ctx, fx, fy, 8, 8);
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ellipse(ctx, fx - 2.5, fy - 2.5, 2.5, 2);
      }
    }
  } else if (crop.id === 'pumpkin') {
    leaf(ctx, cx, groundY - 6, 24, -0.6, def.leaf);
    leaf(ctx, cx, groundY - 6, 24, 0.6, def.leaf);
    if (stage >= 2) {
      const r = stage === 2 ? 10 : stage === 3 ? 16 : 23;
      ctx.fillStyle = def.fruit;
      ellipse(ctx, cx, groundY - r * 0.55, r, r * 0.8);
      ctx.strokeStyle = def.accent;
      ctx.lineWidth = 2;
      for (const off of [-0.45, 0, 0.45]) {
        ctx.beginPath();
        ctx.ellipse(cx, groundY - r * 0.55, r * (1 - Math.abs(off)), r * 0.8, 0, -Math.PI / 2 + off, Math.PI / 2 + off);
        ctx.stroke();
      }
      ctx.fillStyle = '#3f7a2e';
      ctx.fillRect(cx - 2, groundY - r * 1.35, 4, 8);
    }
  }
}

function drawWeed(ctx, cx, groundY) {
  ctx.strokeStyle = '#2f7d33';
  ctx.lineWidth = 2.5;
  for (const off of [-14, -4, 6, 16]) {
    ctx.beginPath();
    ctx.moveTo(cx + off, groundY);
    ctx.lineTo(cx + off + 3, groundY - 16 - Math.abs(off) % 7);
    ctx.stroke();
  }
}

function drawAphids(ctx, cx, y, time) {
  const bob = Math.sin(time / 300) * 1.5;
  ctx.fillStyle = '#222';
  for (const [dx, dy] of [[-8, 0], [0, -4], [8, 0], [-3, 4], [4, 4]]) {
    ellipse(ctx, cx + dx, y + dy + bob, 2.5, 2.5);
  }
  ctx.fillStyle = '#d92626';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('!', cx + 16, y - 6);
}

function drawScarecrow(ctx, x, y, time) {
  const sway = Math.sin(time / 900) * 0.03;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(sway);
  ctx.strokeStyle = '#7a5230';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, -58);
  ctx.lineTo(0, 10);
  ctx.moveTo(-26, -34);
  ctx.lineTo(26, -34);
  ctx.stroke();
  ctx.fillStyle = '#e8b64c';
  ellipse(ctx, 0, -66, 13, 13);
  ctx.fillStyle = '#c94f2e';
  ctx.beginPath();
  ctx.moveTo(-16, -76);
  ctx.lineTo(16, -76);
  ctx.lineTo(10, -88);
  ctx.lineTo(-10, -88);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#4a7d3a';
  ctx.fillRect(-26, -36, 52, 30);
  ctx.restore();
  ctx.fillStyle = '#3f9e4d';
  for (const [dx, dy] of [[-30, 14], [30, 12], [-24, 20], [24, 20]]) {
    leaf(ctx, x + dx, y + dy, 16, 0.4, '#57b368');
  }
}

function drawPond(ctx, x, y, time) {
  ctx.fillStyle = '#7cc4e8';
  ellipse(ctx, x, y, 46, 20);
  ctx.fillStyle = '#a5d8f2';
  ellipse(ctx, x - 8, y - 3, 30, 10);
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 2;
  const w = (time / 900) % 1;
  ctx.beginPath();
  ctx.ellipse(x, y, 12 + w * 26, 5 + w * 11, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#5da85f';
  ellipse(ctx, x - 30, y - 8, 10, 5);
  ellipse(ctx, x + 32, y + 4, 9, 4);
}

function drawWateringCan(ctx, x, y, tilt = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.fillStyle = '#2f7fc2';
  roundRect(ctx, -16, -12, 30, 24, 6);
  ctx.fill();
  ctx.fillStyle = '#2f7fc2';
  ctx.beginPath();
  ctx.moveTo(14, -6);
  ctx.lineTo(30, -14);
  ctx.lineTo(30, -8);
  ctx.lineTo(14, 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8ec6ee';
  ellipse(ctx, 32, -14, 5, 4);
  ctx.strokeStyle = '#1e5a8a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(-16, 0, 10, Math.PI * 0.6, Math.PI * 1.5);
  ctx.stroke();
  ctx.fillStyle = '#ffd94d';
  ellipse(ctx, 0, -14, 6, 3);
  ctx.restore();
}

function drawToolGhost(ctx, tool, cropId, x, y) {
  ctx.save();
  ctx.globalAlpha = 0.95;
  if (tool === 'can') {
    drawWateringCan(ctx, x, y, -0.15);
    ctx.fillStyle = '#5aa9e6';
    for (let i = 0; i < 3; i++) {
      ellipse(ctx, x + 34 + i * 4, y + 2 + i * 9, 2.5, 3.5);
    }
  } else if (tool === 'hoe') {
    ctx.strokeStyle = '#7a5230';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x - 12, y + 12);
    ctx.lineTo(x + 12, y - 12);
    ctx.stroke();
    ctx.fillStyle = '#9aa3ab';
    ctx.beginPath();
    ctx.moveTo(x + 12, y - 12);
    ctx.lineTo(x + 24, y - 6);
    ctx.lineTo(x + 16, y + 2);
    ctx.closePath();
    ctx.fill();
  } else if (tool === 'seed') {
    const def = cropId ? CROPS[cropId] : CROPS.radish;
    ctx.fillStyle = '#f2e3c2';
    roundRect(ctx, x - 13, y - 16, 26, 32, 4);
    ctx.fill();
    ctx.strokeStyle = '#c9a86a';
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 13, y - 16, 26, 32);
    ctx.fillStyle = def.fruit;
    ellipse(ctx, x, y + 2, 7, 7);
    ctx.fillStyle = def.leaf;
    ellipse(ctx, x, y - 8, 6, 4);
  } else if (tool === 'harvest') {
    ctx.strokeStyle = '#8a6b3f';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y + 2, 14, 0, Math.PI);
    ctx.stroke();
    ctx.fillStyle = '#e2492f';
    ellipse(ctx, x - 5, y - 2, 5, 5);
    ctx.fillStyle = '#f7c531';
    ellipse(ctx, x + 5, y - 2, 5, 5);
  } else if (tool === 'weed') {
    ctx.strokeStyle = '#7a5230';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x - 10, y + 10);
    ctx.lineTo(x + 10, y - 10);
    ctx.stroke();
    ctx.fillStyle = '#2f7d33';
    for (const [dx, dy] of [[-4, -8], [2, -12], [8, -6]]) {
      leaf(ctx, x + dx, y + dy, 12, 0.3, '#3f9e4d');
    }
  }
  ctx.restore();
}

export function drawGarden(ctx, world, input, tool, selectedCrop, time) {
  const layout = gardenLayout();
  drawSky(ctx, world, time);
  // Fence around the beds.
  ctx.strokeStyle = '#8a6b3f';
  ctx.lineWidth = 6;
  ctx.strokeRect(layout.x0 - 16, layout.y0 - 16, GRID_COLS * (layout.plotW + layout.gap) - layout.gap + 32, GRID_ROWS * (layout.plotH + layout.gap) - layout.gap + 32);
  ctx.fillStyle = '#a9825a';
  for (let i = 0; i <= GRID_COLS; i++) {
    const fx = layout.x0 - 16 + i * ((GRID_COLS * (layout.plotW + layout.gap) - layout.gap + 32) / GRID_COLS);
    ctx.fillRect(fx - 3, layout.y0 - 22, 6, 12);
    ctx.fillRect(fx - 3, layout.y0 + GRID_ROWS * (layout.plotH + layout.gap) - layout.gap + 10, 6, 12);
  }
  // Dirt path along the bottom.
  ctx.fillStyle = '#d9b380';
  roundRect(ctx, layout.x0 - 16, 522, GRID_COLS * (layout.plotW + layout.gap) - layout.gap + 32, 34, 10);
  ctx.fill();
  ctx.fillStyle = '#c9a06a';
  for (let i = 0; i < 8; i++) {
    ellipse(ctx, layout.x0 + 30 + i * 96, 539, 14, 7);
  }
  // Decorations at the garden's right edge.
  drawScarecrow(ctx, 892, 500, time);
  drawPond(ctx, 888, 150, time);
  ctx.fillStyle = '#e2492f';
  for (const [fx, fy] of [[858, 210], [918, 225], [884, 245]]) {
    ellipse(ctx, fx, fy, 5, 5);
    ctx.fillStyle = '#3f9e4d';
    ellipse(ctx, fx, fy + 8, 7, 3);
    ctx.fillStyle = '#e2492f';
  }
  // The beds.
  const hovered = input.mouseIn ? plotIndexAtLayout(layout, input.mouseX, input.mouseY) : -1;
  for (let i = 0; i < world.plots.length; i++) {
    const pos = drawPlot(ctx, world, world.plots[i], i, layout, time);
    if (i === hovered) {
      ctx.save();
      ctx.strokeStyle = '#ffd94d';
      ctx.lineWidth = 3;
      roundRect(ctx, pos.x - 2, pos.y - 2, layout.plotW + 4, layout.plotH + 4, 12);
      ctx.stroke();
      ctx.restore();
    }
  }
  // The tool in hand follows the mouse.
  if (input.mouseIn && !world.over) {
    drawToolGhost(ctx, tool, selectedCrop, input.mouseX, input.mouseY - 10);
  }
  // Season tint, barely there, so the palette shifts with the year.
  const tints = { Spring: 'rgba(255, 170, 200, 0.05)', Summer: 'rgba(255, 220, 90, 0.05)', Autumn: 'rgba(230, 120, 40, 0.06)', Winter: 'rgba(150, 190, 240, 0.08)' };
  ctx.fillStyle = tints[seasonName(world)];
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  if (world.paused) {
    ctx.fillStyle = 'rgba(20, 30, 20, 0.45)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Paused — press P to carry on', CANVAS_W / 2, CANVAS_H / 2);
  }
}

export function plotIndexAtLayout(layout, x, y) {
  for (let row = 0; row < GRID_ROWS; row++) {
    for (let col = 0; col < GRID_COLS; col++) {
      const px = layout.x0 + col * (layout.plotW + layout.gap);
      const py = layout.y0 + row * (layout.plotH + layout.gap);
      if (x >= px && x < px + layout.plotW && y >= py && y < py + layout.plotH) {
        return row * GRID_COLS + col;
      }
    }
  }
  return -1;
}
