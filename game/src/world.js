// The game state: waves, spawning, collisions, combo scoring and lives. The
// world knows nothing about the screen or the canvas; it only steps the
// simulation and reports events as bit flags.
import { FIELD, POWERUP, WAVE } from './config.js';
import { createBullets, fireAimedShot, firePlayerShot, fireRadialBurst, updateBullets } from './bullets.js';
import { spawnBoss, spawnEnemy, updateEnemy } from './enemies.js';
import { createParticles, spawnExplosion, spawnScoreText, spawnTrail, updateParticles } from './particles.js';
import { applyPowerup, createPlayer, resetPlayer, updatePlayer } from './player.js';
import { createStarfield, updateStarfield } from './starfield.js';
import { POWERUP_LABELS, spawnPowerup, updatePowerups } from './powerups.js';
import { chance, pick } from './random.js';

export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_WAVE_CLEAR = 4;
export const EVENT_BOSS = 8;

const WAVE_KINDS = {
  1: ['drifter', 'weaver'],
  2: ['drifter', 'weaver', 'diver'],
  3: ['drifter', 'weaver', 'diver', 'gunner'],
  4: ['drifter', 'weaver', 'diver', 'gunner', 'asteroid'],
};
const SPAWN_KINDS = ['drifter', 'weaver', 'diver', 'gunner', 'asteroid'];

function waveKinds(wave) {
  if (wave % WAVE.bossEvery === 0) return ['drifter', 'weaver'];
  return WAVE_KINDS[Math.min(wave, 4)] ?? SPAWN_KINDS;
}

function circlesHit(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const reach = a.radius + b.radius;
  return dx * dx + dy * dy < reach * reach;
}

export function createWorld(random, sound) {
  const world = {
    random,
    sound,
    state: null,
    starfield: createStarfield(random),
    particles: createParticles(random),
    bullets: createBullets(),
  };
  world.state = freshState(world);
  return world;
}

function freshState(world) {
  return {
    player: createPlayer(),
    enemies: [],
    powerups: [],
    score: 0,
    best: 0,
    lives: 3,
    wave: 1,
    combo: 1,
    comboTimer: 0,
    kills: 0,
    time: 0,
    spawnQueue: 0,
    spawnTimer: 0,
    waveBanner: 0,
    waveBannerText: '',
    bossSpawned: false,
    boss: null,
    shake: 0,
    over: false,
    phase: 'title',
    message: '',
    messageTimer: 0,
  };
}

export function resetWorld(world) {
  world.state = freshState(world);
  world.bullets = createBullets();
  world.particles = createParticles(world.random);
  startWave(world, 1);
}

function startWave(world, wave) {
  const state = world.state;
  state.wave = wave;
  state.spawnTimer = 0.6;
  state.bossSpawned = false;
  state.boss = null;
  if (wave % WAVE.bossEvery === 0) {
    state.spawnQueue = 4 + wave;
    state.waveBannerText = `WAVE ${wave} — CAPITAL SHIP INBOUND`;
    world.sound?.bossAlarm();
  } else {
    state.spawnQueue = WAVE.baseCount + wave * WAVE.perWave;
    state.waveBannerText = `WAVE ${wave}`;
  }
  state.waveBanner = 2.2;
}

function spawnNext(world) {
  const state = world.state;
  const kinds = waveKinds(state.wave);
  // From wave 2 on, enemies arrive in pairs: the field stays busy.
  const batch = state.wave >= 2 ? 2 : 1;
  for (let i = 0; i < batch && state.spawnQueue > 0; i += 1) {
    const kind = pick(world.random, kinds);
    state.enemies.push(spawnEnemy(world.random, kind, state.wave));
    state.spawnQueue -= 1;
  }
  if (state.wave % WAVE.bossEvery === 0 && !state.bossSpawned && state.spawnQueue <= 2) {
    const boss = spawnBoss(state.wave);
    state.enemies.push(boss);
    state.boss = boss;
    state.bossSpawned = true;
  }
}

