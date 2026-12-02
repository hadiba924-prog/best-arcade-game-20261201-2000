// The player's ship: a neon interceptor with a glowing hull, engine flame and
// three weapon states (single, spread, rapid) plus a timed shield bubble.
import { FIELD, PLAYER } from './config.js';

export function createPlayer() {
  return {
    x: FIELD.width / 2,
    y: FIELD.height - 90,
    vx: 0,
    vy: 0,
    radius: PLAYER.radius,
    lives: PLAYER.startLives,
    fireTimer: 0,
    invulnerable: 0,
    shield: 0,
    weapon: 'single',
    weaponTimer: 0,
    trailTimer: 0,
  };
}

export function resetPlayer(player) {
  player.x = FIELD.width / 2;
  player.y = FIELD.height - 90;
  player.vx = 0;
  player.vy = 0;
  player.fireTimer = 0;
  player.invulnerable = PLAYER.invulnerable;
  player.shield = 0;
  player.weapon = 'single';
  player.weaponTimer = 0;
}

/**
 * Steer toward the keys (or the pointer when the mouse is steering), fire when
 * asked, and count the weapon and shield timers down. Returns true when a shot
 * should be spawned this step.
 */
export function updatePlayer(player, dt, axes, pointer, firing) {
  const target = { x: 0, y: 0 };
  if (pointer) {
    const dx = pointer.x - player.x;
    const dy = pointer.y - player.y;
    const distance = Math.hypot(dx, dy);
    if (distance > 6) {
      target.x = (dx / distance) * Math.min(distance / 40, 1);
      target.y = (dy / distance) * Math.min(distance / 40, 1);
    }
  } else {
    target.x = axes.x;
    target.y = axes.y;
  }
  const length = Math.hypot(target.x, target.y) || 1;
  const speed = PLAYER.speed;
  player.vx = (target.x / length) * speed * Math.min(Math.hypot(target.x, target.y), 1);
  player.vy = (target.y / length) * speed * Math.min(Math.hypot(target.x, target.y), 1);
  player.x = Math.min(FIELD.width - player.radius, Math.max(player.radius, player.x + player.vx * dt));
  player.y = Math.min(FIELD.height - player.radius - 8, Math.max(120, player.y + player.vy * dt));

  if (player.invulnerable > 0) player.invulnerable -= dt;
  if (player.shield > 0) player.shield -= dt;
  if (player.weaponTimer > 0) {
    player.weaponTimer -= dt;
    if (player.weaponTimer <= 0) player.weapon = 'single';
  }
  player.fireTimer -= dt;
  const interval = player.weapon === 'rapid' ? PLAYER.rapidFireInterval : PLAYER.fireInterval;
  if (firing && player.fireTimer <= 0) {
    player.fireTimer = interval;
    return true;
  }
  return false;
}

/** Give the ship a timed weapon or shield. */
export function applyPowerup(player, kind) {
  if (kind === 'shield') {
    player.shield = PLAYER.shieldSeconds;
  } else if (kind === 'spread' || kind === 'rapid') {
    player.weapon = kind;
    player.weaponTimer = PLAYER.weaponSeconds;
  } else if (kind === 'life') {
    player.lives = Math.min(player.lives + 1, 5);
  }
}

export function drawPlayer(ctx, player, time) {
  if (player.invulnerable > 0 && Math.floor(time * 14) % 2 === 0) return;
  const { x, y } = player;
  const flame = 14 + Math.sin(time * 34) * 5 + Math.abs(player.vy) * 0.02;

  ctx.save();
  ctx.translate(x, y);
  // Engine flame.
  ctx.fillStyle = '#ff9f1c';
  ctx.shadowColor = '#ff9f1c';
  ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.moveTo(-6, 14);
  ctx.lineTo(0, 14 + flame);
  ctx.lineTo(6, 14);
  ctx.closePath();
  ctx.fill();
  // Hull: a swept interceptor in cyan with a hot core.
  ctx.shadowColor = '#22e6ff';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#22e6ff';
  ctx.beginPath();
  ctx.moveTo(0, -22);
  ctx.lineTo(7, -4);
  ctx.lineTo(20, 10);
  ctx.lineTo(10, 14);
  ctx.lineTo(0, 10);
  ctx.lineTo(-10, 14);
  ctx.lineTo(-20, 10);
  ctx.lineTo(-7, -4);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#e8fbff';
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(4, -2);
  ctx.lineTo(0, 6);
  ctx.lineTo(-4, -2);
  ctx.closePath();
  ctx.fill();
  // Cockpit.
  ctx.fillStyle = '#0b2a4a';
  ctx.beginPath();
  ctx.arc(0, -6, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Shield bubble.
  if (player.shield > 0) {
    ctx.save();
    ctx.globalAlpha = 0.35 + 0.15 * Math.sin(time * 6);
    ctx.strokeStyle = '#7df9ff';
    ctx.lineWidth = 2.5;
    ctx.shadowColor = '#7df9ff';
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(x, y, PLAYER.radius + 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}
