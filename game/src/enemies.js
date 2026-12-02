// Enemy ships and asteroids: five kinds with distinct silhouettes, movement and
// behaviour, plus the wave boss — a capital ship that strafes the top of the
// screen and fires radial bursts.
import { BOSS, ENEMY, FIELD } from './config.js';
import { range } from './random.js';

export function spawnEnemy(random, kind, wave) {
  const spec = ENEMY[kind];
  const x = range(random, 50, FIELD.width - 50);
  const speedBoost = 1 + (wave - 1) * 0.06;
  return {
    kind,
    x,
    y: -40,
    vx: 0,
    vy: spec.speed * speedBoost,
    radius: spec.radius,
    hp: spec.hp,
    maxHp: spec.hp,
    score: spec.score,
    color: spec.color,
    phase: random() * Math.PI * 2,
    age: 0,
    fireTimer: range(random, 1.2, 2.4),
    baseX: x,
  };
}

export function spawnBoss(wave) {
  const hp = BOSS.baseHp + wave * BOSS.hpPerWave;
  return {
    kind: 'boss',
    x: FIELD.width / 2,
    y: 110,
    vx: 0,
    vy: 0,
    radius: BOSS.radius,
    hp,
    maxHp: hp,
    score: BOSS.score,
    color: BOSS.color,
    phase: 0,
    age: 0,
    fireTimer: 2.2,
    baseX: FIELD.width / 2,
  };
}

/**
 * Advance one enemy. Returns 'shoot' when a gunner or the boss fires this step
 * (the world turns that into enemy bullets).
 */
export function updateEnemy(enemy, dt, playerX, playerY) {
  enemy.age += dt;
  const { kind } = enemy;
  if (kind === 'drifter') {
    enemy.y += enemy.vy * dt;
    enemy.x = enemy.baseX + Math.sin(enemy.age * 1.1 + enemy.phase) * 46;
  } else if (kind === 'weaver') {
    enemy.y += enemy.vy * dt;
    enemy.x = enemy.baseX + Math.sin(enemy.age * 3.2 + enemy.phase) * 130;
  } else if (kind === 'diver') {
    if (enemy.y < 180) {
      enemy.y += enemy.vy * dt;
    } else {
      const dx = playerX - enemy.x;
      const dy = playerY - enemy.y;
      const distance = Math.hypot(dx, dy) || 1;
      enemy.vx = (dx / distance) * 300;
      enemy.vy = (dy / distance) * 300;
      enemy.x += enemy.vx * dt;
      enemy.y += enemy.vy * dt;
    }
  } else if (kind === 'gunner') {
    enemy.y += enemy.vy * dt;
    if (enemy.y > 150) enemy.vy = 12;
    enemy.fireTimer -= dt;
    if (enemy.fireTimer <= 0 && enemy.y > 0 && enemy.y < 420) {
      enemy.fireTimer = 2.1;
      return 'shoot';
    }
  } else if (kind === 'asteroid') {
    enemy.y += enemy.vy * dt;
    enemy.phase += dt * 0.8;
  } else if (kind === 'boss') {
    enemy.x = enemy.baseX + Math.sin(enemy.age * 0.7) * 380;
    enemy.y = 110 + Math.sin(enemy.age * 1.3) * 26;
    enemy.fireTimer -= dt;
    if (enemy.fireTimer <= 0) {
      enemy.fireTimer = 1.7;
      return 'shoot';
    }
  }
  return null;
}

/** Draw one enemy with a neon glow in its own colour and shape. */
export function drawEnemy(ctx, enemy, time) {
  const { x, y, color } = enemy;
  ctx.save();
  ctx.translate(x, y);
  ctx.shadowColor = color;
  ctx.shadowBlur = 16;
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  if (enemy.kind === 'drifter') {
    // Arrowhead dart.
    ctx.beginPath();
    ctx.moveTo(0, 18);
    ctx.lineTo(15, -10);
    ctx.lineTo(0, -4);
    ctx.lineTo(-15, -10);
    ctx.closePath();
    ctx.fill();
  } else if (enemy.kind === 'weaver') {
    // Twin-blade wasp.
    ctx.beginPath();
    ctx.moveTo(0, 16);
    ctx.lineTo(9, -2);
    ctx.lineTo(18, -12);
    ctx.lineTo(5, -8);
    ctx.lineTo(0, -14);
    ctx.lineTo(-5, -8);
    ctx.lineTo(-18, -12);
    ctx.lineTo(-9, -2);
    ctx.closePath();
    ctx.fill();
  } else if (enemy.kind === 'diver') {
    // Spiked orb that spins as it dives.
    ctx.rotate(Math.sin(enemy.age * 6) * 0.3);
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const angle = (i / 8) * Math.PI * 2;
      const r = i % 2 === 0 ? 18 : 9;
      ctx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
    }
    ctx.closePath();
    ctx.fill();
  } else if (enemy.kind === 'gunner') {
    // Hex turret with a hot barrel.
    ctx.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const angle = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const px = Math.cos(angle) * 20;
      const py = Math.sin(angle) * 20;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(0, 8, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.kind === 'asteroid') {
    // Tumbling rock, grey with a neon rim.
    ctx.rotate(enemy.phase);
    ctx.fillStyle = '#5b6b82';
    ctx.beginPath();
    for (let i = 0; i < 9; i += 1) {
      const angle = (i / 9) * Math.PI * 2;
      const r = 30 - ((i * 7) % 11);
      const px = Math.cos(angle) * r;
      const py = Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#9aa7b8';
    ctx.beginPath();
    ctx.arc(-8, -6, 6, 0, Math.PI * 2);
    ctx.arc(10, 10, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.kind === 'boss') {
    // Capital ship: wide hull, twin prongs, glowing core.
    ctx.beginPath();
    ctx.moveTo(0, 46);
    ctx.lineTo(58, 18);
    ctx.lineTo(64, -26);
    ctx.lineTo(28, -18);
    ctx.lineTo(0, -34);
    ctx.lineTo(-28, -18);
    ctx.lineTo(-64, -26);
    ctx.lineTo(-58, 18);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    const pulse = 0.7 + 0.3 * Math.sin(time * 5);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(0, 6, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#0b2a4a';
    ctx.beginPath();
    ctx.arc(-34, -8, 5, 0, Math.PI * 2);
    ctx.arc(34, -8, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Small ships show a health pip when hurt; the boss has its own bar in the HUD.
  if (enemy.hp < enemy.maxHp && enemy.kind !== 'boss') {
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    const width = 26;
    ctx.fillRect(-width / 2, -enemy.radius - 10, width * (enemy.hp / enemy.maxHp), 3);
  }
  ctx.restore();
}
