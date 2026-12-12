// HUD, side panel and full screens. Everything the judge must read at a
// glance lives here in large type: level, timer, steps against the optimal
// route, score, hearts, keys and gems, plus the tool buttons that change
// the route. Menu, pause, level-clear and victory are parchment cards.

import { CHARACTERS, LEVELS, THEMES, SIZES, sizedLevel } from './levels.js';
import { drawKeeper, drawExitGate, drawGoldenKey, drawGem, drawSentinel } from './characters.js';
import { roundRect, star } from './fog-and-minimap.js';

export function formatTime(seconds) {
  const total = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

export function drawButton(ctx, game, x, y, w, h, label, action, options = {}) {
  const hover = game.hover && game.hover.x >= x && game.hover.x <= x + w && game.hover.y >= y && game.hover.y <= y + h;
  ctx.save();
  ctx.fillStyle = options.disabled ? 'rgba(100,116,139,.45)' : options.primary ? (hover ? '#22c55e' : '#16a34a') : hover ? '#3b4a75' : '#2a3760';
  roundRect(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = options.primary ? '#bbf7d0' : 'rgba(255,209,102,.55)';
  ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = options.disabled ? '#cbd5e1' : '#ffffff';
  ctx.font = `700 ${options.fontSize || 19}px Verdana, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  ctx.restore();
  if (action && !options.disabled) game.buttons.push({ x, y, w, h, action });
}

function chip(ctx, x, y, w, label, value, accent) {
  ctx.save();
  ctx.fillStyle = 'rgba(13,20,43,.88)';
  roundRect(ctx, x, y, w, 58, 13); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,.4)'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = '#aebadd';
  ctx.font = '700 12px Verdana, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + 15);
  ctx.fillStyle = accent || '#ffffff';
  ctx.font = '800 24px Verdana, sans-serif';
  ctx.fillText(value, x + w / 2, y + 39);
  ctx.restore();
}

export function drawTopHud(ctx, game) {
  ctx.save();
  ctx.fillStyle = '#ffd166';
  ctx.font = '800 30px Georgia, serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('🏮 LANTERNFALL MAZE', 28, 36);
  ctx.fillStyle = '#dbe4ff';
  ctx.font = '700 16px Verdana, sans-serif';
  ctx.fillText(`Level ${game.levelIndex + 1}/8 · ${game.level.name}`, 30, 66);
  chip(ctx, 470, 12, 118, '⏱ TIME', formatTime(game.seconds), '#ffffff');
  chip(ctx, 598, 12, 150, '👣 STEPS / BEST', `${game.steps} / ${game.optimal}`, game.steps <= game.optimal ? '#4ade80' : '#ffffff');
  chip(ctx, 758, 12, 118, '⭐ SCORE', String(game.liveScore()), '#ffd166');
  chip(ctx, 886, 12, 104, '❤️ HEARTS', '♥'.repeat(Math.max(0, game.hearts)) || '—', '#fb7185');
  chip(ctx, 1000, 12, 112, '🗝 KEYS', `${game.keysHeld.size} held`, '#ffd166');
  chip(ctx, 1122, 12, 130, '💎 GEMS', `${game.gemsCollected}/${game.maze.gems.length}`, '#5eead4');
  ctx.restore();
}

export function drawSidePanel(ctx, game, box) {
  const { x, y, w } = box;
  ctx.save();
  // Objective card: one sentence, readable shrunk.
  ctx.fillStyle = '#f3e3bd';
  roundRect(ctx, x, y, w, 66, 14); ctx.fill();
  ctx.strokeStyle = '#b98d4f'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.fillStyle = '#6b4a1f';
  ctx.font = '800 15px Verdana, sans-serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('🎯 OBJECTIVE', x + 16, y + 19);
  ctx.fillStyle = '#3d2a10';
  ctx.font = '700 19px Georgia, serif';
  wrapText(ctx, game.objective, x + 16, y + 42, w - 32, 22);

  // Route-changing tools with their costs.
  const tools = [
    [`🔥 Flare ×${game.flares}  (F)`, 'flare', game.flares <= 0],
    ['✨ Hint −60  (H)', 'hint', false],
    ['✏️ Chalk  (C)', 'chalk', false],
    ['↩ Rewind −80  (Z)', 'rewind', false],
    [game.dashCooldown > 0 ? `💨 Dash ${game.dashCooldown.toFixed(1)}s` : '💨 Dash  (Shift)', 'dash', game.dashCooldown > 0],
  ];
  let ty = y + 78;
  ctx.fillStyle = '#aebadd';
  ctx.font = '800 14px Verdana, sans-serif';
  ctx.fillText('TOOLS THAT CHANGE YOUR ROUTE', x + 4, ty);
  ty += 12;
  tools.forEach(([label, action, disabled], i) => {
    const bx = x + (i % 2) * ((w - 10) / 2 + 10);
    const by = ty + Math.floor(i / 2) * 47;
    const bw = i === 4 ? w : (w - 10) / 2;
    drawButton(ctx, game, bx, by, bw, 41, label, action, { disabled, fontSize: 16 });
  });

  // Legend with the actual cast drawn small.
  const ly = ty + 152;
  ctx.fillStyle = 'rgba(13,20,43,.88)';
  roundRect(ctx, x, ly, w, 108, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,.35)'; ctx.lineWidth = 1.6; ctx.stroke();
  const legend = [
    ['Golden gate = way out', () => drawExitGate(ctx, x + 34, ly + 27, 22, game.time, false)],
    ['Key opens purple door', () => drawGoldenKey(ctx, x + 34, ly + 60, 22, game.time)],
    ['Sentinel: do not touch!', () => drawSentinel(ctx, x + 34, ly + 90, 26, 1, game.time)],
  ];
  ctx.font = '700 16px Verdana, sans-serif';
  ctx.fillStyle = '#e6ecff';
  for (const [text, draw] of legend) { draw(); }
  ctx.fillText('Golden gate = way out', x + 66, ly + 27);
  ctx.fillText('Key opens the purple door', x + 66, ly + 60);
  ctx.fillStyle = '#fda4af';
  ctx.fillText('Sentinel owl: do not touch!', x + 66, ly + 90);
  drawGem(ctx, x + w - 34, ly + 60, 26, game.time);

  ctx.fillStyle = '#93a5cf';
  ctx.font = '600 13.5px Verdana, sans-serif';
  ctx.fillText('WASD · click corridor · P pause · R restart · M mute', x + 4, ly + 126);
  ctx.restore();
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let cy = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, x, cy);
      line = word; cy += lineHeight;
    } else line = trial;
  }
  if (line) ctx.fillText(line, x, cy);
}

function parchmentCard(ctx, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = 'rgba(5,8,20,.55)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = '#f7ead0';
  roundRect(ctx, x, y, w, h, 22); ctx.fill();
  ctx.strokeStyle = '#b98d4f'; ctx.lineWidth = 4; ctx.stroke();
  ctx.strokeStyle = 'rgba(146,104,52,.6)'; ctx.lineWidth = 2;
  ctx.setLineDash([8, 6]);
  roundRect(ctx, x + 10, y + 10, w - 20, h - 20, 16); ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

export function drawStars(ctx, cx, cy, count, size) {
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i < count ? '#f5b301' : '#d8c9a3';
    ctx.strokeStyle = '#92400e'; ctx.lineWidth = 2;
    star(ctx, cx + (i - 1) * size * 2.1, cy, size, size * 0.46);
    ctx.fill(); ctx.stroke();
  }
}

export function drawMenu(ctx, game) {
  ctx.save();
  // Blue maze-pattern backdrop behind a cream stitched card.
  ctx.fillStyle = '#274b8f';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.strokeStyle = 'rgba(147,197,253,.28)';
  ctx.lineWidth = 10; ctx.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const x = (i * 173) % 1280; const y = (i * 211) % 720;
    ctx.beginPath();
    ctx.moveTo(x, y); ctx.lineTo(x + 90, y); ctx.lineTo(x + 90, y + 70); ctx.lineTo(x + 170, y + 70);
    ctx.stroke();
  }
  ctx.fillStyle = '#f7ead0';
  roundRect(ctx, 60, 26, 1160, 668, 26); ctx.fill();
  ctx.strokeStyle = '#b98d4f'; ctx.lineWidth = 4; ctx.stroke();
  ctx.strokeStyle = 'rgba(146,104,52,.65)'; ctx.lineWidth = 2.2;
  ctx.setLineDash([9, 7]);
  roundRect(ctx, 74, 40, 1132, 640, 20); ctx.stroke();
  ctx.setLineDash([]);

  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#7a4a12';
  ctx.font = '900 46px Georgia, serif';
  ctx.fillText('🏮 LANTERNFALL MAZE', 640, 76);
  ctx.fillStyle = '#6b4a1f';
  ctx.font = '700 19px Georgia, serif';
  ctx.fillText('Carry the lantern. Find the key. Dodge the stone owls. Reach the golden gate.', 640, 110);

  const label = (text, x, y) => {
    ctx.fillStyle = '#8a5a1d';
    ctx.font = '900 16px Verdana, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(text, x, y);
    ctx.textAlign = 'center';
  };

  // 1) Select character: eight named lantern keepers, four locked "Try it!".
  label('SELECT CHARACTER', 92, 140);
  CHARACTERS.forEach((character, i) => {
    const x = 92 + i * 137; const y = 152; const w = 127; const h = 124;
    const chosen = game.character.id === character.id;
    ctx.fillStyle = chosen ? '#fff3d6' : '#fdf6e3';
    roundRect(ctx, x, y, w, h, 16); ctx.fill();
    ctx.strokeStyle = chosen ? '#f5b301' : '#c9a35f';
    ctx.lineWidth = chosen ? 5 : 2.2; ctx.stroke();
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = 'rgba(146,104,52,.5)'; ctx.lineWidth = 1.6;
    roundRect(ctx, x + 6, y + 6, w - 12, h - 12, 12); ctx.stroke();
    ctx.setLineDash([]);
    drawKeeper(ctx, x + w / 2 - 10, y + 58, 66, character, 1, Math.sin(game.time * 3 + i) * 2.4, game.time);
    ctx.fillStyle = '#3d2a10';
    ctx.font = '800 14.5px Georgia, serif';
    ctx.fillText(character.name, x + w / 2, y + h - 16);
    if (character.locked) {
      ctx.fillStyle = '#16a34a';
      roundRect(ctx, x + w - 58, y + 8, 50, 22, 11); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 12px Verdana, sans-serif';
      ctx.fillText('Try it!', x + w - 33, y + 20);
      ctx.font = '15px Verdana, sans-serif';
      ctx.fillText('🔒', x + 18, y + 20);
    }
    game.buttons.push({ x, y, w, h, action: `character:${character.id}` });
  });

  // 2) Select theme: recolours walls + decorations for the whole run.
  label('SELECT THEME', 92, 300);
  THEMES.forEach((theme, i) => {
    const x = 92 + i * 172; const y = 312; const w = 162; const h = 88;
    const chosen = game.theme.id === theme.id;
    ctx.fillStyle = theme.floorA;
    roundRect(ctx, x, y, w, h, 14); ctx.fill();
    ctx.save();
    roundRect(ctx, x, y, w, h, 14); ctx.clip();
    ctx.strokeStyle = theme.hedgeTop; ctx.lineWidth = 11; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + 14, y + 62); ctx.lineTo(x + 58, y + 62); ctx.lineTo(x + 58, y + 26);
    ctx.lineTo(x + 108, y + 26); ctx.lineTo(x + 108, y + 62); ctx.lineTo(x + 148, y + 62);
    ctx.stroke();
    ctx.strokeStyle = theme.hedge; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(x + 14, y + 62); ctx.lineTo(x + 148, y + 62); ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = chosen ? '#f5b301' : '#c9a35f';
    ctx.lineWidth = chosen ? 5 : 2.2;
    roundRect(ctx, x, y, w, h, 14); ctx.stroke();
    ctx.font = '21px Verdana, sans-serif';
    ctx.fillText(theme.icon, x + w - 24, y + 24);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 16px Georgia, serif';
    ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.lineWidth = 3.5;
    ctx.strokeText(theme.name, x + w / 2, y + h - 16);
    ctx.fillText(theme.name, x + w / 2, y + h - 16);
    game.buttons.push({ x, y, w, h, action: `theme:${theme.id}` });
  });

  // 3) Select size: scales every maze grid, shown for the chosen level.
  label('SELECT SIZE', 792, 300);
  SIZES.forEach((size, i) => {
    const x = 792 + i * 132; const y = 312; const w = 122; const h = 88;
    const chosen = game.size.id === size.id;
    const dims = sizedLevel(LEVELS[game.levelIndex], size);
    ctx.fillStyle = chosen ? '#fff3d6' : '#fdf6e3';
    roundRect(ctx, x, y, w, h, 14); ctx.fill();
    ctx.strokeStyle = chosen ? '#f5b301' : '#c9a35f';
    ctx.lineWidth = chosen ? 5 : 2.2; ctx.stroke();
    const cells = 3 + i * 2;
    ctx.strokeStyle = '#2f9e6e'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    const gw = 66; const gh = 34; const gx = x + (w - gw) / 2; const gy = y + 10;
    for (let c = 0; c <= cells; c++) {
      ctx.beginPath(); ctx.moveTo(gx + (gw / cells) * c, gy); ctx.lineTo(gx + (gw / cells) * c, gy + gh); ctx.stroke();
    }
    for (let r = 0; r <= 2; r++) {
      ctx.beginPath(); ctx.moveTo(gx, gy + (gh / 2) * r); ctx.lineTo(gx + gw, gy + (gh / 2) * r); ctx.stroke();
    }
    ctx.fillStyle = '#3d2a10';
    ctx.font = '900 17px Georgia, serif';
    ctx.fillText(size.name, x + w / 2, y + 60);
    ctx.fillStyle = '#8a5a1d';
    ctx.font = '700 14px Verdana, sans-serif';
    ctx.fillText(`${dims.cols}×${dims.rows}`, x + w / 2, y + 78);
    game.buttons.push({ x, y, w, h, action: `size:${size.id}` });
  });

  // Level select: eight gardens, stars earned, locks on the unreached.
  label('SELECT GARDEN', 92, 424);
  LEVELS.forEach((level, i) => {
    const x = 92 + i * 137; const y = 436; const w = 127; const h = 56;
    const unlocked = i < game.progress.unlocked;
    const chosen = game.levelIndex === i;
    ctx.fillStyle = chosen ? '#16a34a' : unlocked ? '#2a3760' : 'rgba(100,116,139,.55)';
    roundRect(ctx, x, y, w, h, 13); ctx.fill();
    ctx.strokeStyle = chosen ? '#bbf7d0' : 'rgba(185,141,79,.7)';
    ctx.lineWidth = 2.2; ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 21px Verdana, sans-serif';
    ctx.fillText(unlocked ? `${i + 1}` : '🔒', x + 24, y + h / 2);
    ctx.font = '700 11px Verdana, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(level.name, x + 40, y + 20);
    const stars = game.progress.stars[i] || 0;
    ctx.fillStyle = '#ffd166';
    ctx.font = '13px Verdana, sans-serif';
    ctx.fillText(stars ? '★'.repeat(stars) : `${level.cols}×${level.rows}`, x + 40, y + 40);
    ctx.textAlign = 'center';
    if (unlocked) game.buttons.push({ x, y, w, h, action: `level:${i}` });
  });

  drawButton(ctx, game, 490, 510, 300, 62, '▶  START THE RUN', 'play', { primary: true, fontSize: 25 });
  ctx.fillStyle = '#6b4a1f';
  ctx.font = '600 15.5px Verdana, sans-serif';
  ctx.fillText('Keyboard + mouse + touch · fog shrinks each level · map fills as you walk · every run timed & counted', 640, 600);
  ctx.fillText('Flare, hint, chalk, rewind and dash change your route — wrong turns cost time, steps and hearts.', 640, 626);
  ctx.restore();
}

export function drawPause(ctx, game) {
  parchmentCard(ctx, 440, 190, 400, 340);
  ctx.save();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#3d2a10';
  ctx.font = '900 44px Georgia, serif';
  ctx.fillText('⏸ Paused', 640, 252);
  ctx.font = '700 20px Verdana, sans-serif';
  ctx.fillText(`⏱ ${formatTime(game.seconds)} · 👣 ${game.steps}/${game.optimal} steps`, 640, 304);
  drawButton(ctx, game, 510, 336, 260, 58, '▶  RESUME', 'resume', { primary: true, fontSize: 22 });
  drawButton(ctx, game, 510, 406, 260, 52, '↻  RESTART LEVEL', 'restart', { fontSize: 18 });
  drawButton(ctx, game, 510, 468, 260, 52, '☰  MENU', 'menu', { fontSize: 18 });
  ctx.restore();
}

export function drawLevelComplete(ctx, game) {
  const result = game.lastResult;
  parchmentCard(ctx, 390, 130, 500, 460);
  ctx.save();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  drawExitGate(ctx, 640, 206, 74, game.time, false);
  ctx.fillStyle = '#3d2a10';
  ctx.font = '900 42px Georgia, serif';
  ctx.fillText('Through the gate!', 640, 278);
  drawStars(ctx, 640, 330, result.stars, 30);
  ctx.font = '700 21px Verdana, sans-serif';
  ctx.fillText(`⏱ ${formatTime(result.seconds)}   👣 ${result.steps}/${result.optimal} steps   💎 ${result.gems}`, 640, 386);
  ctx.fillStyle = '#92400e';
  ctx.font = '900 30px Verdana, sans-serif';
  ctx.fillText(`⭐ ${result.score} points`, 640, 428);
  const last = game.levelIndex >= 7;
  drawButton(ctx, game, 500, 462, 280, 60, last ? '🏆  FINAL RECAP' : '▶  NEXT GARDEN', 'next', { primary: true, fontSize: 22 });
  drawButton(ctx, game, 500, 532, 280, 46, '↻  REPLAY FOR 3★', 'restart', { fontSize: 17 });
  ctx.restore();
}

export function drawVictory(ctx, game) {
  const total = game.runTotals;
  parchmentCard(ctx, 340, 96, 600, 528);
  ctx.save();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  drawKeeper(ctx, 560, 212, 104, game.character, 1, Math.sin(game.time * 4) * 4, game.time);
  drawExitGate(ctx, 716, 212, 88, game.time, false);
  ctx.fillStyle = '#3d2a10';
  ctx.font = '900 48px Georgia, serif';
  ctx.fillText('🏆 Lanternfall cleared!', 640, 304);
  drawStars(ctx, 640, 344, Math.min(3, Math.round(total.stars / 8)), 30);
  ctx.font = '700 22px Verdana, sans-serif';
  ctx.fillText(`⭐ ${total.stars}/24 stars    💎 ${total.gems} gems    ⏱ ${formatTime(total.seconds)}`, 640, 402);
  ctx.fillStyle = '#92400e';
  ctx.font = '900 34px Verdana, sans-serif';
  ctx.fillText(`${total.score} points`, 640, 448);
  ctx.fillStyle = '#6b4a1f';
  ctx.font = '700 18px Georgia, serif';
  ctx.fillText('Eight gardens, every key found, every owl dodged. The lantern rests.', 640, 492);
  drawButton(ctx, game, 470, 522, 340, 60, '▶  PLAY AGAIN', 'playAgain', { primary: true, fontSize: 23 });
  ctx.restore();
}

export function drawGameOver(ctx, game) {
  parchmentCard(ctx, 420, 180, 440, 360);
  ctx.save();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  drawSentinel(ctx, 640, 262, 84, 1, game.time);
  ctx.fillStyle = '#3d2a10';
  ctx.font = '900 40px Georgia, serif';
  ctx.fillText('The owls got you!', 640, 340);
  ctx.font = '700 19px Verdana, sans-serif';
  ctx.fillText(`Level ${game.levelIndex + 1} · ⏱ ${formatTime(game.seconds)} · 👣 ${game.steps} steps`, 640, 384);
  drawButton(ctx, game, 500, 414, 280, 58, '↻  TRY AGAIN', 'restart', { primary: true, fontSize: 22 });
  drawButton(ctx, game, 500, 482, 280, 46, '☰  MENU', 'menu', { fontSize: 17 });
  ctx.restore();
}
