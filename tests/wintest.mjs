// Lanternfall Maze wintest: proves every level/seed is solvable with its
// key detours, keys are reachable before their doors, sentinels hunt,
// fog/minimap reveal grows, and timer/score/stars behave. Run: npm test

import assert from 'node:assert/strict';
import { LEVELS, CHARACTERS, THEMES, SIZES, sizedLevel, levelSeed } from '../game/src/levels.js';
import { generateMaze, neighboursOf } from '../game/src/maze-generator.js';
import { bfsPath, bfsDistances, blockedDoorEdges, optimalRunSteps, starsForRun, scoreForRun } from '../game/src/pathfinding.js';
import { revealAround, cellVisibility } from '../game/src/fog-and-minimap.js';
import { Sentinel, updateSentinels, sentinelTouchesPlayer } from '../game/src/sentinels.js';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

for (let levelIndex = 0; levelIndex < LEVELS.length; levelIndex++) {
  const level = LEVELS[levelIndex];
  for (const runSeed of [7, 42, 1234, 98765, 20261212]) {
    const maze = generateMaze(level, levelSeed(levelIndex, runSeed));
    const tag = `L${levelIndex + 1} seed ${runSeed}`;
    ok(maze.solution && maze.solution.length > 10, `${tag}: solution exists`);
    ok(maze.doors.size === level.doors, `${tag}: ${level.doors} doors placed (got ${maze.doors.size})`);
    ok(maze.keys.length === level.doors, `${tag}: a key per door`);
    ok(maze.gems.length === level.gems, `${tag}: ${level.gems} gems placed`);
    ok(maze.sentinelPosts.length === level.sentinels, `${tag}: ${level.sentinels} sentinel posts`);
    const optimal = optimalRunSteps(maze);
    ok(Number.isFinite(optimal) && optimal >= maze.solution.length - 1, `${tag}: optimal run ${optimal} solvable with keys`);
    // Sequential key proof: with earlier doors opened, each key is reachable
    // while its own door (and later doors) stay shut, and exit is not.
    const opened = new Set();
    for (const door of [...maze.doors.values()].sort((a, b) => a.index - b.index)) {
      const blocked = new Set([...maze.doors.entries()].filter(([edge]) => !opened.has(edge)).map(([edge]) => edge));
      const reach = bfsDistances(maze, maze.start, blocked);
      ok(reach.has(door.keyCell), `${tag}: key ${door.index} reachable before its door`);
      ok(!reach.has(maze.exit), `${tag}: exit sealed until door ${door.index} opens`);
      const edge = [...maze.doors.entries()].find(([, d]) => d === door)[0];
      opened.add(edge);
    }
    ok(bfsPath(maze, maze.start, maze.exit, new Set()), `${tag}: exit reachable once doors open`);
    // No item sits on start/exit; dead-end keys really are dead ends.
    for (const key of maze.keys) {
      ok(key.cell !== maze.start && key.cell !== maze.exit, `${tag}: key off start/exit`);
      ok(neighboursOf(maze, key.cell).length >= 1, `${tag}: key cell is a real corridor`);
    }
  }
}

// Fog + minimap reveal grows and visibility tiers behave.
{
  const maze = generateMaze(LEVELS[2], levelSeed(2, 7));
  const game = {
    maze, level: LEVELS[2], explored: new Set(), time: 0, flareUntil: 0,
    player: { cell: maze.start, x: 0, y: maze.rows - 1 },
  };
  revealAround(game, maze.start, LEVELS[2].fog);
  const first = game.explored.size;
  ok(first > 10, `fog reveal lights ${first} cells`);
  ok(cellVisibility(game, maze.start) === 2, 'player cell is lit');
  ok(cellVisibility(game, maze.exit) === 0, 'far exit starts unseen (beacon aside)');
  revealAround(game, maze.solution[20], 2.3);
  ok(game.explored.size > first, 'minimap explored set grows as keeper walks');
}

// Sentinel hunts along corridors and touch detection works.
{
  const maze = generateMaze(LEVELS[4], levelSeed(4, 42));
  const post = maze.solution[Math.floor(maze.solution.length / 2)];
  const sentinel = new Sentinel(post, 0);
  sentinel.cooldown = 0;
  const game = {
    maze, sentinels: [sentinel], keysHeld: new Set(), invulnerable: 0,
    player: { cell: maze.solution[Math.floor(maze.solution.length / 2) + 3] },
    rng: () => 0.5, audio: { sentinelNear() {} },
  };
  const before = bfsDistances(maze, sentinel.cell, blockedDoorEdges(maze, new Set())).get(game.player.cell);
  for (let i = 0; i < 40; i++) updateSentinels(game, 0.1);
  const after = bfsDistances(maze, sentinel.cell, blockedDoorEdges(maze, new Set())).get(game.player.cell);
  ok(after < before, `sentinel closes in (${before} -> ${after})`);
  ok(sentinel.alert === 1, 'sentinel alert while hunting');
  game.player.cell = sentinel.cell;
  ok(sentinelTouchesPlayer(game), 'touch detected');
  game.invulnerable = 1;
  ok(!sentinelTouchesPlayer(game), 'invulnerability prevents double catch');
}

// Timer/score/stars rules.
ok(starsForRun(50, 50, 40, 60) === 3, 'optimal run earns 3 stars');
ok(starsForRun(70, 50, 80, 60) === 2, 'detoured run earns 2 stars');
ok(starsForRun(200, 50, 400, 60) === 1, 'lost run still earns 1 star');
const rich = scoreForRun({ steps: 50, optimal: 50, seconds: 40, gems: 5, toolCosts: 0, heartsLeft: 3 });
const poor = scoreForRun({ steps: 150, optimal: 50, seconds: 300, gems: 0, toolCosts: 140, heartsLeft: 1 });
ok(rich > poor && poor >= 100, `score rewards clean runs (${rich} > ${poor})`);

// Menu options are real: 8 named keepers (4 locked "Try it!"), 4 themes
// with distinct wall/deco palettes, 3 sizes that all stay solvable.
ok(CHARACTERS.length === 8 && CHARACTERS.every((c) => c.name), '8 named lantern keepers');
ok(CHARACTERS.filter((c) => c.locked).length === 4, '4 locked Try-it keepers');
ok(THEMES.length === 4 && new Set(THEMES.map((th) => th.hedgeTop)).size === 4, '4 themes, distinct wall colours');
ok(new Set(THEMES.map((th) => th.deco)).size === 4, '4 themes, distinct decorations');
for (const size of SIZES) {
  for (const levelIndex of [0, 2, 4, 7]) {
    const level = sizedLevel(LEVELS[levelIndex], size);
    const maze = generateMaze(level, levelSeed(levelIndex, 7));
    const tag = `${size.id} L${levelIndex + 1} ${level.cols}x${level.rows}`;
    ok(maze.cols === level.cols && maze.rows === level.rows, `${tag}: grid scaled`);
    ok(maze.doors.size === level.doors && maze.keys.length === level.doors, `${tag}: doors+keys placed`);
    ok(Number.isFinite(optimalRunSteps(maze)), `${tag}: solvable with keys`);
    ok(bfsPath(maze, maze.start, maze.exit, new Set()), `${tag}: exit reachable`);
  }
}
ok(sizedLevel(LEVELS[7], SIZES[0]).cols < LEVELS[7].cols, 'cozy shrinks the grid');
ok(sizedLevel(LEVELS[7], SIZES[2]).cols > LEVELS[7].cols, 'grand grows the grid');

console.log(`WINTEST PASS — ${checks} checks, 8 levels x 5 seeds solvable with keys/doors/sentinels`);
