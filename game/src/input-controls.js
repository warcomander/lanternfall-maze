// Keyboard, mouse and touch controls. Arrows/WASD walk, clicking a corridor
// walks there along the shortest open route, right-click drops chalk,
// Shift/Space dashes, and F/H/C/Z fire the route-changing tools.

const KEY_MOVES = {
  ArrowRight: [1, 0], d: [1, 0], D: [1, 0],
  ArrowLeft: [-1, 0], a: [-1, 0], A: [-1, 0],
  ArrowDown: [0, 1], s: [0, 1], S: [0, 1],
  ArrowUp: [0, -1], w: [0, -1], W: [0, -1],
};

export function attachInput(canvas, game) {
  const toGameCoords = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  window.addEventListener('keydown', (event) => {
    game.audio.ensureStarted();
    const move = KEY_MOVES[event.key];
    if (move) { event.preventDefault(); game.queueMove(move[0], move[1]); return; }
    switch (event.key) {
      case ' ': case 'Shift': event.preventDefault(); game.dash(); break;
      case 'f': case 'F': game.useFlare(); break;
      case 'h': case 'H': game.useHint(); break;
      case 'c': case 'C': game.dropChalk(); break;
      case 'z': case 'Z': game.rewindToFork(); break;
      case 'p': case 'P': case 'Escape': game.togglePause(); break;
      case 'r': case 'R': game.restartLevel(); break;
      case 'm': case 'M': game.toggleMute(); break;
      case 'Enter': game.confirm(); break;
      default: break;
    }
  });

  canvas.addEventListener('pointerdown', (event) => {
    game.audio.ensureStarted();
    const { x, y } = toGameCoords(event);
    if (event.button === 2) game.dropChalkAt(x, y);
    else game.handleClick(x, y);
  });
  canvas.addEventListener('pointermove', (event) => {
    const { x, y } = toGameCoords(event);
    game.hover = { x, y };
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  let touchStart = null;
  canvas.addEventListener('touchstart', (event) => {
    const touch = event.changedTouches[0];
    touchStart = { x: touch.clientX, y: touch.clientY };
  }, { passive: true });
  canvas.addEventListener('touchend', (event) => {
    if (!touchStart) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - touchStart.x;
    const dy = touch.clientY - touchStart.y;
    touchStart = null;
    if (Math.hypot(dx, dy) < 24) return; // a tap: pointerdown already handled it
    if (Math.abs(dx) > Math.abs(dy)) game.queueMove(Math.sign(dx), 0);
    else game.queueMove(0, Math.sign(dy));
  }, { passive: true });
}
