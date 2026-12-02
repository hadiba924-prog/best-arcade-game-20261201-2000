// The backdrop: three parallax star layers drifting down at different speeds
// over two soft nebula glows, plus a faint grid that gives the void depth.
// Stars are placed once from the seeded random generator, so the title screen
// and every screenshot share the same sky.
import { FIELD } from './config.js';
import { range } from './random.js';

const LAYERS = [
  { count: 70, speed: 18, size: 1, alpha: 0.45 },
  { count: 50, speed: 46, size: 1.6, alpha: 0.7 },
  { count: 28, speed: 95, size: 2.4, alpha: 1 },
];

export function createStarfield(random) {
  const stars = [];
  for (const layer of LAYERS) {
    for (let i = 0; i < layer.count; i += 1) {
      stars.push({
        x: range(random, 0, FIELD.width),
        y: range(random, 0, FIELD.height),
        speed: layer.speed * range(random, 0.7, 1.3),
        size: layer.size,
        alpha: layer.alpha,
        twinkle: range(random, 0, Math.PI * 2),
      });
    }
  }
  const nebulae = [
    { x: 260, y: 150, r: 320, hue: '27, 15, 59' },
    { x: 1080, y: 520, r: 360, hue: '10, 42, 74' },
    { x: 700, y: 80, r: 220, hue: '46, 10, 58' },
  ];
  return { stars, nebulae };
}

/** Advance the stars; `speed` multiplies the drift (faster while playing). */
export function updateStarfield(field, dt, speed = 1) {
  for (const star of field.stars) {
    star.y += star.speed * speed * dt;
    star.twinkle += dt * 2;
    if (star.y > FIELD.height + 4) {
      star.y = -4;
      star.x = (star.x + 173) % FIELD.width;
    }
  }
}

/** Paint the gradient, nebulae, grid and stars. */
export function drawStarfield(ctx, field, time) {
  const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  gradient.addColorStop(0, '#040312');
  gradient.addColorStop(0.6, '#0a0d2a');
  gradient.addColorStop(1, '#0d1030');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  for (const nebula of field.nebulae) {
    const glow = ctx.createRadialGradient(nebula.x, nebula.y, 0, nebula.x, nebula.y, nebula.r);
    glow.addColorStop(0, `rgba(${nebula.hue}, 0.55)`);
    glow.addColorStop(1, `rgba(${nebula.hue}, 0)`);
    ctx.fillStyle = glow;
    ctx.fillRect(nebula.x - nebula.r, nebula.y - nebula.r, nebula.r * 2, nebula.r * 2);
  }

  ctx.strokeStyle = 'rgba(80, 120, 255, 0.05)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 80; x < FIELD.width; x += 80) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, FIELD.height);
  }
  for (let y = 80; y < FIELD.height; y += 80) {
    ctx.moveTo(0, y);
    ctx.lineTo(FIELD.width, y);
  }
  ctx.stroke();

  for (const star of field.stars) {
    const twinkle = 0.75 + 0.25 * Math.sin(star.twinkle + time);
    ctx.globalAlpha = star.alpha * twinkle;
    ctx.fillStyle = '#dfe9ff';
    ctx.fillRect(star.x, star.y, star.size, star.size * 3);
  }
  ctx.globalAlpha = 1;
}
