// Best times, stars and unlocked levels, kept in localStorage when the
// browser allows it. The game runs fully without it (hosted pages may
// block storage), so every access is guarded and failure is silent.

const SAVE_KEY = 'lanternfall-maze-save-v1';

export function loadProgress() {
  const fallback = { unlocked: 1, stars: {}, bestSeconds: {}, character: 'fox', theme: 'garden', size: 'classic', muted: false };
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return fallback;
    return { ...fallback, ...JSON.parse(raw) };
  } catch {
    return fallback;
  }
}

export function storeProgress(progress) {
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(progress));
  } catch {
    // Storage blocked: progress simply lasts for this visit.
  }
}

export function recordLevelResult(progress, levelIndex, stars, seconds) {
  progress.unlocked = Math.max(progress.unlocked, Math.min(8, levelIndex + 2));
  progress.stars[levelIndex] = Math.max(progress.stars[levelIndex] || 0, stars);
  const best = progress.bestSeconds[levelIndex];
  if (best === undefined || seconds < best) progress.bestSeconds[levelIndex] = Math.round(seconds);
  storeProgress(progress);
}
