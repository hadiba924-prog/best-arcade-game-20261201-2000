// Bullets, both ways: the player's cyan bolts (single, triple spread or rapid
// stream) and the enemies' red orbs. One flat pool per side, recycled in place.
import { BULLET, FIELD } from './config.js';

export function createBullets() {
  return { player: [], enemy: [] };
}

export function firePlayerShot(bullets, player) {
  const speed = BULLET.playerSpeed;
  const spawn = (x, y, vx, vy) => {
    bullets.player.push({ x, y, vx, vy, radius: BULLET.playerRadius });
  };
  if (player.weapon === 'spread') {
    spawn(player.x - 10, player.y - 14, -140, speed);
    spawn(player.x, player.y - 20, 0, speed);
    spawn(player.x + 10, player.y - 14, 140, speed);
  } else {
    spawn(player.x, player.y - 20, 0, speed);
  }
}

/** One aimed orb from a gunner at the player. */
export function fireAimedShot(bullets, fromX, fromY, toX, toY) {
  const dx = toX - fromX;
  const dy = toY - fromY;
  const distance = Math.hypot(dx, dy) || 1;
  bullets.enemy.push({
    x: fromX,
    y: fromY + 12,
    vx: (dx / distance) * BULLET.enemySpeed,
    vy: (dy / distance) * BULLET.enemySpeed,
    radius: BULLET.enemyRadius,
  });
}

/** A radial burst from the boss: `count` orbs in a fan. */
export function fireRadialBurst(bullets, fromX, fromY, count = 9) {
  for (let i = 0; i < count; i += 1) {
    const angle = Math.PI / 2 + ((i - (count - 1) / 2) / (count - 1)) * Math.PI * 0.9;
    bullets.enemy.push({
      x: fromX,
      y: fromY + 20,
      vx: Math.cos(angle) * BULLET.enemySpeed,
      vy: Math.sin(angle) * BULLET.enemySpeed,
      radius: BULLET.enemyRadius,
    });
  }
}

export function updateBullets(bullets, dt) {
  for (const side of [bullets.player, bullets.enemy]) {
    for (let i = side.length - 1; i >= 0; i -= 1) {
      const b = side[i];
      b.x += b.vx * dt;
      b.y += (side === bullets.player ? -b.vy : b.vy) * dt;
      if (b.y < -24 || b.y > FIELD.height + 24 || b.x < -24 || b.x > FIELD.width + 24) side.splice(i, 1);
    }
  }
}

export function drawBullets(ctx, bullets, time) {
  ctx.save();
  ctx.shadowBlur = 12;
  for (const b of bullets.player) {
    ctx.shadowColor = '#22e6ff';
    ctx.fillStyle = '#7df9ff';
    ctx.beginPath();
    ctx.ellipse(b.x, b.y, 3.5, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.ellipse(b.x, b.y, 1.5, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const pulse = 0.75 + 0.25 * Math.sin(time * 10);
  for (const b of bullets.enemy) {
    ctx.globalAlpha = pulse;
    ctx.shadowColor = '#ff5d73';
    ctx.fillStyle = '#ff5d73';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd7dc';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}
