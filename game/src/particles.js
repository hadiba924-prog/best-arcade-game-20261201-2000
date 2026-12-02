// Sparks, shockwave rings, engine trails and floating score popups. One flat
// pool, allocated once, so an explosion never allocates mid-frame.
import { range } from './random.js';

const MAX_PARTICLES = 420;

export function createParticles(random) {
  return { list: [], random };
}

/** A burst of coloured sparks plus one expanding ring. */
export function spawnExplosion(particles, x, y, color, count = 26, power = 260) {
  const { list, random } = particles;
  for (let i = 0; i < count; i += 1) {
    if (list.length >= MAX_PARTICLES) return;
    const angle = random() * Math.PI * 2;
    const speed = range(random, power * 0.25, power);
    list.push({
      kind: 'spark',
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: range(random, 0.35, 0.8),
      maxLife: 0.8,
      size: range(random, 2, 5),
      color,
    });
  }
  if (list.length < MAX_PARTICLES) {
    list.push({ kind: 'ring', x, y, life: 0.45, maxLife: 0.45, size: 6, color });
  }
}

/** A short-lived engine ember behind the ship. */
export function spawnTrail(particles, x, y, color) {
  const { list, random } = particles;
  if (list.length >= MAX_PARTICLES) return;
  list.push({
    kind: 'spark',
    x: x + range(random, -3, 3), y,
    vx: range(random, -14, 14),
    vy: range(random, 90, 170),
    life: 0.3, maxLife: 0.3,
    size: range(random, 1.5, 3),
    color,
  });
}

/** A rising "+120" style popup. */
export function spawnScoreText(particles, x, y, text, color = '#ffd166') {
  const { list } = particles;
  if (list.length >= MAX_PARTICLES) return;
  list.push({ kind: 'text', x, y, vx: 0, vy: -46, life: 0.9, maxLife: 0.9, size: 15, color, text });
}

export function updateParticles(particles, dt) {
  const { list } = particles;
  for (let i = list.length - 1; i >= 0; i -= 1) {
    const p = list[i];
    p.life -= dt;
    if (p.life <= 0) {
      list.splice(i, 1);
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.kind === 'spark') {
      p.vx *= 1 - 2.4 * dt;
      p.vy *= 1 - 2.4 * dt;
    } else if (p.kind === 'ring') {
      p.size += 620 * dt;
    }
  }
}

export function drawParticles(ctx, particles) {
  for (const p of particles.list) {
    const fade = Math.max(p.life / p.maxLife, 0);
    if (p.kind === 'spark') {
      ctx.globalAlpha = fade;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * fade + 0.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'ring') {
      ctx.globalAlpha = fade * 0.9;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.globalAlpha = Math.min(fade * 1.4, 1);
      ctx.fillStyle = p.color;
      ctx.font = `bold ${p.size}px ${'system-ui, sans-serif'}`;
      ctx.textAlign = 'center';
      ctx.fillText(p.text, p.x, p.y);
    }
  }
  ctx.globalAlpha = 1;
}
