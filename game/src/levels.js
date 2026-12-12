// Level table for Lanternfall Maze: eight gardens that grow larger, darker
// and better guarded. Each theme recolours the hedges and floor while the
// golden exit gate stays the brightest object on every screen.

export const LEVELS = [
  { name: 'Ember Court', cols: 13, rows: 10, braid: 0.10, doors: 0, gems: 3, sentinels: 0, fog: 4.6, flares: 3,
    theme: { sky: '#101a33', floorA: '#2c3a5e', floorB: '#263453', hedge: '#1d6b4f', hedgeTop: '#2f9e6e', hedgeDark: '#123f30', accent: '#ffd166', deco: 'flower' } },
  { name: 'Keykeeper Walk', cols: 15, rows: 11, braid: 0.10, doors: 1, gems: 4, sentinels: 0, fog: 4.3, flares: 3,
    theme: { sky: '#141233', floorA: '#332b5e', floorB: '#2b2452', hedge: '#245c46', hedgeTop: '#35a06f', hedgeDark: '#14382b', accent: '#ffcf5c', deco: 'mushroom' } },
  { name: 'Owl Hollow', cols: 17, rows: 12, braid: 0.12, doors: 1, gems: 5, sentinels: 1, fog: 4.0, flares: 3,
    theme: { sky: '#0d1f2d', floorA: '#27455c', floorB: '#203a4f', hedge: '#17604e', hedgeTop: '#27997a', hedgeDark: '#0e3a30', accent: '#ffd166', deco: 'stone' } },
  { name: 'Twin Locks', cols: 18, rows: 13, braid: 0.13, doors: 2, gems: 5, sentinels: 1, fog: 3.8, flares: 3,
    theme: { sky: '#1d1030', floorA: '#3d2a5c', floorB: '#33234e', hedge: '#1e5c3f', hedgeTop: '#2f9e63', hedgeDark: '#123a28', accent: '#ffcf5c', deco: 'flower' } },
  { name: 'Sentinel Rows', cols: 20, rows: 14, braid: 0.14, doors: 2, gems: 6, sentinels: 2, fog: 3.6, flares: 4,
    theme: { sky: '#0e2430', floorA: '#29505e', floorB: '#21434f', hedge: '#14594a', hedgeTop: '#21947a', hedgeDark: '#0c352c', accent: '#ffd166', deco: 'mushroom' } },
  { name: 'The Dim Arcade', cols: 21, rows: 15, braid: 0.15, doors: 2, gems: 7, sentinels: 2, fog: 3.4, flares: 4,
    theme: { sky: '#18102e', floorA: '#382a63', floorB: '#2f2354', hedge: '#1c6248', hedgeTop: '#2da374', hedgeDark: '#103c2c', accent: '#ffcf5c', deco: 'stone' } },
  { name: 'Gargoyle Green', cols: 23, rows: 16, braid: 0.16, doors: 2, gems: 8, sentinels: 3, fog: 3.2, flares: 4,
    theme: { sky: '#0c1e26', floorA: '#244b57', floorB: '#1d3f4a', hedge: '#125c40', hedgeTop: '#1f9e6a', hedgeDark: '#0a3827', accent: '#ffd166', deco: 'flower' } },
  { name: 'Lanternfall Gate', cols: 25, rows: 18, braid: 0.17, doors: 2, gems: 9, sentinels: 4, fog: 3.0, flares: 5,
    theme: { sky: '#120f30', floorA: '#302a66', floorB: '#282258', hedge: '#17634c', hedgeTop: '#28a87c', hedgeDark: '#0e3d2f', accent: '#ffe08a', deco: 'mushroom' } },
];

export const CHARACTERS = [
  { id: 'fox', name: 'Pip the Fox', cloak: '#c1442e', fur: '#f08a3c', belly: '#ffe3c2', ear: '#7a2d1a', earType: 'pointy' },
  { id: 'cat', name: 'Miso the Cat', cloak: '#31517d', fur: '#8fa3bf', belly: '#eef3fb', ear: '#46586e', earType: 'pointy' },
  { id: 'owl', name: 'Wren the Owl', cloak: '#5b3a7d', fur: '#b08a5a', belly: '#f3e2c2', ear: '#6e4f2a', earType: 'tuft' },
  { id: 'mouse', name: 'Nix the Mouse', cloak: '#1f6b57', fur: '#b9b3c9', belly: '#ffffff', ear: '#e58aa5', earType: 'round' },
  { id: 'rabbit', name: 'Bibi the Rabbit', cloak: '#8a3b5e', fur: '#e8dcc8', belly: '#ffffff', ear: '#f2a7bb', earType: 'long', locked: true },
  { id: 'dog', name: 'Toto the Dog', cloak: '#7a4a21', fur: '#c98d54', belly: '#f7e3c2', ear: '#6e3f1c', earType: 'floppy', locked: true },
  { id: 'panda', name: 'Mochi the Panda', cloak: '#2e5e4e', fur: '#f4f1e8', belly: '#ffffff', ear: '#333333', earType: 'round', locked: true },
  { id: 'frog', name: 'Piko the Frog', cloak: '#38618c', fur: '#7fc46a', belly: '#eef7d8', ear: '#4e8a3f', earType: 'frog', locked: true },
];

// Selectable themes: each recolours walls, floor and decorations for the
// whole run. 'garden' keeps each level's own night-garden palette.
export const THEMES = [
  { id: 'garden', name: 'Night Garden', icon: '🌸', sky: '#101a33', floorA: '#2c3a5e', floorB: '#263453', hedge: '#1d6b4f', hedgeTop: '#2f9e6e', hedgeDark: '#123f30', accent: '#ffd166', deco: 'flower' },
  { id: 'canyon', name: 'Canyon', icon: '🌵', sky: '#2a1408', floorA: '#6e3b22', floorB: '#5f3018', hedge: '#a44a24', hedgeTop: '#d97a3f', hedgeDark: '#6e2c12', accent: '#ffd166', deco: 'cactus' },
  { id: 'road', name: 'Lantern Road', icon: '🌳', sky: '#0e1c2e', floorA: '#3d4654', floorB: '#333c48', hedge: '#2e6b34', hedgeTop: '#4da653', hedgeDark: '#1c4420', accent: '#ffe08a', deco: 'tree' },
  { id: 'neon', name: 'Neon Maze', icon: '✨', sky: '#0a0618', floorA: '#1a1033', floorB: '#140b29', hedge: '#0e7c86', hedgeTop: '#22d3ee', hedgeDark: '#083f4a', accent: '#f0abfc', deco: 'neon' },
];

// Selectable maze sizes scale every level's grid; doors, keys, gems and
// sentinels stay as designed, solvability is proven by the wintest.
export const SIZES = [
  { id: 'cozy', name: 'Cozy', factor: 0.78 },
  { id: 'classic', name: 'Classic', factor: 1 },
  { id: 'grand', name: 'Grand', factor: 1.3 },
];

export function sizedLevel(level, size) {
  if (!size || size.factor === 1) return level;
  return {
    ...level,
    cols: Math.max(9, Math.round(level.cols * size.factor)),
    rows: Math.max(7, Math.round(level.rows * size.factor)),
  };
}

export function levelSeed(levelIndex, runSeed) {
  return (runSeed * 2654435761 + (levelIndex + 1) * 40503) >>> 0;
}
