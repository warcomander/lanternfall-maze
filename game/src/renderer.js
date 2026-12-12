// Board renderer: stone floor, thick leafy hedges, fog of war, the dotted
// trail of where you have walked, and every actor. The palette is a deep
// night blue against hedge green so the golden gate is always the first
// thing the eye finds, even shrunk into a contact sheet.

import { cellXY } from './maze-generator.js';
import { edgeKey } from './pathfinding.js';
import { drawKeeper, drawSentinel, drawGoldenKey, drawGem, drawExitGate, drawLockedDoor } from './characters.js';
import { drawMinimap, roundRect, currentFogRadius } from './fog-and-minimap.js';
import { drawTopHud, drawSidePanel, drawMenu, drawPause, drawLevelComplete, drawVictory, drawGameOver } from './hud-and-screens.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;
const BOARD = { x: 28, y: 92, w: 852, h: 600 };
const PANEL_X = 904;
const PANEL_W = 348;

export function boardGeometry(game) {
  const cell = Math.min(BOARD.w / game.maze.cols, BOARD.h / game.maze.rows);
  const w = cell * game.maze.cols;
  const h = cell * game.maze.rows;
  return { cell, x: BOARD.x + (BOARD.w - w) / 2, y: BOARD.y + (BOARD.h - h) / 2, w, h };
}

export function cellAtPixel(game, px, py) {
  const g = boardGeometry(game);
  const cx = Math.floor((px - g.x) / g.cell);
  const cy = Math.floor((py - g.y) / g.cell);
  if (cx < 0 || cy < 0 || cx >= game.maze.cols || cy >= game.maze.rows) return -1;
  return cy * game.maze.cols + cx;
}

