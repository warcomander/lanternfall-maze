// Lanternfall Maze — game orchestration.
// A cloaked keeper carries a lantern through eight foggy hedge gardens:
// find golden keys in dead ends, open purple doors on the solution route,
// gather gems for score, dodge patrolling stone owls, and reach the
// golden gate. Every run is timed, step-counted against the optimal
// route, starred and scored; flare, hint, chalk, rewind and dash tools
// change the route at a price. Keyboard, mouse and touch all play.

import { LEVELS, CHARACTERS, THEMES, SIZES, sizedLevel, levelSeed } from './levels.js';
import { generateMaze, makeRng, neighboursOf, cellXY } from './maze-generator.js';
import { bfsPath, blockedDoorEdges, optimalRunSteps, starsForRun, scoreForRun, edgeKey } from './pathfinding.js';
import { revealAround } from './fog-and-minimap.js';
import { Sentinel, updateSentinels, sentinelTouchesPlayer } from './sentinels.js';
import { LanternAudio } from './audio-synth.js';
import { attachInput } from './input-controls.js';
import { loadProgress, storeProgress, recordLevelResult } from './save-progress.js';
import { drawGame, boardGeometry, cellAtPixel, VIEW_W, VIEW_H } from './renderer.js';

const TOOL_COSTS = { hint: 60, rewind: 80 };
const CATCH_TIME_PENALTY = 10;

