// Power-ups: floating hexagons that drift down, magnetise toward the ship when
// close, and grant a weapon, a shield or an extra life.
import { FIELD, POWERUP } from './config.js';
import { range } from './random.js';

export const POWERUP_KINDS = ['spread', 'rapid', 'shield', 'life'];

export const POWERUP_LABELS = {
  spread: { letter: 'S', color: '#ffb020', name: 'SPREAD SHOT' },
  rapid: { letter: 'R', color: '#22e6ff', name: 'RAPID FIRE' },
  shield: { letter: 'H', color: '#7df9ff', name: 'SHIELD' },
  life: { letter: '+', color: '#ff5d73', name: 'EXTRA LIFE' },
};

export function spawnPowerup(random, x, y, kind) {
  return {
    kind: kind ?? POWERUP_KINDS[Math.floor(random() * POWERUP_KINDS.length)],
    x,
    y,
    vy: POWERUP.fallSpeed,
    radius: POWERUP.radius,
    age: 0,
    wobble: range(random, 0, Math.PI * 2),
  };
}

export function updatePowerups(powerups, dt, player) {
  for (let i = powerups.length - 1; i >= 0; i -= 1) {
    const p = powerups[i];
    p.age += dt;
    p.y += p.vy * dt;
    p.x += Math.sin(p.age * 2 + p.wobble) * 24 * dt;
    const dx = player.x - p.x;
    const dy = player.y - p.y;
    const distance = Math.hypot(dx, dy);
    if (distance < POWERUP.magnetRadius) {
      p.x += (dx / (distance || 1)) * 260 * dt;
      p.y += (dy / (distance || 1)) * 260 * dt;
    }
    if (p.y > FIELD.height + 30) powerups.splice(i, 1);
  }
}

export function drawPowerups(ctx, powerups, time) {
  for (const p of powerups) {
    const label = POWERUP_LABELS[p.kind];
    const bob = Math.sin(time * 3 + p.wobble) * 2;
    ctx.save();
    ctx.translate(p.x, p.y + bob);
    ctx.shadowColor = label.color;
    ctx.shadowBlur = 14;
    ctx.fillStyle = 'rgba(6, 10, 28, 0.9)';
    ctx.strokeStyle = label.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const angle = (i / 6) * Math.PI * 2 - Math.PI / 2;
      const px = Math.cos(angle) * POWERUP.radius;
      const py = Math.sin(angle) * POWERUP.radius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = label.color;
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label.letter, 0, 1);
    ctx.restore();
  }
}
