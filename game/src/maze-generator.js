// Seeded maze generation for Lanternfall Maze.
// A recursive-backtracker carves a perfect maze, a braid pass knocks out a
// few extra walls so loops reward route choice, then keys, locked doors,
// gems and sentinel posts are placed with solvability proven by BFS:
// every key sits in a dead end reachable before its door on the solution.

import { bfsPath, bfsDistances, edgeKey } from './pathfinding.js';

export function makeRng(seed) {
  let state = seed >>> 0 || 1;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const DIRS = [
  { dx: 1, dy: 0, name: 'right' },
  { dx: -1, dy: 0, name: 'left' },
  { dx: 0, dy: 1, name: 'down' },
  { dx: 0, dy: -1, name: 'up' },
];

export function cellId(cols, x, y) { return y * cols + x; }
export function cellXY(cols, id) { return { x: id % cols, y: Math.floor(id / cols) }; }

function carvePerfectMaze(cols, rows, rng) {
  const open = new Set();
  const visited = new Uint8Array(cols * rows);
  const stack = [cellId(cols, 0, rows - 1)];
  visited[stack[0]] = 1;
  while (stack.length) {
    const current = stack[stack.length - 1];
    const { x, y } = cellXY(cols, current);
    const options = [];
    for (const d of DIRS) {
      const nx = x + d.dx; const ny = y + d.dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      if (!visited[cellId(cols, nx, ny)]) options.push(cellId(cols, nx, ny));
    }
    if (!options.length) { stack.pop(); continue; }
    const next = options[Math.floor(rng() * options.length)];
    open.add(edgeKey(current, next));
    visited[next] = 1;
    stack.push(next);
  }
  return open;
}

// Braid loops are knocked out only after doors are placed, and a loop is
// kept only if it never bypasses a locked door: with door i and every later
// door shut (earlier ones open), the exit must stay unreachable.
function braidLoops(maze, braid, rng) {
  const { cols, rows, open } = maze;
  const candidates = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const id = cellId(cols, x, y);
    if (x + 1 < cols && !open.has(edgeKey(id, id + 1))) candidates.push([id, id + 1]);
    if (y + 1 < rows && !open.has(edgeKey(id, id + cols))) candidates.push([id, id + cols]);
  }
  const doorEdges = [...maze.doors.entries()]
    .sort((a, b) => a[1].index - b[1].index)
    .map(([edge]) => edge);
  const sealsHold = () => doorEdges.every((_, i) => {
    const blocked = new Set(doorEdges.slice(i));
    return !bfsDistances(maze, maze.start, blocked).has(maze.exit);
  });
  let knock = Math.floor(candidates.length * braid);
  while (knock > 0 && candidates.length) {
    const pick = Math.floor(rng() * candidates.length);
    const [a, b] = candidates.splice(pick, 1)[0];
    open.add(edgeKey(a, b));
    if (sealsHold()) knock--;
    else open.delete(edgeKey(a, b));
  }
}

export function neighboursOf(maze, id) {
  const { cols, rows, open } = maze;
  const { x, y } = cellXY(cols, id);
  const result = [];
  for (const d of DIRS) {
    const nx = x + d.dx; const ny = y + d.dy;
    if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
    const nid = cellId(cols, nx, ny);
    if (open.has(edgeKey(id, nid))) result.push(nid);
  }
  return result;
}

function deadEnds(maze, exclude) {
  const ends = [];
  for (let id = 0; id < maze.cols * maze.rows; id++) {
    if (exclude.has(id)) continue;
    if (neighboursOf(maze, id).length === 1) ends.push(id);
  }
  return ends;
}

