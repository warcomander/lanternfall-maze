// Stone-owl sentinels patrol the corridors. Each one wanders its patrol
// beat, but when the lantern keeper comes within chase range it hunts along
// the shortest corridor path. A touch costs a heart and sends the keeper
// back to the level start with a time penalty, so wrong turns have teeth.

import { bfsPath, bfsDistances, blockedDoorEdges } from './pathfinding.js';

export class Sentinel {
  constructor(post, index) {
    this.cell = post;
    this.post = post;
    this.index = index;
    this.x = 0; this.y = 0;           // smooth render position, set by game
    this.fromCell = post;
    this.moveT = 1;
    this.cooldown = 0.6 + index * 0.35;
    this.alert = 0;                    // 0 calm, 1 hunting (drives eye glow)
    this.lastCell = -1;
  }

  get moving() { return this.moveT < 1; }
}

export function updateSentinels(game, dt) {
  const { maze, player } = game;
  for (const sentinel of game.sentinels) {
    sentinel.moveT = Math.min(1, sentinel.moveT + dt / 0.34);
    if (sentinel.moving) continue;
    sentinel.cooldown -= dt;
    const blocked = blockedDoorEdges(maze, game.keysHeld);
    const dist = bfsDistances(maze, sentinel.cell, blocked);
    const playerDist = dist.get(player.cell) ?? 999;
    sentinel.alert = playerDist <= 5 ? 1 : Math.max(0, sentinel.alert - dt * 0.5);
    if (sentinel.cooldown > 0) continue;
    sentinel.cooldown = playerDist <= 5 ? 0.48 : 0.82;

    let next = null;
    if (playerDist <= 5 && playerDist > 0) {
      const path = bfsPath(maze, sentinel.cell, player.cell, blocked);
      if (path && path.length > 1) next = path[1];
      if (playerDist === 2) game.audio.sentinelNear();
    }
    if (next === null) {
      // Patrol: prefer corridors that are not the one just walked.
      const options = [];
      const { cols, rows } = maze;
      const x = sentinel.cell % cols; const y = Math.floor(sentinel.cell / cols);
      for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
        if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
        const nid = ny * cols + nx;
        const key = sentinel.cell < nid ? `${sentinel.cell}:${nid}` : `${nid}:${sentinel.cell}`;
        if (maze.open.has(key) && !blocked.has(key)) options.push(nid);
      }
      const forward = options.filter((id) => id !== sentinel.lastCell);
      const pool = forward.length ? forward : options;
      if (pool.length) next = pool[Math.floor(game.rng() * pool.length)];
    }
    if (next !== null && next !== sentinel.cell) {
      sentinel.lastCell = sentinel.cell;
      sentinel.fromCell = sentinel.cell;
      sentinel.cell = next;
      sentinel.moveT = 0;
    }
  }
}

export function sentinelTouchesPlayer(game) {
  if (game.invulnerable > 0) return false;
  return game.sentinels.some((s) => s.cell === game.player.cell);
}