function hash2(x, y, seed) {
  let h = (x * 374761393 + y * 668265263 + seed * 974634) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function drawBackground(ctx, game) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, (game.palette || game.level.theme).sky);
  grad.addColorStop(1, '#0a1024');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = 'rgba(255,255,255,.75)';
  for (let i = 0; i < 90; i++) {
    const x = hash2(i, 7, 3) * VIEW_W;
    const y = hash2(i, 13, 5) * VIEW_H;
    const twinkle = 0.4 + 0.6 * Math.abs(Math.sin(game.time * 1.4 + i));
    ctx.globalAlpha = twinkle * 0.7;
    ctx.beginPath(); ctx.arc(x, y, hash2(i, 3, 9) * 1.8 + 0.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Moon.
  const moon = ctx.createRadialGradient(1218, 52, 4, 1218, 52, 60);
  moon.addColorStop(0, 'rgba(255,246,214,.9)');
  moon.addColorStop(0.35, 'rgba(255,246,214,.25)');
  moon.addColorStop(1, 'rgba(255,246,214,0)');
  ctx.fillStyle = moon;
  ctx.beginPath(); ctx.arc(1218, 52, 60, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fdf3d0';
  ctx.beginPath(); ctx.arc(1218, 52, 21, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = (game.palette || game.level.theme).sky;
  ctx.beginPath(); ctx.arc(1209, 46, 18, 0, Math.PI * 2); ctx.fill();
}

function drawFloorAndDeco(ctx, game, g) {
  const { maze, level } = game;
  const theme = game.palette || level.theme;
  for (let y = 0; y < maze.rows; y++) for (let x = 0; x < maze.cols; x++) {
    ctx.fillStyle = (x + y) % 2 ? theme.floorA : theme.floorB;
    ctx.fillRect(g.x + x * g.cell, g.y + y * g.cell, g.cell + 0.5, g.cell + 0.5);
    const r = hash2(x, y, maze.seed % 997);
    const cx = g.x + (x + 0.5) * g.cell;
    const cy = g.y + (y + 0.5) * g.cell;
    if (r > 0.86) {
      if (theme.deco === 'flower') {
        ctx.fillStyle = ['#f9a8d4', '#fde68a', '#c4b5fd'][Math.floor(r * 30) % 3];
        for (let p = 0; p < 5; p++) {
          const a = (p / 5) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(cx + Math.cos(a) * g.cell * 0.09, cy + Math.sin(a) * g.cell * 0.09, g.cell * 0.07, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#fff7d6';
        ctx.beginPath(); ctx.arc(cx, cy, g.cell * 0.05, 0, Math.PI * 2); ctx.fill();
      } else if (theme.deco === 'cactus') {
        ctx.fillStyle = '#2e7d4f';
        ctx.beginPath(); ctx.roundRect(cx - g.cell * 0.07, cy - g.cell * 0.24, g.cell * 0.14, g.cell * 0.42, g.cell * 0.07); ctx.fill();
        ctx.beginPath(); ctx.roundRect(cx - g.cell * 0.22, cy - g.cell * 0.12, g.cell * 0.1, g.cell * 0.2, g.cell * 0.05); ctx.fill();
        ctx.beginPath(); ctx.roundRect(cx + g.cell * 0.12, cy - g.cell * 0.18, g.cell * 0.1, g.cell * 0.24, g.cell * 0.05); ctx.fill();
        ctx.fillStyle = '#f9a8d4';
        ctx.beginPath(); ctx.arc(cx, cy - g.cell * 0.27, g.cell * 0.06, 0, Math.PI * 2); ctx.fill();
      } else if (theme.deco === 'tree') {
        ctx.fillStyle = '#6e4a26';
        ctx.fillRect(cx - g.cell * 0.04, cy + g.cell * 0.02, g.cell * 0.08, g.cell * 0.2);
        ctx.fillStyle = '#3f9e4d';
        for (const [ox, oy, rr] of [[0, -0.14, 0.2], [-0.14, 0.02, 0.15], [0.14, 0.02, 0.15]]) {
          ctx.beginPath(); ctx.arc(cx + ox * g.cell, cy + oy * g.cell, rr * g.cell, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = '#ffd166';
        ctx.beginPath(); ctx.arc(cx + g.cell * 0.08, cy - g.cell * 0.1, g.cell * 0.04, 0, Math.PI * 2); ctx.fill();
      } else if (theme.deco === 'neon') {
        ctx.strokeStyle = r > 0.93 ? '#f0abfc' : '#22d3ee';
        ctx.lineWidth = Math.max(1.6, g.cell * 0.05);
        ctx.beginPath(); ctx.arc(cx, cy, g.cell * 0.14, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(cx, cy, g.cell * 0.045, 0, Math.PI * 2); ctx.fill();
      } else if (theme.deco === 'mushroom') {
        ctx.fillStyle = '#e7e5e4';
        ctx.fillRect(cx - g.cell * 0.04, cy, g.cell * 0.08, g.cell * 0.14);
        ctx.fillStyle = '#e11d48';
        ctx.beginPath(); ctx.arc(cx, cy, g.cell * 0.15, Math.PI, 0); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(cx - g.cell * 0.06, cy - g.cell * 0.07, g.cell * 0.035, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(203,213,225,.5)';
        ctx.beginPath();
        ctx.ellipse(cx, cy + g.cell * 0.08, g.cell * 0.16, g.cell * 0.1, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (r < 0.2) {
      ctx.fillStyle = 'rgba(255,255,255,.07)';
      ctx.beginPath();
      ctx.arc(g.x + (x + r * 3) * g.cell, g.y + (y + 0.7) * g.cell, g.cell * 0.05, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = 'rgba(147,178,255,.10)';
  ctx.fillRect(g.x, g.y, g.w, g.h);
  // Start burrow marker.
  const start = cellXY(maze.cols, maze.start);
  ctx.font = `800 ${Math.max(11, g.cell * 0.32)}px Verdana, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const startLabelX = Math.max(g.x + 34, g.x + (start.x + 0.5) * g.cell);
  ctx.fillStyle = 'rgba(6,40,24,.85)';
  roundRect(ctx, startLabelX - 32, g.y + (start.y + 0.68) * g.cell - 11, 64, 22, 11); ctx.fill();
  ctx.fillStyle = '#4ade80';
  ctx.fillText('START', startLabelX, g.y + (start.y + 0.68) * g.cell + 1);
}

function drawTrailChalkHint(ctx, game, g) {
  const centre = (id, insetFactor = 0.52) => {
    const { x, y } = cellXY(game.maze.cols, id);
    return [g.x + (x + 0.5) * g.cell, g.y + (y + 0.5) * g.cell];
  };
  // Dotted path of where the keeper has walked.
  ctx.fillStyle = 'rgba(255,214,120,.75)';
  for (const id of game.trail) {
    const [cx, cy] = centre(id);
    ctx.beginPath(); ctx.arc(cx, cy, Math.max(2, g.cell * 0.07), 0, Math.PI * 2); ctx.fill();
  }
  // Chalk crosses the player dropped at forks.
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(2, g.cell * 0.08); ctx.lineCap = 'round';
  for (const id of game.chalk) {
    const [cx, cy] = centre(id);
    const r = g.cell * 0.2;
    ctx.beginPath();
    ctx.moveTo(cx - r, cy - r); ctx.lineTo(cx + r, cy + r);
    ctx.moveTo(cx + r, cy - r); ctx.lineTo(cx - r, cy + r);
    ctx.stroke();
  }
  // Hint: a glowing route ribbon that fades.
  if (game.hintPath && game.time < game.hintUntil) {
    ctx.strokeStyle = 'rgba(94,234,212,.95)';
    ctx.lineWidth = Math.max(3, g.cell * 0.16);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.setLineDash([g.cell * 0.3, g.cell * 0.22]);
    ctx.beginPath();
    game.hintPath.forEach((id, i) => {
      const [cx, cy] = centre(id);
      if (i === 0) ctx.moveTo(cx, cy); else ctx.lineTo(cx, cy);
    });
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // Hover target ring for mouse play.
  if (game.hoverCell >= 0 && game.screen === 'playing') {
    const [cx, cy] = centre(game.hoverCell);
    ctx.strokeStyle = 'rgba(255,255,255,.8)';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(cx, cy, g.cell * 0.36, 0, Math.PI * 2); ctx.stroke();
  }
}

function drawItemsAndGate(ctx, game, g) {
  const centre = (id, insetFactor = 0.52) => {
    const { x, y } = cellXY(game.maze.cols, id);
    // Clamp inside the board so corner items (the gate, a key) never clip.
    const inset = g.cell * insetFactor;
    return [
      Math.max(g.x + inset, Math.min(g.x + g.w - inset, g.x + (x + 0.5) * g.cell)),
      Math.max(g.y + inset, Math.min(g.y + g.h - inset, g.y + (y + 0.5) * g.cell)),
    ];
  };
  for (const gem of game.maze.gems) {
    if (gem.taken || !game.explored.has(gem.cell)) continue;
    const [cx, cy] = centre(gem.cell);
    drawGem(ctx, cx, cy, g.cell * 0.72, game.time);
  }
  for (const key of game.maze.keys) {
    if (key.taken || !game.explored.has(key.cell)) continue;
    const [cx, cy] = centre(key.cell);
    drawGoldenKey(ctx, cx, cy, g.cell * 0.95, game.time);
  }
  const [ex, ey] = centre(game.maze.exit, 0.82);
  const anyLocked = [...game.maze.doors.values()].some((d) => !d.open);
  drawExitGate(ctx, ex, ey, g.cell * 1.5, game.time, false);
  ctx.fillStyle = '#fff7d6';
  ctx.font = `900 ${Math.max(12, g.cell * 0.36)}px Verdana, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.strokeStyle = 'rgba(120,53,15,.9)'; ctx.lineWidth = 4;
  ctx.strokeText(anyLocked ? 'EXIT 🔒' : 'EXIT ★', ex - g.cell * 0.72, ey + g.cell * 0.55);
  ctx.fillText(anyLocked ? 'EXIT 🔒' : 'EXIT ★', ex - g.cell * 0.72, ey + g.cell * 0.55);
}

function drawHedges(ctx, game, g) {
  const { maze, level } = game;
  const theme = game.palette || level.theme;
  const segments = [];
  for (let y = 0; y < maze.rows; y++) for (let x = 0; x < maze.cols; x++) {
    const id = y * maze.cols + x;
    const px = g.x + x * g.cell; const py = g.y + y * g.cell;
    const wall = (nx, ny, x1, y1, x2, y2) => {
      const outside = nx < 0 || ny < 0 || nx >= maze.cols || ny >= maze.rows;
      if (outside || !maze.open.has(edgeKey(id, ny * maze.cols + nx))) segments.push([x1, y1, x2, y2]);
    };
    wall(x + 1, y, px + g.cell, py, px + g.cell, py + g.cell);
    wall(x, y + 1, px, py + g.cell, px + g.cell, py + g.cell);
    if (x === 0) segments.push([px, py, px, py + g.cell]);
    if (y === 0) segments.push([px, py, px + g.cell, py]);
  }
  ctx.lineCap = 'round';
  // Dark under-stroke, leafy body, bright top edge: hedges with volume.
  for (const [width, color] of [[0.44, theme.hedgeDark], [0.35, theme.hedge], [0.17, theme.hedgeTop]]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(3, g.cell * width);
    ctx.beginPath();
    for (const [x1, y1, x2, y2] of segments) { ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); }
    ctx.stroke();
  }
  // Leaf speckles and occasional berries along the hedges.
  for (const [x1, y1, x2, y2] of segments) {
    const r = hash2(Math.round(x1), Math.round(y1), 17);
    if (r < 0.45) continue;
    const t = 0.25 + r * 0.5;
    const lx = x1 + (x2 - x1) * t; const ly = y1 + (y2 - y1) * t;
    ctx.fillStyle = r > 0.9 ? '#fb7185' : 'rgba(187,247,208,.8)';
    ctx.beginPath(); ctx.arc(lx, ly, Math.max(1.6, g.cell * 0.055), 0, Math.PI * 2); ctx.fill();
  }
}

function drawDoors(ctx, game, g) {
  for (const door of game.maze.doors.values()) {
    if (door.open) continue;
    const a = cellXY(game.maze.cols, door.a);
    const b = cellXY(game.maze.cols, door.b);
    const cx = g.x + ((a.x + b.x) / 2 + 0.5) * g.cell;
    const cy = g.y + ((a.y + b.y) / 2 + 0.5) * g.cell;
    drawLockedDoor(ctx, cx, cy, g.cell * 1.22, a.x !== b.x, game.keysHeld.has(door.index), game.time);
  }
}

function drawFog(ctx, game, g) {
  const { maze } = game;
  const radius = currentFogRadius(game);
  for (let y = 0; y < maze.rows; y++) for (let x = 0; x < maze.cols; x++) {
    const dist = Math.hypot(x - game.player.x, y - game.player.y);
    if (dist <= radius - 0.6) continue;
    const explored = game.explored.has(y * maze.cols + x);
    const fade = Math.min(1, (dist - (radius - 0.6)) / 1.8);
    const alpha = fade * (explored ? 0.26 : 0.52);
    if (alpha <= 0.01) continue;
    ctx.fillStyle = `rgba(7,11,30,${alpha.toFixed(3)})`;
    ctx.fillRect(g.x + x * g.cell - 0.5, g.y + y * g.cell - 0.5, g.cell + 1, g.cell + 1);
  }
  // Lantern light pool.
  const px = g.x + (game.player.x + 0.5) * g.cell;
  const py = g.y + (game.player.y + 0.5) * g.cell;
  const pool = ctx.createRadialGradient(px, py, g.cell * 0.4, px, py, g.cell * radius);
  pool.addColorStop(0, 'rgba(255,196,86,.30)');
  pool.addColorStop(0.7, 'rgba(255,196,86,.10)');
  pool.addColorStop(1, 'rgba(255,196,86,0)');
  ctx.fillStyle = pool;
  ctx.beginPath(); ctx.arc(px, py, g.cell * radius, 0, Math.PI * 2); ctx.fill();
  // Exit beacon pierces the fog: the goal is always findable.
  const exit = cellXY(maze.cols, maze.exit);
  const ex = g.x + (exit.x + 0.5) * g.cell;
  const ey = g.y + (exit.y + 0.5) * g.cell;
  const beam = ctx.createLinearGradient(ex, ey - g.cell * 2.4, ex, ey);
  beam.addColorStop(0, 'rgba(255,224,138,0)');
  beam.addColorStop(1, 'rgba(255,224,138,.5)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(ex - g.cell * 0.12, ey);
  ctx.lineTo(ex - g.cell * 0.5, ey - g.cell * 2.4);
  ctx.lineTo(ex + g.cell * 0.5, ey - g.cell * 2.4);
  ctx.lineTo(ex + g.cell * 0.12, ey);
  ctx.closePath(); ctx.fill();
}

function drawActors(ctx, game, g) {
  for (const sentinel of game.sentinels) {
    if (!game.explored.has(sentinel.cell)) continue;
    const from = cellXY(game.maze.cols, sentinel.fromCell);
    const to = cellXY(game.maze.cols, sentinel.cell);
    const t = sentinel.moveT;
    const sx = g.x + (from.x + (to.x - from.x) * t + 0.5) * g.cell;
    const sy = g.y + (from.y + (to.y - from.y) * t + 0.5) * g.cell;
    drawSentinel(ctx, sx, sy, g.cell * 1.02, sentinel.alert, game.time + sentinel.index);
  }
  const px = g.x + (game.player.x + 0.5) * g.cell;
  const py = g.y + (game.player.y + 0.5) * g.cell;
  const moving = game.player.moveT < 1;
  const bob = moving ? -Math.abs(Math.sin(game.time * 14)) * g.cell * 0.08 : Math.sin(game.time * 2.6) * g.cell * 0.025;
  if (game.invulnerable > 0 && Math.floor(game.time * 10) % 2 === 0) ctx.globalAlpha = 0.45;
  drawKeeper(ctx, px, py, g.cell * 1.18, game.character, game.player.facing, bob, game.time);
  ctx.globalAlpha = 1;
}

function drawParticlesAndFloaters(ctx, game, g) {
  for (const p of game.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const f of game.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.age / 1.4);
    ctx.font = '900 24px Verdana, sans-serif';
    ctx.strokeStyle = 'rgba(30,20,5,.85)'; ctx.lineWidth = 5;
    ctx.strokeText(f.text, f.x, f.y - f.age * 42);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y - f.age * 42);
  }
  ctx.globalAlpha = 1;
}

function drawMessage(ctx, game, g) {
  if (!game.message || game.time > game.messageUntil) return;
  ctx.save();
  ctx.font = '800 24px Georgia, serif';
  const w = ctx.measureText(game.message).width + 56;
  const x = g.x + (g.w - w) / 2;
  const y = g.y + g.h - 62;
  ctx.fillStyle = 'rgba(247,234,208,.96)';
  roundRect(ctx, x, y, w, 48, 24); ctx.fill();
  ctx.strokeStyle = '#b98d4f'; ctx.lineWidth = 2.6; ctx.stroke();
  ctx.fillStyle = '#3d2a10';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(game.message, g.x + g.w / 2, y + 25);
  ctx.restore();
}

export function drawGame(ctx, game) {
  game.buttons = [];
  drawBackground(ctx, game);
  if (game.screen === 'menu') {
    drawMenu(ctx, game);
    return;
  }
  const g = boardGeometry(game);
  ctx.save();
  if (game.shake > 0) {
    ctx.translate((Math.random() - 0.5) * game.shake * 14, (Math.random() - 0.5) * game.shake * 14);
  }
  // Board frame.
  ctx.fillStyle = 'rgba(6,10,26,.9)';
  roundRect(ctx, g.x - 14, g.y - 14, g.w + 28, g.h + 28, 20); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,.45)'; ctx.lineWidth = 2.6; ctx.stroke();
  ctx.save();
  roundRect(ctx, g.x, g.y, g.w, g.h, 12); ctx.clip();
  drawFloorAndDeco(ctx, game, g);
  drawTrailChalkHint(ctx, game, g);
  drawHedges(ctx, game, g);
  drawFog(ctx, game, g);
  drawItemsAndGate(ctx, game, g);
  drawDoors(ctx, game, g);
  drawActors(ctx, game, g);
  drawParticlesAndFloaters(ctx, game, g);
  ctx.restore();
  drawMessage(ctx, game, g);
  ctx.restore();

  drawTopHud(ctx, game);
  drawMinimap(ctx, game, { x: PANEL_X, y: 92, w: PANEL_W, h: 224 });
  drawSidePanel(ctx, game, { x: PANEL_X, y: 326, w: PANEL_W });

  if (game.screen === 'paused') drawPause(ctx, game);
  else if (game.screen === 'levelComplete') drawLevelComplete(ctx, game);
  else if (game.screen === 'victory') drawVictory(ctx, game);
  else if (game.screen === 'gameOver') drawGameOver(ctx, game);
}