// Place one locked door on the solution path and its key in a dead end that
// is reachable once earlier doors are open, without crossing this door.
// Keys for later doors prefer the stretch between the two doors.
function placeKeyAndDoor(maze, solution, fraction, taken, rng, index, minAt = 2, maxFraction = 0.92) {
  const at = Math.max(minAt, Math.min(solution.length - 3, Math.floor(solution.length * fraction)));
  for (let offset = 0; offset < solution.length; offset++) {
    const i = at + (offset % 2 ? -Math.ceil(offset / 2) : offset / 2);
    if (i < minAt || i >= solution.length - 2 || i > solution.length * maxFraction) continue;
    const a = solution[i]; const b = solution[i + 1];
    const key = edgeKey(a, b);
    if (maze.doors.has(key)) continue;
    const reachable = bfsDistances(maze, maze.start, new Set([key]));
    if (!reachable.has(a) || reachable.has(maze.exit)) continue;
    const beforeEarlierDoors = bfsDistances(maze, maze.start, new Set([...maze.doors.keys(), key]));
    const onSolution = new Set(solution);
    let spots = deadEnds(maze, new Set([...taken, maze.start, maze.exit]))
      .filter((id) => reachable.has(id) && !onSolution.has(id))
      .sort((p, q) => reachable.get(q) - reachable.get(p));
    const betweenDoors = spots.filter((id) => !beforeEarlierDoors.has(id));
    if (betweenDoors.length) spots = betweenDoors;
    if (!spots.length) {
      // Braided mazes can run out of dead ends: fall back to the farthest
      // reachable side corridor, then to any reachable cell off the route.
      spots = [...reachable.keys()]
        .filter((id) => !taken.has(id) && !onSolution.has(id) && reachable.get(id) > 1)
        .sort((p, q) => reachable.get(q) - reachable.get(p));
    }
    if (!spots.length) {
      // A near-branchless maze: the key lies on the route itself, a few
      // steps before its door, never on the door cells.
      spots = solution.slice(2, Math.max(2, i - 2)).filter((id) => !taken.has(id)).reverse();
    }
    if (!spots.length) continue;
    const keyCell = spots[Math.floor(rng() * Math.min(3, spots.length))];
    maze.doors.set(key, { a, b, keyCell, index, open: false });
    maze.keys.push({ cell: keyCell, doorIndex: index, taken: false });
    taken.add(keyCell);
    return i;
  }
  return -1;
}

export function generateMaze(level, seed) {
  const rng = makeRng(seed);
  const { cols, rows } = level;
  const open = carvePerfectMaze(cols, rows, rng);
  const maze = {
    cols, rows, open, seed,
    start: cellId(cols, 0, rows - 1),
    exit: cellId(cols, cols - 1, 0),
    doors: new Map(), keys: [], gems: [], sentinelPosts: [],
  };
  // Doors first, on the perfect maze where every solution edge is a bridge;
  // braid loops afterwards must prove they bypass no locked door.
  let solution = bfsPath(maze, maze.start, maze.exit, new Set());
  const taken = new Set([maze.start, maze.exit]);
  const fractions = level.doors === 2 ? [0.38, 0.72] : [0.52];
  let minAt = 2;
  for (let i = 0; i < level.doors; i++) {
    const placedAt = placeKeyAndDoor(maze, solution, fractions[i], taken, rng, i, minAt, level.doors === 2 && i === 0 ? 0.55 : 0.92);
    if (placedAt >= 0) minAt = placedAt + 3;
  }
  braidLoops(maze, level.braid, rng);
  solution = bfsPath(maze, maze.start, maze.exit, new Set());

  const distances = bfsDistances(maze, maze.start, new Set());
  const gemSpots = deadEnds(maze, taken)
    .filter((id) => distances.get(id) > 4)
    .sort((p, q) => distances.get(q) - distances.get(p));
  for (let i = 0; i < level.gems && gemSpots.length; i++) {
    const pick = Math.floor(rng() * Math.min(6, gemSpots.length));
    const cell = gemSpots.splice(pick, 1)[0];
    maze.gems.push({ cell, taken: false });
    taken.add(cell);
  }
  // Sentinels post near the middle of the solution, spread apart, so the
  // dangerous stretch is the one the player must actually walk.
  for (let i = 0; i < level.sentinels; i++) {
    const at = Math.floor(solution.length * (0.35 + 0.2 * i));
    let post = solution[Math.min(solution.length - 2, at)];
    if (taken.has(post)) post = solution[Math.max(1, at - 3)];
    maze.sentinelPosts.push(post);
    taken.add(post);
  }
  maze.solution = solution;
  return maze;
}
