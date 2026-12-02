// The screenshot scenes behind ?shot=start|play|wave|end. Each one plays the
// real rules forward from a fresh world for a fixed amount of time, steered by
// a simple autopilot — line up under the nearest enemy, dodge incoming orbs,
// fire constantly — so the frame is what a short game really looks like and
// the same seed always gives the same frame.
import { FIELD, STEP } from './config.js';
import { EVENT_OVER, resetWorld, stepWorld } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 24;
const WAVE_SECONDS = 78;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;

/** Seconds until the ship, moving in `direction`, is hit by an enemy orb. */
function timeToHit(state, bullets, direction, horizon) {
  const player = state.player;
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    const x = Math.min(FIELD.width - player.radius, Math.max(player.radius, player.x + direction * 460 * t));
    for (const bullet of bullets.enemy) {
      const y = bullet.y + bullet.vy * t;
      if (Math.abs(y - player.y) < 26 && Math.abs(bullet.x + bullet.vx * t - x) < 34) return t;
    }
    for (const enemy of state.enemies) {
      if (enemy.y + enemy.radius > player.y - player.radius && enemy.y - enemy.radius < player.y + player.radius) {
        if (Math.abs(enemy.x - x) < enemy.radius + player.radius) return t;
      }
    }
  }
  return Infinity;
}

/**
 * Steer toward the lowest enemy (so shots land) unless an orb is about to hit,
 * in which case sidestep the way that stays safe longest. Returns { x, firing }.
 */
function autopilot(world, horizon) {
  const state = world.state;
  const player = state.player;
  let target = null;
  for (const enemy of state.enemies) {
    if (enemy.y < 0) continue;
    if (target === null || enemy.y > target.y) target = enemy;
  }
  const centre = player.x;
  let wanted = 0;
  if (target) {
    const dx = target.x - centre;
    wanted = dx > 14 ? 1 : dx < -14 ? -1 : 0;
  }
  const danger = timeToHit(state, world.bullets, wanted, horizon);
  if (danger === Infinity) return { x: wanted, firing: true };
  let best = 0;
  let bestTime = timeToHit(state, world.bullets, 0, horizon);
  for (const direction of [-1, 1]) {
    const time = timeToHit(state, world.bullets, direction, horizon);
    if (time > bestTime) {
      bestTime = time;
      best = direction;
    }
  }
  return { x: best, firing: true };
}

/** Set the world to the named scene and return the screen to draw over it. */
export function stageShot(name, world) {
  let state = world.state;
  if (name !== 'play' && name !== 'wave' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) {
      stepWorld(world, STEP, { x: 0, y: 0 }, null, false, true);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  resetWorld(world);
  state = world.state;
  state.phase = 'play';
  const horizon = name === 'end' ? 0.22 : 0.7;
  const limit = name === 'end' ? END_LIMIT_SECONDS : name === 'wave' ? WAVE_SECONDS : PLAY_SECONDS;
  let over = false;
  for (let i = 0; i < limit / STEP; i += 1) {
    const pilot = autopilot(world, horizon);
    const events = stepWorld(world, STEP, { x: pilot.x, y: 0 }, null, pilot.firing, false);
    if (events & EVENT_OVER) {
      over = true;
      break;
    }
    // Stop on a busy frame, not on a wave boundary: several enemies on screen
    // and the ship mid-fight. Count only enemies that have entered the field.
    const visible = state.enemies.filter((enemy) => enemy.y > 40 && enemy.y < 620).length;
    if (name === 'play' && state.wave >= 2 && visible >= 6 && state.time > 10) break;
    if (name === 'wave' && state.wave >= 3 && visible >= 7 && state.time > 40) break;
  }
  if (name === 'end' && !over) {
    // The weak pilot survived: force the ending by draining its lives.
    state.player.lives = 0;
    state.lives = 0;
    state.over = true;
    over = true;
  }
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: state.score };
}
