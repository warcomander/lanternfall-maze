// Breadth-first search over the maze graph. Locked doors are blocked edges
// until their key is carried; the optimal-run solver searches the richer
// state of (cell, keys held, doors opened) so the step counter can honestly
// compare the player against the best possible key detour.

export function edgeKey(a, b) { return a < b ? `${a}:${b}` : `${b}:${a}`; }

function openNeighbours(maze, id, blocked) {
  const { cols, rows, open } = maze;
  const x = id % cols; const y = Math.floor(id / cols);
  const result = [];
  const tries = [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]];
  for (const [nx, ny] of tries) {
    if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
    const nid = ny * cols + nx;
    const key = edgeKey(id, nid);
    if (open.has(key) && !blocked.has(key)) result.push(nid);
  }
  return result;
}

export function bfsDistances(maze, from, blocked = new Set()) {
  const dist = new Map([[from, 0]]);
  const queue = [from];
  for (let head = 0; head < queue.length; head++) {
    const current = queue[head];
    for (const next of openNeighbours(maze, current, blocked)) {
      if (!dist.has(next)) { dist.set(next, dist.get(current) + 1); queue.push(next); }
    }
  }
  return dist;
}

export function bfsPath(maze, from, to, blocked = new Set()) {
  if (from === to) return [from];
  const parent = new Map([[from, -1]]);
  const queue = [from];
  for (let head = 0; head < queue.length; head++) {
    const current = queue[head];
    for (const next of openNeighbours(maze, current, blocked)) {
      if (parent.has(next)) continue;
      parent.set(next, current);
      if (next === to) {
        const path = [to];
        let at = to;
        while (parent.get(at) !== -1) { at = parent.get(at); path.unshift(at); }
        return path;
      }
      queue.push(next);
    }
  }
  return null;
}

// Doors the player may not cross right now: locked and no matching key held.
export function blockedDoorEdges(maze, keysHeld) {
  const blocked = new Set();
  for (const [key, door] of maze.doors) {
    if (!door.open && !keysHeld.has(door.index)) blocked.add(key);
  }
  return blocked;
}

// Shortest possible run including key detours, by BFS over game state.
export function optimalRunSteps(maze) {
  const keyAt = new Map(maze.keys.map((k) => [k.cell, k.doorIndex]));
  const doorByEdge = new Map([...maze.doors.entries()].map(([edge, d]) => [edge, d.index]));
  const startMask = keyAt.has(maze.start) ? 1 << keyAt.get(maze.start) : 0;
  const seen = new Set([`${maze.start}|${startMask}|0`]);
  let frontier = [{ cell: maze.start, held: startMask, opened: 0 }];
  for (let steps = 0; frontier.length; steps++) {
    const nextFrontier = [];
    for (const state of frontier) {
      if (state.cell === maze.exit) return steps;
      for (const next of openNeighbours(maze, state.cell, new Set())) {
        const doorIndex = doorByEdge.get(edgeKey(state.cell, next));
        let { held, opened } = state;
        if (doorIndex !== undefined && !(opened & (1 << doorIndex))) {
          if (!(held & (1 << doorIndex))) continue;
          held &= ~(1 << doorIndex);
          opened |= 1 << doorIndex;
        }
        if (keyAt.has(next)) held |= 1 << keyAt.get(next);
        const tag = `${next}|${held}|${opened}`;
        if (!seen.has(tag)) { seen.add(tag); nextFrontier.push({ cell: next, held, opened }); }
      }
    }
    frontier = nextFrontier;
  }
  return maze.solution ? maze.solution.length - 1 : 0;
}

export function starsForRun(steps, optimal, seconds, parSeconds) {
  let stars = 1;
  if (steps <= optimal * 1.45 && seconds <= parSeconds * 1.6) stars = 2;
  if (steps <= optimal * 1.18 && seconds <= parSeconds * 1.15) stars = 3;
  return stars;
}

export function scoreForRun({ steps, optimal, seconds, gems, toolCosts, heartsLeft }) {
  const routeBonus = Math.max(0, 900 - Math.max(0, steps - optimal) * 9);
  const timeBonus = Math.max(0, 600 - Math.floor(seconds) * 3);
  return Math.max(100, 500 + routeBonus + timeBonus + gems * 150 + heartsLeft * 120 - toolCosts);
}