class LanternfallGame {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.audio = new LanternAudio();
    this.progress = loadProgress();
    this.character = CHARACTERS.find((c) => c.id === this.progress.character) || CHARACTERS[0];
    this.theme = THEMES.find((th) => th.id === this.progress.theme) || THEMES[0];
    this.size = SIZES.find((s) => s.id === this.progress.size) || SIZES[1];
    this.audio.muted = Boolean(this.progress.muted);
    this.runSeed = Math.floor(Math.random() * 90000) + 1000;
    this.rng = makeRng(this.runSeed);
    this.time = 0;
    this.screen = 'menu';
    this.levelIndex = 0;
    this.buttons = [];
    this.hover = null;
    this.hoverCell = -1;
    this.results = {};
    this.runTotals = { stars: 0, gems: 0, seconds: 0, score: 0 };
    this.shotMode = false;
    this.startLevel(0);
    this.screen = 'menu';
  }

  startLevel(index) {
    this.levelIndex = index;
    this.level = sizedLevel(LEVELS[index], this.size);
    this.palette = this.theme.id === 'garden' ? this.level.theme : this.theme;
    this.maze = generateMaze(this.level, levelSeed(index, this.runSeed));
    this.optimal = optimalRunSteps(this.maze);
    this.parSeconds = Math.max(35, this.optimal * 1.15);
    const start = cellXY(this.maze.cols, this.maze.start);
    this.player = {
      cell: this.maze.start, fromCell: this.maze.start,
      x: start.x, y: start.y, moveT: 1, facing: 1, dirX: 1, dirY: 0,
    };
    this.moveQueue = [];
    this.sentinels = this.maze.sentinelPosts.map((post, i) => new Sentinel(post, i));
    this.keysHeld = new Set();
    this.hearts = 3;
    this.steps = 0;
    this.seconds = 0;
    this.started = false;
    this.gemsCollected = 0;
    this.flares = this.level.flares;
    this.toolCosts = 0;
    this.explored = new Set();
    this.trail = [this.maze.start];
    this.history = [this.maze.start];
    this.chalk = new Set();
    this.hintPath = null;
    this.hintUntil = 0;
    this.flareUntil = 0;
    this.dashCooldown = 0;
    this.invulnerable = 0;
    this.shake = 0;
    this.particles = [];
    this.floaters = [];
    this.message = '';
    this.messageUntil = 0;
    this.pendingWin = false;
    revealAround(this, this.maze.start, this.level.fog);
    this.updateObjective();
    this.screen = 'playing';
  }

  updateObjective() {
    const locked = [...this.maze.doors.values()].filter((d) => !d.open);
    if (!locked.length) this.objective = 'Reach the golden gate ★';
    else if (locked.some((d) => this.keysHeld.has(d.index))) this.objective = 'Key in paw — open the purple door!';
    else this.objective = 'Find the golden key in a dead end 🗝';
  }

  say(message, seconds = 2.6) {
    this.message = message;
    this.messageUntil = this.time + seconds;
  }

  liveScore() {
    return scoreForRun({
      steps: this.steps, optimal: this.optimal, seconds: this.seconds,
      gems: this.gemsCollected, toolCosts: this.toolCosts, heartsLeft: this.hearts,
    });
  }

  cellCentrePixels(cell) {
    const g = boardGeometry(this);
    const { x, y } = cellXY(this.maze.cols, cell);
    return { x: g.x + (x + 0.5) * g.cell, y: g.y + (y + 0.5) * g.cell, cellSize: g.cell };
  }

  burst(cell, color, count = 16) {
    const { x, y } = this.cellCentrePixels(cell);
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 30 + Math.random() * 90;
      this.particles.push({
        x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 30,
        age: 0, life: 0.55 + Math.random() * 0.5, size: 2 + Math.random() * 3.5, color,
      });
    }
  }

  floater(cell, text, color = '#ffd166') {
    const { x, y } = this.cellCentrePixels(cell);
    this.floaters.push({ x, y: y - 18, text, color, age: 0 });
  }

  queueMove(dx, dy) {
    if (this.screen !== 'playing') return;
    if (this.moveQueue.length < 4) this.moveQueue.push({ dx, dy, fast: false });
    this.pumpQueue();
  }

  pumpQueue() {
    if (this.player.moveT < 1 || !this.moveQueue.length || this.screen !== 'playing') return;
    const { dx, dy, fast } = this.moveQueue.shift();
    this.tryMove(dx, dy, fast);
  }

  tryMove(dx, dy, fast = false) {
    const { cols, rows } = this.maze;
    const { x, y } = cellXY(cols, this.player.cell);
    const nx = x + dx; const ny = y + dy;
    if (dx !== 0) this.player.facing = dx;
    this.player.dirX = dx; this.player.dirY = dy;
    if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) return this.bump();
    const target = ny * cols + nx;
    const edge = edgeKey(this.player.cell, target);
    if (!this.maze.open.has(edge)) return this.bump();
    const door = this.maze.doors.get(edge);
    if (door && !door.open) {
      if (!this.keysHeld.has(door.index)) {
        this.audio.locked();
        this.shake = 0.35;
        this.say('🔒 Locked! The golden key hides in a dead end.');
        this.moveQueue = [];
        return;
      }
      door.open = true;
      this.keysHeld.delete(door.index);
      this.audio.doorOpen();
      this.burst(target, '#c4b5fd', 22);
      this.floater(target, 'DOOR OPEN!', '#c4b5fd');
      this.say('The purple door rumbles open!');
      this.updateObjective();
    }
    this.player.fromCell = this.player.cell;
    this.player.cell = target;
    this.player.moveT = 0;
    this.player.fast = fast;
    this.steps += 1;
    this.started = true;
    this.trail.push(target);
    if (this.trail.length > 400) this.trail.shift();
    this.history.push(target);
    revealAround(this, target, this.level.fog + (this.time < this.flareUntil ? 3.2 : 0));
    this.audio.step();
    this.collectAt(target);
    if (target === this.maze.exit) this.pendingWin = true;
  }

  bump() {
    this.audio.bump();
    this.shake = Math.max(this.shake, 0.3);
    this.moveQueue = this.moveQueue.filter((m) => m.fast);
  }

  collectAt(cell) {
    for (const key of this.maze.keys) {
      if (!key.taken && key.cell === cell) {
        key.taken = true;
        this.keysHeld.add(key.doorIndex);
        this.audio.keyPickup();
        this.burst(cell, '#ffd166', 24);
        this.floater(cell, '🗝 KEY!', '#ffd166');
        this.say('Golden key! Now open the purple door.');
        this.updateObjective();
      }
    }
    for (const gem of this.maze.gems) {
      if (!gem.taken && gem.cell === cell) {
        gem.taken = true;
        this.gemsCollected += 1;
        this.audio.gemPickup();
        this.burst(cell, '#5eead4', 18);
        this.floater(cell, '+150 💎', '#5eead4');
      }
    }
  }

  walkTo(cell) {
    if (cell < 0 || cell === this.player.cell) return;
    const path = bfsPath(this.maze, this.player.cell, cell, blockedDoorEdges(this.maze, this.keysHeld));
    if (!path) {
      this.audio.locked();
      this.say('No open route there — a locked door blocks the way 🔒');
      return;
    }
    this.moveQueue = [];
    for (let i = 1; i < path.length; i++) {
      const a = cellXY(this.maze.cols, path[i - 1]);
      const b = cellXY(this.maze.cols, path[i]);
      this.moveQueue.push({ dx: b.x - a.x, dy: b.y - a.y, fast: false });
    }
    this.pumpQueue();
  }

  dash() {
    if (this.screen !== 'playing' || this.dashCooldown > 0) return;
    this.dashCooldown = 2.4;
    this.audio.dash();
    const { dx, dy } = { dx: this.player.dirX, dy: this.player.dirY };
    for (let i = 0; i < 3; i++) this.moveQueue.unshift({ dx, dy, fast: true });
    this.burst(this.player.cell, '#ffd166', 10);
    this.pumpQueue();
  }

  useFlare() {
    if (this.screen !== 'playing') return;
    if (this.flares <= 0) { this.say('No flares left!'); return; }
    this.flares -= 1;
    this.flareUntil = this.time + 6;
    revealAround(this, this.player.cell, this.level.fog + 3.2);
    this.audio.flare();
    this.burst(this.player.cell, '#ffb020', 26);
    this.say('🔥 Flare! The garden lights up.');
  }

  useHint() {
    if (this.screen !== 'playing') return;
    const locked = [...this.maze.doors.values()].filter((d) => !d.open);
    const needKey = locked.find((d) => !this.keysHeld.has(d.index));
    const blocked = blockedDoorEdges(this.maze, this.keysHeld);
    let target = this.maze.exit;
    if (needKey) {
      const key = this.maze.keys.find((k) => k.doorIndex === needKey.index && !k.taken);
      if (key) target = key.cell;
    }
    const path = bfsPath(this.maze, this.player.cell, target, blocked);
    if (!path) { this.say('The lantern cannot see a route…'); return; }
    this.toolCosts += TOOL_COSTS.hint;
    this.hintPath = path;
    this.hintUntil = this.time + 5;
    this.audio.chalk();
    this.say(needKey && target !== this.maze.exit ? '✨ The glow leads to the key (−60)' : '✨ The glow leads to the gate (−60)');
  }

  dropChalk() {
    if (this.screen !== 'playing') return;
    if (this.chalk.has(this.player.cell)) this.chalk.delete(this.player.cell);
    else { this.chalk.add(this.player.cell); this.audio.chalk(); this.say('✏️ Chalk mark dropped at this fork.'); }
  }

  dropChalkAt(px, py) {
    const cell = cellAtPixel(this, px, py);
    if (cell >= 0 && this.screen === 'playing') {
      if (this.chalk.has(cell)) this.chalk.delete(cell);
      else { this.chalk.add(cell); this.audio.chalk(); }
    }
  }

  rewindToFork() {
    if (this.screen !== 'playing') return;
    for (let i = this.history.length - 2; i >= 0; i--) {
      const cell = this.history[i];
      if (cell !== this.player.cell && neighboursOf(this.maze, cell).length >= 3) {
        this.toolCosts += TOOL_COSTS.rewind;
        this.audio.rewind();
        this.burst(this.player.cell, '#93c5fd', 18);
        this.player.cell = cell;
        this.player.fromCell = cell;
        const { x, y } = cellXY(this.maze.cols, cell);
        this.player.x = x; this.player.y = y; this.player.moveT = 1;
        this.moveQueue = [];
        this.history = this.history.slice(0, i + 1);
        this.burst(cell, '#93c5fd', 18);
        this.say('↩ Rewound to the last fork (−80)');
        return;
      }
    }
    this.say('No fork behind you yet.');
  }

  caughtBySentinel() {
    this.hearts -= 1;
    this.seconds += CATCH_TIME_PENALTY;
    this.audio.caught();
    this.shake = 1;
    this.burst(this.player.cell, '#fb7185', 28);
    this.moveQueue = [];
    if (this.hearts <= 0) {
      this.screen = 'gameOver';
      return;
    }
    const start = cellXY(this.maze.cols, this.maze.start);
    this.player.cell = this.maze.start;
    this.player.fromCell = this.maze.start;
    this.player.x = start.x; this.player.y = start.y; this.player.moveT = 1;
    this.invulnerable = 2.5;
    this.history = [this.maze.start];
    this.say(`🦉 Caught! −1 heart, +${CATCH_TIME_PENALTY}s. Back to START.`, 3.2);
  }

  completeLevel() {
    const stars = starsForRun(this.steps, this.optimal, this.seconds, this.parSeconds);
    const score = this.liveScore();
    this.lastResult = {
      stars, score, steps: this.steps, optimal: this.optimal,
      seconds: this.seconds, gems: this.gemsCollected,
    };
    this.results[this.levelIndex] = this.lastResult;
    this.runTotals = Object.values(this.results).reduce((sum, r) => ({
      stars: sum.stars + r.stars, gems: sum.gems + r.gems,
      seconds: sum.seconds + r.seconds, score: sum.score + r.score,
    }), { stars: 0, gems: 0, seconds: 0, score: 0 });
    recordLevelResult(this.progress, this.levelIndex, stars, this.seconds);
    this.audio.fanfare();
    this.burst(this.maze.exit, '#ffd166', 42);
    this.burst(this.maze.exit, '#5eead4', 26);
    this.screen = 'levelComplete';
  }

  update(dt) {
    if (this.screen === 'paused') return;
    this.time += dt;
    this.shake = Math.max(0, this.shake - dt * 2.6);
    this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    this.invulnerable = Math.max(0, this.invulnerable - dt);
    for (const p of this.particles) {
      p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 130 * dt;
    }
    this.particles = this.particles.filter((p) => p.age < p.life);
    for (const f of this.floaters) f.age += dt;
    this.floaters = this.floaters.filter((f) => f.age < 1.4);
    if (this.screen !== 'playing') return;

    if (this.started) this.seconds += dt;
    // Smooth glide between cells; queued moves chain without a hitch.
    if (this.player.moveT < 1) {
      this.player.moveT = Math.min(1, this.player.moveT + dt / (this.player.fast ? 0.085 : 0.155));
      const from = cellXY(this.maze.cols, this.player.fromCell);
      const to = cellXY(this.maze.cols, this.player.cell);
      const t = this.player.moveT;
      const ease = t * t * (3 - 2 * t);
      this.player.x = from.x + (to.x - from.x) * ease;
      this.player.y = from.y + (to.y - from.y) * ease;
      if (this.player.moveT >= 1) {
        if (this.pendingWin) { this.pendingWin = false; this.completeLevel(); return; }
        this.pumpQueue();
      }
    }
    updateSentinels(this, dt);
    if (sentinelTouchesPlayer(this)) this.caughtBySentinel();
    if (this.hover) this.hoverCell = cellAtPixel(this, this.hover.x, this.hover.y);
  }

  handleClick(px, py) {
    for (let i = this.buttons.length - 1; i >= 0; i--) {
      const b = this.buttons[i];
      if (px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) {
        this.pressButton(b.action);
        return;
      }
    }
    if (this.screen === 'playing') this.walkTo(cellAtPixel(this, px, py));
  }

  pressButton(action) {
    if (action.startsWith('character:')) {
      this.character = CHARACTERS.find((c) => c.id === action.slice(10)) || this.character;
      this.progress.character = this.character.id;
      storeProgress(this.progress);
      this.audio.chalk();
    } else if (action.startsWith('theme:')) {
      this.theme = THEMES.find((th) => th.id === action.slice(6)) || this.theme;
      this.progress.theme = this.theme.id;
      storeProgress(this.progress);
      this.audio.chalk();
    } else if (action.startsWith('size:')) {
      this.size = SIZES.find((s) => s.id === action.slice(5)) || this.size;
      this.progress.size = this.size.id;
      storeProgress(this.progress);
      this.audio.chalk();
    } else if (action.startsWith('level:')) {
      this.levelIndex = Number(action.slice(6));
      this.audio.chalk();
    } else if (action === 'play') {
      this.results = {};
      this.startLevel(this.levelIndex);
      this.say('🏮 Find the golden gate!');
    } else if (action === 'playAgain') {
      this.runSeed = Math.floor(Math.random() * 90000) + 1000;
      this.results = {};
      this.startLevel(0);
    } else if (action === 'next') {
      if (this.levelIndex >= 7) this.screen = 'victory';
      else this.startLevel(this.levelIndex + 1);
    } else if (action === 'restart') this.restartLevel();
    else if (action === 'resume') this.screen = 'playing';
    else if (action === 'menu') { this.startLevel(this.levelIndex); this.screen = 'menu'; }
    else if (action === 'flare') this.useFlare();
    else if (action === 'hint') this.useHint();
    else if (action === 'chalk') this.dropChalk();
    else if (action === 'rewind') this.rewindToFork();
    else if (action === 'dash') this.dash();
  }

  confirm() {
    if (this.screen === 'menu') this.pressButton('play');
    else if (this.screen === 'levelComplete') this.pressButton('next');
    else if (this.screen === 'victory') this.pressButton('playAgain');
    else if (this.screen === 'paused') this.screen = 'playing';
    else if (this.screen === 'gameOver') this.restartLevel();
  }

  togglePause() {
    if (this.screen === 'playing') this.screen = 'paused';
    else if (this.screen === 'paused') this.screen = 'playing';
  }

  restartLevel() {
    if (this.screen === 'menu') return;
    this.startLevel(this.levelIndex);
    this.say('↻ Fresh lantern, same garden.');
  }

  toggleMute() {
    const muted = this.audio.toggleMute();
    this.progress.muted = muted;
    storeProgress(this.progress);
    this.say(muted ? '🔇 Sound off' : '🔊 Sound on');
  }

  draw() { drawGame(this.ctx, this); }
}

