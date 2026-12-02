// Everything the eye sees: the starfield, the ships, the bullets, the particles
// and the HUD — score dead centre at the top, lives as ship icons top-left,
// the wave top-right — plus the title, pause and game-over screens.
import { FIELD, FONT_FALLBACK, PALETTE } from './config.js';
import { drawBullets } from './bullets.js';
import { drawEnemy } from './enemies.js';
import { drawParticles } from './particles.js';
import { drawPlayer } from './player.js';
import { drawPowerups } from './powerups.js';
import { drawStarfield } from './starfield.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function drawLives(ctx, lives) {
  ctx.save();
  ctx.translate(28, 30);
  for (let i = 0; i < lives; i += 1) {
    ctx.save();
    ctx.translate(i * 30, 0);
    ctx.scale(0.55, 0.55);
    ctx.fillStyle = PALETTE.player;
    ctx.shadowColor = PALETTE.player;
    ctx.shadowBlur = 10;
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
    ctx.restore();
  }
  ctx.restore();
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 12px ${FONT_FALLBACK}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('LIVES', 28, 58);
}

function drawHud(ctx, state, best) {
  // Top bar.
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(0, 0, FIELD.width, 64);
  ctx.fillStyle = 'rgba(34, 230, 255, 0.35)';
  ctx.fillRect(0, 64, FIELD.width, 2);

  drawLives(ctx, state.lives);

  // Score, dead centre.
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 12px ${FONT_FALLBACK}`;
  ctx.textAlign = 'center';
  ctx.fillText('SCORE', FIELD.width / 2, 22);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 30px ${FONT_FALLBACK}`;
  ctx.fillText(String(state.score).padStart(6, '0'), FIELD.width / 2, 52);

  // Wave, top-right, with the combo multiplier under it.
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 12px ${FONT_FALLBACK}`;
  ctx.textAlign = 'right';
  ctx.fillText('WAVE', FIELD.width - 28, 22);
  ctx.fillStyle = PALETTE.waveBanner;
  ctx.font = `700 30px ${FONT_FALLBACK}`;
  ctx.fillText(String(state.wave), FIELD.width - 28, 52);
  if (state.combo > 1) {
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `700 16px ${FONT_FALLBACK}`;
    ctx.fillText(`COMBO x${state.combo}`, FIELD.width - 28, 84);
  }

  // Best score, small, under the lives.
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 12px ${FONT_FALLBACK}`;
  ctx.textAlign = 'left';
  ctx.fillText(`BEST ${Math.max(best, state.score)}`, 28, 84);

  // Boss health bar, under the top bar.
  if (state.boss) {
    const width = 420;
    const x = (FIELD.width - width) / 2;
    const y = 78;
    ctx.fillStyle = 'rgba(255, 46, 99, 0.25)';
    ctx.fillRect(x, y, width, 10);
    ctx.fillStyle = '#ff2e63';
    ctx.fillRect(x, y, width * Math.max(state.boss.hp / state.boss.maxHp, 0), 10);
    ctx.fillStyle = '#ff8fa8';
    ctx.font = `700 12px ${FONT_FALLBACK}`;
    ctx.textAlign = 'center';
    ctx.fillText('CAPITAL SHIP', FIELD.width / 2, y + 26);
  }

  // Weapon / shield timers, bottom-left.
  const player = state.player;
  let line = 690;
  if (player.weapon !== 'single' && player.weaponTimer > 0) {
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `700 14px ${FONT_FALLBACK}`;
    ctx.textAlign = 'left';
    ctx.fillText(`${player.weapon.toUpperCase()} ${Math.ceil(player.weaponTimer)}s`, 24, line);
    line -= 20;
  }
  if (player.shield > 0) {
    ctx.fillStyle = '#7df9ff';
    ctx.font = `700 14px ${FONT_FALLBACK}`;
    ctx.textAlign = 'left';
    ctx.fillText(`SHIELD ${Math.ceil(player.shield)}s`, 24, line);
  }

  // Wave banner.
  if (state.waveBanner > 0) {
    const alpha = Math.min(state.waveBanner, 1);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = PALETTE.waveBanner;
    ctx.font = `800 44px ${FONT_FALLBACK}`;
    ctx.textAlign = 'center';
    ctx.shadowColor = PALETTE.waveBanner;
    ctx.shadowBlur = 24;
    ctx.fillText(state.waveBannerText, FIELD.width / 2, 330);
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  }

  // Power-up pickup toast.
  if (state.messageTimer > 0) {
    ctx.globalAlpha = Math.min(state.messageTimer, 1);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `700 22px ${FONT_FALLBACK}`;
    ctx.textAlign = 'center';
    ctx.fillText(state.message, FIELD.width / 2, 620);
    ctx.globalAlpha = 1;
  }
}

