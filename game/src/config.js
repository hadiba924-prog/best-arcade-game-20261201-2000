// NEON VOID — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

export const PLAYER = {
  radius: 16,
  speed: 460,
  fireInterval: 0.16,
  rapidFireInterval: 0.08,
  invulnerable: 2.0,
  startLives: 3,
  /** Seconds a shield power-up lasts. */
  shieldSeconds: 8,
  /** Seconds a spread/rapid power-up lasts. */
  weaponSeconds: 12,
};

export const BULLET = {
  playerSpeed: 780,
  playerRadius: 5,
  enemySpeed: 260,
  enemyRadius: 6,
};

/** Enemy kinds, their look and their worth. */
export const ENEMY = {
  drifter: { radius: 18, hp: 1, speed: 90, score: 50, color: '#ff5d73' },
  weaver: { radius: 15, hp: 1, speed: 170, score: 80, color: '#ffb020' },
  diver: { radius: 17, hp: 2, speed: 120, score: 120, color: '#c86bff' },
  gunner: { radius: 20, hp: 3, speed: 70, score: 150, color: '#ff3df0' },
  asteroid: { radius: 30, hp: 5, speed: 55, score: 200, color: '#9aa7b8' },
};

export const BOSS = {
  radius: 64,
  baseHp: 55,
  hpPerWave: 8,
  score: 1000,
  color: '#ff2e63',
};

export const POWERUP = {
  fallSpeed: 110,
  radius: 16,
  magnetRadius: 130,
  /** Chance an enemy drops one. */
  dropChance: 0.14,
};

/** Seconds of spawning per wave; spawn pressure grows with the wave number. */
export const WAVE = {
  baseCount: 7,
  perWave: 3,
  interval: 0.85,
  minInterval: 0.3,
  clearBonus: 250,
  /** Every 5th wave is a boss wave. */
  bossEvery: 5,
};

export const PALETTE = {
  spaceTop: '#040312',
  spaceBottom: '#0d1030',
  nebulaA: '#1b0f3b',
  nebulaB: '#0a2a4a',
  star: '#dfe9ff',
  player: '#22e6ff',
  playerGlow: '#0891b2',
  bullet: '#7df9ff',
  enemyBullet: '#ff5d73',
  panel: 'rgba(6, 10, 28, 0.72)',
  text: '#eef4ff',
  muted: '#8b93b8',
  gold: '#ffd166',
  waveBanner: '#22e6ff',
};

export const FONT = '"Orbitron", "Segoe UI", system-ui, sans-serif';
export const FONT_FALLBACK = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'neon-void.best';