// Deterministic screenshot scenes: real game states posed at the exciting
// moment (fog + filled map, key at the door, flare with a hunting owl,
// victory recap), frozen so the render is reproducible.
function poseScreenshot(game, shot) {
  game.shotMode = true;
  const revealTrail = (upTo) => {
    game.explored = new Set();
    game.trail = [];
    for (let i = 0; i <= upTo; i++) {
      revealAround(game, game.maze.solution[i], 2.3);
      game.trail.push(game.maze.solution[i]);
    }
  };
  const placePlayer = (solutionIndex) => {
    const cell = game.maze.solution[solutionIndex];
    const { x, y } = cellXY(game.maze.cols, cell);
    game.player.cell = cell; game.player.fromCell = cell;
    game.player.x = x; game.player.y = y; game.player.moveT = 1;
    revealAround(game, cell, game.level.fog);
  };

  if (shot === 'menu') {
    game.progress.unlocked = 8;
    game.progress.stars = { 0: 3, 1: 3, 2: 2, 3: 2 };
    game.character = CHARACTERS[0];
    game.theme = THEMES.find((th) => th.id === 'canyon');
    game.size = SIZES.find((s) => s.id === 'grand');
    game.levelIndex = 2;
    game.startLevel(2);
    game.screen = 'menu';
    game.time = 8.2;
  } else if (shot === 'cover') {
    game.startLevel(2);
    // Pose mid-garden: near the middle of the route and of the screen.
    let at = Math.floor(game.maze.solution.length * 0.46);
    let bestScore = Infinity;
    game.maze.solution.forEach((cell, i) => {
      const { x, y } = cellXY(game.maze.cols, cell);
      const score = Math.abs(i / game.maze.solution.length - 0.46)
        + Math.abs(y / game.maze.rows - 0.5) + Math.abs(x / game.maze.cols - 0.45) * 0.6;
      if (score < bestScore) { bestScore = score; at = i; }
    });
    revealTrail(at);
    placePlayer(at);
    game.steps = at + 14; game.seconds = 84; game.gemsCollected = 2;
    game.maze.gems.slice(0, 2).forEach((gem) => { gem.taken = true; });
    if (game.sentinels[0]) {
      const post = game.maze.solution[Math.min(game.maze.solution.length - 2, at + 4)];
      game.sentinels[0].cell = post; game.sentinels[0].fromCell = post;
      game.sentinels[0].alert = 1; game.sentinels[0].moveT = 1;
      revealAround(game, post, 2.4);
    }
    for (const key of game.maze.keys) revealAround(game, key.cell, 2.2);
    game.say('🗝 Find the key — dodge the stone owl!', 999);
    game.time = 12.4;
  } else if (shot === 'keys') {
    game.startLevel(3);
    const door = [...game.maze.doors.values()][0];
    const at = game.maze.solution.indexOf(door.a);
    revealTrail(Math.max(0, at));
    placePlayer(Math.max(0, at));
    game.keysHeld.add(door.index);
    const key = game.maze.keys.find((k) => k.doorIndex === door.index);
    if (key) key.taken = true;
    for (const other of game.maze.keys) revealAround(game, other.cell, 2.4);
    revealAround(game, door.b, 2.6);
    game.steps = at + 19; game.seconds = 127; game.gemsCollected = 3;
    game.updateObjective();
    game.say('🗝 Key in paw — the purple door will open!', 999);
    game.time = 20.7;
  } else if (shot === 'sentinel') {
    game.theme = THEMES.find((th) => th.id === 'neon');
    game.size = SIZES.find((s) => s.id === 'grand');
    game.startLevel(4);
    const at = Math.floor(game.maze.solution.length * 0.55);
    revealTrail(at);
    placePlayer(at);
    game.flareUntil = 999;
    game.flares = 2;
    revealAround(game, game.player.cell, game.level.fog + 3.2);
    game.hintPath = game.maze.solution.slice(at, Math.min(game.maze.solution.length, at + 16));
    game.hintUntil = 999;
    game.sentinels.forEach((sentinel, i) => {
      const post = game.maze.solution[Math.min(game.maze.solution.length - 2, at + 3 + i * 6)];
      sentinel.cell = post; sentinel.fromCell = post;
      sentinel.alert = 1; sentinel.moveT = 1;
      revealAround(game, post, 2.4);
    });
    game.steps = at + 22; game.seconds = 163; game.gemsCollected = 4; game.hearts = 2;
    game.say('🔥 Flare lit — the owls are hunting!', 999);
    game.time = 31.2;
  } else if (shot === 'victory') {
    game.startLevel(7);
    const at = Math.floor(game.maze.solution.length * 0.8);
    revealTrail(at);
    placePlayer(at);
    game.runTotals = { stars: 21, gems: 38, seconds: 754, score: 18460 };
    game.seconds = 148; game.steps = 57; game.gemsCollected = 7;
    game.screen = 'victory';
    game.time = 44.9;
  }
  game.started = true;
  game.draw();
}

function boot() {
  const canvas = document.getElementById('game');
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;
  const game = new LanternfallGame(canvas);
  const params = new URLSearchParams(window.location.search);
  if (params.has('seed')) game.runSeed = Number(params.get('seed')) || game.runSeed;
  attachInput(canvas, game);
  const shot = params.get('shot');
  if (shot) {
    poseScreenshot(game, shot);
    window.__lanternfall = game;
    return;
  }
  window.__lanternfall = game;
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    game.update(dt);
    game.draw();
    const status = document.getElementById('status');
    if (status && game.screen === 'playing') {
      status.textContent = `Level ${game.levelIndex + 1}, ${game.steps} steps, ${game.hearts} hearts. ${game.objective}`;
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

boot();