function killEnemy(world, index, byBullet) {
  const state = world.state;
  const enemy = state.enemies[index];
  state.enemies.splice(index, 1);
  const points = enemy.score * state.combo;
  state.score += points;
  state.kills += 1;
  state.combo = Math.min(state.combo + 1, 5);
  state.comboTimer = 2.5;
  spawnExplosion(world.particles, enemy.x, enemy.y, enemy.color, enemy.kind === 'boss' ? 60 : 26, enemy.kind === 'boss' ? 420 : 260);
  spawnScoreText(world.particles, enemy.x, enemy.y - 10, `+${points}`);
  if (enemy.kind === 'boss') {
    state.boss = null;
    world.sound?.explosion(true);
    state.shake = 0.5;
    for (let i = 0; i < 3; i += 1) {
      state.powerups.push(spawnPowerup(world.random, enemy.x + (i - 1) * 60, enemy.y, pick(world.random, ['spread', 'rapid', 'shield'])));
    }
  } else {
    world.sound?.explosion(false);
    if (chance(world.random, POWERUP.dropChance)) {
      state.powerups.push(spawnPowerup(world.random, enemy.x, enemy.y));
    }
  }
  if (byBullet) state.shake = Math.max(state.shake, 0.08);
}

/** The ship is hit: lose a life (or the shield absorbs it) and reset position. */
function hurtPlayer(world) {
  const state = world.state;
  const player = state.player;
  if (player.invulnerable > 0 || state.over) return 0;
  if (player.shield > 0) {
    player.shield = 0;
    player.invulnerable = 1.2;
    spawnExplosion(world.particles, player.x, player.y, '#7df9ff', 18, 200);
    world.sound?.hit();
    return EVENT_HIT;
  }
  player.lives -= 1;
  state.lives = player.lives;
  state.combo = 1;
  spawnExplosion(world.particles, player.x, player.y, '#22e6ff', 40, 320);
  state.shake = 0.4;
  world.sound?.hit();
  if (player.lives <= 0) {
    state.over = true;
    return EVENT_HIT | EVENT_OVER;
  }
  resetPlayer(player);
  return EVENT_HIT;
}

/**
 * Advance the simulation one fixed step. `axes` and `pointer` steer, `firing`
 * shoots; `attract` runs the title-screen demo (enemies drift, nobody shoots).
 * Returns EVENT_* flags.
 */