function drawTitle(ctx, state, best) {
  ctx.fillStyle = 'rgba(3, 4, 16, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#22e6ff';
  ctx.font = `800 96px ${FONT_FALLBACK}`;
  ctx.shadowColor = '#22e6ff';
  ctx.shadowBlur = 34;
  ctx.fillText('NEON VOID', FIELD.width / 2, 250);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `700 26px ${FONT_FALLBACK}`;
  ctx.fillText('A NEON SPACE SHOOTER', FIELD.width / 2, 296);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `400 19px ${FONT_FALLBACK}`;
  ctx.fillText('Blast the swarm. Chain kills for combos. Survive the capital ship.', FIELD.width / 2, 350);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `400 17px ${FONT_FALLBACK}`;
  ctx.fillText('MOVE  —  WASD / ARROWS / MOUSE        FIRE  —  SPACE / CLICK        PAUSE  —  P', FIELD.width / 2, 410);
  ctx.fillText('Grab S for spread shot, R for rapid fire, H for a shield, + for an extra life.', FIELD.width / 2, 442);
  if (best > 0) {
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `700 20px ${FONT_FALLBACK}`;
    ctx.fillText(`BEST SCORE  ${best}`, FIELD.width / 2, 500);
  }
  const blink = 0.55 + 0.45 * Math.sin(state.time * 4);
  ctx.globalAlpha = blink;
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 24px ${FONT_FALLBACK}`;
  ctx.fillText('PRESS SPACE OR CLICK TO LAUNCH', FIELD.width / 2, 566);
  ctx.globalAlpha = 1;
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(3, 4, 16, 0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = `800 64px ${FONT_FALLBACK}`;
  ctx.fillText('PAUSED', FIELD.width / 2, 350);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `400 20px ${FONT_FALLBACK}`;
  ctx.fillText('Press P or Space to keep flying', FIELD.width / 2, 396);
}

function drawGameOver(ctx, state, best) {
  ctx.fillStyle = 'rgba(10, 2, 8, 0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff5d73';
  ctx.font = `800 76px ${FONT_FALLBACK}`;
  ctx.shadowColor = '#ff5d73';
  ctx.shadowBlur = 30;
  ctx.fillText('GAME OVER', FIELD.width / 2, 250);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 18px ${FONT_FALLBACK}`;
  ctx.fillText('FINAL SCORE', FIELD.width / 2, 320);
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 88px ${FONT_FALLBACK}`;
  ctx.shadowColor = '#22e6ff';
  ctx.shadowBlur = 26;
  ctx.fillText(String(state.score), FIELD.width / 2, 414);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `700 22px ${FONT_FALLBACK}`;
  ctx.fillText(`BEST  ${Math.max(best, state.score)}      •      WAVE ${state.wave}      •      ${state.kills} KILLS`, FIELD.width / 2, 470);
  const blink = 0.55 + 0.45 * Math.sin(state.time * 4);
  ctx.globalAlpha = blink;
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 22px ${FONT_FALLBACK}`;
  ctx.fillText('PRESS SPACE OR CLICK TO FLY AGAIN', FIELD.width / 2, 540);
  ctx.globalAlpha = 1;
}

/** Paint one frame. `screen` is one of the SCREEN_* constants. */
export function drawGame(ctx, world, screen, best, time) {
  const state = world.state;
  ctx.save();
  if (state.shake > 0) {
    const amount = state.shake * 14;
    ctx.translate((Math.random() - 0.5) * amount, (Math.random() - 0.5) * amount);
  }
  drawStarfield(ctx, world.starfield, time);
  drawPowerups(ctx, state.powerups, time);
  for (const enemy of state.enemies) drawEnemy(ctx, enemy, time);
  drawBullets(ctx, world.bullets, time);
  if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawPlayer(ctx, state.player, time);
  drawParticles(ctx, world.particles);
  ctx.restore();

  if (screen === SCREEN_TITLE) {
    drawTitle(ctx, state, best);
    drawHud(ctx, state, best);
  } else {
    drawHud(ctx, state, best);
    if (screen === SCREEN_PAUSED) drawPaused(ctx);
    else if (screen === SCREEN_OVER) drawGameOver(ctx, state, best);
  }
}
