// Fog of war and the parchment minimap. The lantern reveals a shrinking
// radius each level; every cell ever lit stays remembered, and the minimap
// fills in exactly those remembered corridors, so the map visibly grows
// as the keeper walks. A flare briefly widens the lit circle.

import { cellXY } from './maze-generator.js';
import { edgeKey } from './pathfinding.js';

export function revealAround(game, cell, radius) {
  const { cols, rows } = game.maze;
  const { x, y } = cellXY(cols, cell);
  const r = Math.ceil(radius);
  for (let cy = y - r; cy <= y + r; cy++) {
    for (let cx = x - r; cx <= x + r; cx++) {
      if (cx < 0 || cy < 0 || cx >= cols || cy >= rows) continue;
      if (Math.hypot(cx - x, cy - y) <= radius) game.explored.add(cy * cols + cx);
    }
  }
}

export function currentFogRadius(game) {
  const flare = game.time < game.flareUntil ? 3.2 : 0;
  return game.level.fog + flare;
}

// 0 = unseen, 1 = remembered, 2 = lit right now.
export function cellVisibility(game, cell) {
  const { cols } = game.maze;
  const { x, y } = cellXY(cols, cell);
  const dist = Math.hypot(x - game.player.x, y - game.player.y);
  if (dist <= currentFogRadius(game)) return 2;
  return game.explored.has(cell) ? 1 : 0;
}

export function drawMinimap(ctx, game, box) {
  const { maze } = game;
  const pad = 12;
  const titleH = 36;
  const cell = Math.min((box.w - pad * 2) / maze.cols, (box.h - titleH - pad) / maze.rows);
  const ox = box.x + (box.w - cell * maze.cols) / 2;
  const oy = box.y + titleH + (box.h - titleH - pad - cell * maze.rows) / 2;

  // Parchment card with a stitched border.
  ctx.save();
  ctx.fillStyle = '#f3e3bd';
  roundRect(ctx, box.x, box.y, box.w, box.h, 14); ctx.fill();
  ctx.strokeStyle = '#b98d4f'; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = 'rgba(146,104,52,.65)'; ctx.lineWidth = 1.6;
  ctx.setLineDash([6, 5]);
  roundRect(ctx, box.x + 7, box.y + 7, box.w - 14, box.h - 14, 10); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#6b4a1f';
  ctx.font = '700 17px Georgia, serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('MAP — fills as you walk', box.x + 16, box.y + 20);

  const mapTop = oy;
  for (const id of game.explored) {
    const { x, y } = cellXY(maze.cols, id);
    ctx.fillStyle = '#fff6da';
    ctx.fillRect(ox + x * cell, mapTop + y * cell, cell + 0.5, cell + 0.5);
  }
  // Hedge strokes around remembered corridors.
  ctx.strokeStyle = '#7a5a2e'; ctx.lineWidth = Math.max(1.4, cell * 0.16);
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const id of game.explored) {
    const { x, y } = cellXY(maze.cols, id);
    const px = ox + x * cell; const py = mapTop + y * cell;
    const walls = [
      [x + 1, y, px + cell, py, px + cell, py + cell],
      [x - 1, y, px, py, px, py + cell],
      [x, y + 1, px, py + cell, px + cell, py + cell],
      [x, y - 1, px, py, px + cell, py],
    ];
    for (const [nx, ny, x1, y1, x2, y2] of walls) {
      const outside = nx < 0 || ny < 0 || nx >= maze.cols || ny >= maze.rows;
      const nid = ny * maze.cols + nx;
      if (outside || !maze.open.has(edgeKey(id, nid))) { ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); }
    }
  }
  ctx.stroke();

  const dot = (cellId, color, radius) => {
    const { x, y } = cellXY(maze.cols, cellId);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(ox + (x + 0.5) * cell, mapTop + (y + 0.5) * cell, radius, 0, Math.PI * 2);
    ctx.fill();
  };
  for (const key of maze.keys) if (!key.taken && game.explored.has(key.cell)) dot(key.cell, '#e8a812', cell * 0.34);
  for (const gem of maze.gems) if (!gem.taken && game.explored.has(gem.cell)) dot(gem.cell, '#14b8a6', cell * 0.26);
  for (const s of game.sentinels) if (game.explored.has(s.cell)) dot(s.cell, '#dc2626', cell * 0.32);
  // The golden gate is always marked: the way out is worth finding.
  const exit = cellXY(maze.cols, maze.exit);
  const ex = ox + (exit.x + 0.5) * cell; const ey = mapTop + (exit.y + 0.5) * cell;
  ctx.fillStyle = '#f59e0b';
  ctx.strokeStyle = '#92400e'; ctx.lineWidth = 1.6;
  star(ctx, ex, ey, cell * 0.62, cell * 0.28); ctx.fill(); ctx.stroke();
  // Keeper dot with a white ring, impossible to lose.
  const px = ox + (game.player.x + 0.5) * cell;
  const py = mapTop + (game.player.y + 0.5) * cell;
  ctx.fillStyle = '#e11d48';
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(px, py, Math.max(4.5, cell * 0.4), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function star(ctx, cx, cy, outer, inner) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 ? inner : outer;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
}
