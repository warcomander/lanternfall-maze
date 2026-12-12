// The cast, drawn with canvas shapes: a cloaked lantern keeper (fox, cat,
// owl or mouse), stone-owl sentinels with glowing eyes, golden keys, teal
// gems and the radiant exit gate. Big silhouettes first: who you are, what
// you want and what can hurt you must read in one glance.

export function drawKeeper(ctx, x, y, size, character, facing, bob, time) {
  const s = size;
  ctx.save();
  ctx.translate(x, y + bob);
  // Soft shadow and lantern halo under the keeper.
  ctx.fillStyle = 'rgba(0,0,0,.35)';
  ctx.beginPath(); ctx.ellipse(0, s * 0.42, s * 0.34, s * 0.12, 0, 0, Math.PI * 2); ctx.fill();
  const halo = ctx.createRadialGradient(s * 0.42, s * 0.05, 2, s * 0.42, s * 0.05, s * 1.15);
  halo.addColorStop(0, 'rgba(255,214,120,.55)');
  halo.addColorStop(1, 'rgba(255,214,120,0)');
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(s * 0.42, s * 0.05, s * 1.15, 0, Math.PI * 2); ctx.fill();

  // Tail sweeping behind the cloak.
  ctx.strokeStyle = character.fur; ctx.lineWidth = s * 0.16; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-s * 0.18, s * 0.3);
  ctx.quadraticCurveTo(-s * 0.62, s * 0.42, -s * 0.58, s * 0.02 + Math.sin(time * 5) * s * 0.04);
  ctx.stroke();
  ctx.strokeStyle = character.belly; ctx.lineWidth = s * 0.13;
  ctx.beginPath();
  ctx.moveTo(-s * 0.58, s * 0.1);
  ctx.quadraticCurveTo(-s * 0.6, s * 0.02, -s * 0.58, -s * 0.04);
  ctx.stroke();

  // Cloak body.
  ctx.fillStyle = character.cloak;
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.52);
  ctx.quadraticCurveTo(s * 0.42, -s * 0.3, s * 0.38, s * 0.42);
  ctx.quadraticCurveTo(0, s * 0.56, -s * 0.38, s * 0.42);
  ctx.quadraticCurveTo(-s * 0.42, -s * 0.3, 0, -s * 0.52);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.16)';
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.52);
  ctx.quadraticCurveTo(s * 0.2, -s * 0.1, s * 0.14, s * 0.44);
  ctx.quadraticCurveTo(-s * 0.05, s * 0.5, -s * 0.12, s * 0.42);
  ctx.quadraticCurveTo(-s * 0.16, -s * 0.2, 0, -s * 0.52);
  ctx.fill();
  // Scarf.
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.ellipse(0, -s * 0.3, s * 0.27, s * 0.11, 0, 0, Math.PI * 2); ctx.fill();

  // Ears by species.
  ctx.fillStyle = character.fur;
  const earType = character.earType || character.id;
  if (earType === 'long') {
    for (const side of [-1, 1]) {
      ctx.beginPath(); ctx.ellipse(side * s * 0.18, -s * 0.82, s * 0.11, s * 0.3, side * 0.18, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = character.ear;
      ctx.beginPath(); ctx.ellipse(side * s * 0.18, -s * 0.82, s * 0.055, s * 0.2, side * 0.18, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = character.fur;
    }
  } else if (earType === 'floppy') {
    for (const side of [-1, 1]) {
      ctx.fillStyle = character.ear;
      ctx.beginPath(); ctx.ellipse(side * s * 0.34, -s * 0.42, s * 0.13, s * 0.3, side * 0.35, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = character.fur;
    }
  } else if (earType === 'frog') {
    for (const side of [-1, 1]) {
      ctx.beginPath(); ctx.arc(side * s * 0.2, -s * 0.72, s * 0.13, 0, Math.PI * 2); ctx.fill();
    }
  } else if (earType === 'round') {
    for (const side of [-1, 1]) {
      ctx.beginPath(); ctx.arc(side * s * 0.26, -s * 0.62, s * 0.17, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = character.ear;
      ctx.beginPath(); ctx.arc(side * s * 0.26, -s * 0.62, s * 0.1, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = character.fur;
    }
  } else if (earType === 'tuft') {
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * s * 0.12, -s * 0.62);
      ctx.lineTo(side * s * 0.34, -s * 0.86);
      ctx.lineTo(side * s * 0.36, -s * 0.5);
      ctx.closePath(); ctx.fill();
    }
  } else {
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * s * 0.08, -s * 0.58);
      ctx.lineTo(side * s * 0.3, -s * 0.92);
      ctx.lineTo(side * s * 0.38, -s * 0.48);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = character.ear;
      ctx.beginPath();
      ctx.moveTo(side * s * 0.18, -s * 0.6);
      ctx.lineTo(side * s * 0.29, -s * 0.8);
      ctx.lineTo(side * s * 0.33, -s * 0.55);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = character.fur;
    }
  }

  // Head, muzzle, eyes looking toward travel.
  ctx.fillStyle = character.fur;
  ctx.beginPath(); ctx.arc(0, -s * 0.46, s * 0.31, 0, Math.PI * 2); ctx.fill();
  if (character.id === 'panda') {
    ctx.fillStyle = '#333333';
    for (const side of [-1, 1]) {
      ctx.beginPath(); ctx.ellipse(side * s * 0.14, -s * 0.52, s * 0.1, s * 0.13, side * 0.4, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.fillStyle = character.belly;
  ctx.beginPath(); ctx.ellipse(facing * s * 0.08, -s * 0.34, s * 0.19, s * 0.14, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2b1c12';
  ctx.beginPath(); ctx.ellipse(facing * s * 0.2, -s * 0.38, s * 0.05, s * 0.04, 0, 0, Math.PI * 2); ctx.fill();
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(side * s * 0.13 + facing * s * 0.04, -s * 0.52, s * 0.085, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1c1410';
    ctx.beginPath(); ctx.arc(side * s * 0.13 + facing * s * 0.07, -s * 0.52, s * 0.045, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(side * s * 0.13 + facing * s * 0.09, -s * 0.55, s * 0.016, 0, Math.PI * 2); ctx.fill();
  }
  if (character.id === 'owl') {
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(-s * 0.06, -s * 0.4); ctx.lineTo(s * 0.08, -s * 0.4); ctx.lineTo(s * 0.01, -s * 0.3);
    ctx.closePath(); ctx.fill();
  }

  // Arm holding the lantern out front: the light source of the whole game.
  const sway = Math.sin(time * 4.2) * s * 0.03;
  ctx.strokeStyle = character.cloak; ctx.lineWidth = s * 0.13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(s * 0.22, -s * 0.08); ctx.lineTo(s * 0.44, s * 0.02 + sway); ctx.stroke();
  drawLantern(ctx, s * 0.5, s * 0.14 + sway, s * 0.34, time);
  ctx.restore();
}

export function drawLantern(ctx, x, y, size, time) {
  const flicker = 1 + Math.sin(time * 11) * 0.06 + Math.sin(time * 23) * 0.03;
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = '#5b3a1a'; ctx.lineWidth = size * 0.09;
  ctx.beginPath(); ctx.arc(0, -size * 0.52, size * 0.24, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = '#7c4a16';
  ctx.fillRect(-size * 0.34, -size * 0.52, size * 0.68, size * 0.14);
  ctx.fillRect(-size * 0.34, size * 0.4, size * 0.68, size * 0.14);
  const glass = ctx.createRadialGradient(0, 0, 1, 0, 0, size * 0.55 * flicker);
  glass.addColorStop(0, '#fff7d6');
  glass.addColorStop(0.45, '#ffd166');
  glass.addColorStop(1, '#f59e0b');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(-size * 0.28, -size * 0.38);
  ctx.lineTo(size * 0.28, -size * 0.38);
  ctx.lineTo(size * 0.34, size * 0.4);
  ctx.lineTo(-size * 0.34, size * 0.4);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#5b3a1a'; ctx.lineWidth = size * 0.07;
  ctx.stroke();
  ctx.fillStyle = '#fffbe8';
  ctx.beginPath(); ctx.ellipse(0, size * 0.02, size * 0.1, size * 0.2 * flicker, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawSentinel(ctx, x, y, size, alert, time) {
  const s = size;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(0,0,0,.4)';
  ctx.beginPath(); ctx.ellipse(0, s * 0.44, s * 0.36, s * 0.12, 0, 0, Math.PI * 2); ctx.fill();
  // Stone wings.
  ctx.fillStyle = '#4b5568';
  for (const side of [-1, 1]) {
    const flap = Math.sin(time * 3 + side) * s * 0.03;
    ctx.beginPath();
    ctx.moveTo(side * s * 0.2, -s * 0.2);
    ctx.quadraticCurveTo(side * s * 0.72, -s * 0.55 + flap, side * s * 0.66, s * 0.05);
    ctx.quadraticCurveTo(side * s * 0.45, -s * 0.05, side * s * 0.3, s * 0.28);
    ctx.closePath(); ctx.fill();
  }
  // Body and horned head.
  ctx.fillStyle = '#64748b';
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.62);
  ctx.quadraticCurveTo(s * 0.4, -s * 0.4, s * 0.34, s * 0.42);
  ctx.quadraticCurveTo(0, s * 0.54, -s * 0.34, s * 0.42);
  ctx.quadraticCurveTo(-s * 0.4, -s * 0.4, 0, -s * 0.62);
  ctx.fill();
  ctx.fillStyle = '#7d8ea8';
  ctx.beginPath(); ctx.ellipse(0, s * 0.08, s * 0.22, s * 0.3, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#475569';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * s * 0.14, -s * 0.58);
    ctx.quadraticCurveTo(side * s * 0.44, -s * 0.92, side * s * 0.5, -s * 0.62);
    ctx.quadraticCurveTo(side * s * 0.3, -s * 0.66, side * s * 0.26, -s * 0.46);
    ctx.closePath(); ctx.fill();
  }
  // Eyes: amber at rest, red and blazing while hunting.
  const eyeColor = alert > 0.5 ? '#ff2d2d' : '#ffb020';
  if (alert > 0.5) {
    const glow = ctx.createRadialGradient(0, -s * 0.38, 1, 0, -s * 0.38, s * 0.55);
    glow.addColorStop(0, 'rgba(255,45,45,.5)');
    glow.addColorStop(1, 'rgba(255,45,45,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, -s * 0.38, s * 0.55, 0, Math.PI * 2); ctx.fill();
  }
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#1e293b';
    ctx.beginPath(); ctx.arc(side * s * 0.15, -s * 0.38, s * 0.11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = eyeColor;
    ctx.beginPath(); ctx.arc(side * s * 0.15, -s * 0.38, s * 0.062, 0, Math.PI * 2); ctx.fill();
  }
  // Angry brow and beak.
  ctx.strokeStyle = '#334155'; ctx.lineWidth = s * 0.06; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-s * 0.28, -s * 0.56); ctx.lineTo(-s * 0.05, -s * 0.47);
  ctx.moveTo(s * 0.28, -s * 0.56); ctx.lineTo(s * 0.05, -s * 0.47);
  ctx.stroke();
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.moveTo(-s * 0.09, -s * 0.26); ctx.lineTo(s * 0.09, -s * 0.26); ctx.lineTo(0, -s * 0.12);
  ctx.closePath(); ctx.fill();
  // Claws.
  ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = s * 0.045;
  for (const side of [-1, 1]) for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(side * s * 0.18 + i * s * 0.07, s * 0.44);
    ctx.lineTo(side * s * 0.18 + i * s * 0.09, s * 0.56);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawGoldenKey(ctx, x, y, size, time) {
  const s = size;
  const bob = Math.sin(time * 3.4) * s * 0.06;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.rotate(-0.5);
  const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, s * 0.85);
  glow.addColorStop(0, 'rgba(255,209,102,.65)');
  glow.addColorStop(1, 'rgba(255,209,102,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(0, 0, s * 0.85, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#f5b301'; ctx.lineWidth = s * 0.15; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(-s * 0.3, 0, s * 0.24, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-s * 0.08, 0); ctx.lineTo(s * 0.48, 0); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(s * 0.32, 0); ctx.lineTo(s * 0.32, s * 0.24);
  ctx.moveTo(s * 0.48, 0); ctx.lineTo(s * 0.48, s * 0.32);
  ctx.stroke();
  ctx.strokeStyle = '#fff3c4'; ctx.lineWidth = s * 0.05;
  ctx.beginPath(); ctx.arc(-s * 0.3, -s * 0.03, s * 0.24, Math.PI * 1.05, Math.PI * 1.55); ctx.stroke();
  ctx.restore();
}

export function drawGem(ctx, x, y, size, time) {
  const s = size;
  const bob = Math.sin(time * 3 + x * 0.05) * s * 0.05;
  ctx.save();
  ctx.translate(x, y + bob);
  const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, s * 0.7);
  glow.addColorStop(0, 'rgba(45,212,191,.55)');
  glow.addColorStop(1, 'rgba(45,212,191,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(0, 0, s * 0.7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#14b8a6';
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.42); ctx.lineTo(s * 0.3, -s * 0.08); ctx.lineTo(0, s * 0.46); ctx.lineTo(-s * 0.3, -s * 0.08);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#99f6e4';
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.42); ctx.lineTo(s * 0.3, -s * 0.08); ctx.lineTo(-s * 0.3, -s * 0.08);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#0f766e'; ctx.lineWidth = s * 0.045; ctx.stroke();
  ctx.restore();
}

// The exit: a golden arch of light, deliberately the brightest shape in
// the game, with a beacon so the goal is findable through fog.
export function drawExitGate(ctx, x, y, size, time, locked) {
  const s = size;
  ctx.save();
  ctx.translate(x, y);
  const pulse = 0.85 + Math.sin(time * 2.6) * 0.15;
  const halo = ctx.createRadialGradient(0, 0, 1, 0, 0, s * 1.5 * pulse);
  halo.addColorStop(0, 'rgba(255,224,138,.85)');
  halo.addColorStop(0.5, 'rgba(255,190,60,.35)');
  halo.addColorStop(1, 'rgba(255,190,60,0)');
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(0, 0, s * 1.5 * pulse, 0, Math.PI * 2); ctx.fill();
  // Light rays.
  ctx.strokeStyle = 'rgba(255,224,138,.5)'; ctx.lineWidth = s * 0.05; ctx.lineCap = 'round';
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2 + time * 0.35;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * s * 0.62, Math.sin(angle) * s * 0.62);
    ctx.lineTo(Math.cos(angle) * s * 0.86, Math.sin(angle) * s * 0.86);
    ctx.stroke();
  }
  // Arch pillars and lintel.
  ctx.fillStyle = '#b45309';
  ctx.fillRect(-s * 0.46, -s * 0.42, s * 0.16, s * 0.9);
  ctx.fillRect(s * 0.3, -s * 0.42, s * 0.16, s * 0.9);
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.arc(0, -s * 0.34, s * 0.46, Math.PI, 0);
  ctx.lineTo(s * 0.46, -s * 0.2); ctx.lineTo(-s * 0.46, -s * 0.2);
  ctx.closePath(); ctx.fill();
  // Doorway of light.
  const door = ctx.createLinearGradient(0, -s * 0.5, 0, s * 0.5);
  door.addColorStop(0, '#fffbe8');
  door.addColorStop(1, '#fbbf24');
  ctx.fillStyle = door;
  ctx.beginPath();
  ctx.moveTo(-s * 0.3, s * 0.48);
  ctx.lineTo(-s * 0.3, -s * 0.18);
  ctx.arc(0, -s * 0.18, s * 0.3, Math.PI, 0);
  ctx.lineTo(s * 0.3, s * 0.48);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#92400e'; ctx.lineWidth = s * 0.05; ctx.stroke();
  // Star crest.
  ctx.fillStyle = '#fff7d6';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 ? s * 0.07 : s * 0.16;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = Math.cos(angle) * radius; const py = -s * 0.52 + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fill();
  if (locked) {
    ctx.fillStyle = 'rgba(30,20,60,.45)';
    ctx.fillRect(-s * 0.3, -s * 0.3, s * 0.6, s * 0.78);
  }
  ctx.restore();
}

export function drawLockedDoor(ctx, x, y, size, vertical, hasKey, time) {
  const s = size;
  ctx.save();
  ctx.translate(x, y);
  if (!vertical) ctx.rotate(Math.PI / 2);
  const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, s * 0.8);
  glow.addColorStop(0, hasKey ? 'rgba(255,209,102,.6)' : 'rgba(167,139,250,.45)');
  glow.addColorStop(1, 'rgba(167,139,250,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(0, 0, s * 0.8, 0, Math.PI * 2); ctx.fill();
  // Portcullis bars across the corridor.
  ctx.fillStyle = '#4c1d95';
  ctx.fillRect(-s * 0.13, -s * 0.56, s * 0.26, s * 1.12);
  ctx.fillStyle = '#7c3aed';
  for (let i = -2; i <= 2; i++) ctx.fillRect(-s * 0.13, i * s * 0.22 - s * 0.035, s * 0.26, s * 0.07);
  ctx.fillStyle = '#2e1065';
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(-s * 0.13, i * s * 0.22 + s * 0.1);
    ctx.lineTo(0, i * s * 0.22 + s * 0.2);
    ctx.lineTo(s * 0.13, i * s * 0.22 + s * 0.1);
    ctx.closePath(); ctx.fill();
  }
  // Padlock: gold and bouncing when the keeper carries its key.
  const bounce = hasKey ? Math.abs(Math.sin(time * 6)) * s * 0.07 : 0;
  ctx.translate(0, -bounce);
  ctx.strokeStyle = '#d6d3e8'; ctx.lineWidth = s * 0.07;
  ctx.beginPath(); ctx.arc(0, -s * 0.1, s * 0.13, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = hasKey ? '#f5b301' : '#a78bfa';
  ctx.beginPath();
  const w = s * 0.34; const h = s * 0.3;
  ctx.roundRect(-w / 2, -s * 0.1, w, h, s * 0.06);
  ctx.fill();
  ctx.fillStyle = '#3b0764';
  ctx.beginPath(); ctx.arc(0, s * 0.02, s * 0.055, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(-s * 0.025, s * 0.02, s * 0.05, s * 0.1);
  ctx.restore();
}