export function stepWorld(world, dt, axes, pointer, firing, attract = false) {
  const state = world.state;
  let events = 0;
  state.time += dt;
  updateStarfield(world.starfield, dt, state.phase === 'play' ? 1.6 : 1);
  updateParticles(world.particles, dt);
  if (state.shake > 0) state.shake = Math.max(state.shake - dt, 0);
  if (state.waveBanner > 0) state.waveBanner -= dt;
  if (state.messageTimer > 0) state.messageTimer -= dt;
  if (state.comboTimer > 0) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) state.combo = 1;
  }

  if (attract) {
    // Title screen: a few drifters glide by behind the menu.
    if (state.enemies.length < 5 && chance(world.random, dt * 0.9)) {
      state.enemies.push(spawnEnemy(world.random, pick(world.random, ['drifter', 'weaver']), 1));
    }
    for (let i = state.enemies.length - 1; i >= 0; i -= 1) {
      updateEnemy(state.enemies[i], dt, state.player.x, state.player.y);
      if (state.enemies[i].y > FIELD.height + 60) state.enemies.splice(i, 1);
    }
    return events;
  }

  if (state.phase !== 'play' || state.over) return events;

  // Spawning.
  if (state.spawnQueue > 0) {
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawnNext(world);
      state.spawnTimer = Math.max(WAVE.interval - state.wave * 0.05, WAVE.minInterval);
    }
  }

  // Player.
  const player = state.player;
  if (updatePlayer(player, dt, axes, pointer, firing)) {
    firePlayerShot(world.bullets, player);
    world.sound?.shoot();
  }
  if (player.trailTimer <= 0) {
    spawnTrail(world.particles, player.x, player.y + 16, '#ff9f1c');
    player.trailTimer = 0.05;
  } else {
    player.trailTimer -= dt;
  }

  // Enemies.
  for (let i = state.enemies.length - 1; i >= 0; i -= 1) {
    const enemy = state.enemies[i];
    const shot = updateEnemy(enemy, dt, player.x, player.y);
    if (shot === 'shoot') {
      if (enemy.kind === 'boss') fireRadialBurst(world.bullets, enemy.x, enemy.y);
      else {
        fireAimedShot(world.bullets, enemy.x, enemy.y, player.x, player.y);
        world.sound?.enemyShoot();
      }
    }
    if (enemy.y > FIELD.height + 80 || enemy.x < -120 || enemy.x > FIELD.width + 120) {
      if (enemy.kind === 'boss') {
        enemy.y = 110;
        enemy.x = FIELD.width / 2;
      } else {
        state.enemies.splice(i, 1);
      }
    }
  }

  updateBullets(world.bullets, dt);
  updatePowerups(state.powerups, dt, player);

  // Player bullets vs enemies.
  for (let b = world.bullets.player.length - 1; b >= 0; b -= 1) {
    const bullet = world.bullets.player[b];
    let spent = false;
    for (let e = state.enemies.length - 1; e >= 0; e -= 1) {
      const enemy = state.enemies[e];
      if (circlesHit(bullet, enemy)) {
        enemy.hp -= 1;
        spawnExplosion(world.particles, bullet.x, bullet.y, enemy.color, 5, 120);
        world.bullets.player.splice(b, 1);
        spent = true;
        if (enemy.hp <= 0) killEnemy(world, e, true);
        break;
      }
    }
    if (spent) continue;
  }

  // Enemies vs the player.
  for (let e = state.enemies.length - 1; e >= 0; e -= 1) {
    const enemy = state.enemies[e];
    if (circlesHit(enemy, player)) {
      events |= hurtPlayer(world);
      if (enemy.kind !== 'boss' && enemy.kind !== 'asteroid') {
        state.enemies.splice(e, 1);
        spawnExplosion(world.particles, enemy.x, enemy.y, enemy.color, 20, 220);
      } else if (enemy.kind === 'asteroid') {
        enemy.hp -= 2;
        if (enemy.hp <= 0) killEnemy(world, e, false);
      }
      if (state.over) break;
    }
  }

  // Enemy bullets vs the player.
  if (!state.over) {
    for (let b = world.bullets.enemy.length - 1; b >= 0; b -= 1) {
      if (circlesHit(world.bullets.enemy[b], player)) {
        world.bullets.enemy.splice(b, 1);
        events |= hurtPlayer(world);
        if (state.over) break;
      }
    }
  }

  // Power-ups vs the player.
  for (let p = state.powerups.length - 1; p >= 0; p -= 1) {
    const powerup = state.powerups[p];
    if (circlesHit(powerup, player)) {
      applyPowerup(player, powerup.kind);
      state.powerups.splice(p, 1);
      state.lives = player.lives;
      const label = POWERUP_LABELS[powerup.kind];
      state.message = label.name;
      state.messageTimer = 1.4;
      spawnScoreText(world.particles, player.x, player.y - 30, label.name, label.color);
      world.sound?.powerup();
    }
  }

  // Wave clear: nothing left to spawn and nothing alive.
  if (!state.over && state.spawnQueue === 0 && state.enemies.length === 0 && state.waveBanner <= 0) {
    const bonus = WAVE.clearBonus * state.wave;
    state.score += bonus;
    spawnScoreText(world.particles, FIELD.width / 2, 320, `WAVE BONUS +${bonus}`, '#ffd166');
    world.sound?.waveClear();
    events |= EVENT_WAVE_CLEAR;
    startWave(world, state.wave + 1);
  }

  return events;
}
