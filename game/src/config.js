// Ember Clash — tuning and roster data.
// One keyboard, two fighters. Every number here is the design the whole
// match runs on: walk speeds, jump arcs, move frame data and damage.

export const VIEW = { w: 1280, h: 720 };
export const GROUND_Y = 606;
export const ARENA = { left: 64, right: 1216 };
export const FLOOR_H = 114;

// A match is best of three rounds, 60 seconds on the clock, 100 health.
export const MATCH = {
  maxHp: 100,
  roundsToWin: 2,
  roundSeconds: 60,
  framesPerSecond: 60,
};

// Frame data is shared by both fighters unless a fighter overrides it.
// startup: frames before the hit lands. active: frames the hit is live.
// recovery: frames before the fighter can act again.
export const MOVES = {
  punch: { startup: 4, active: 3, recovery: 9, range: 52, damage: 6, hitstop: 3, push: 5, height: 88 },
  kick: { startup: 8, active: 4, recovery: 15, range: 68, damage: 9, hitstop: 5, push: 9, height: 62 },
};

// The special: a projectile both fighters can throw. It travels across the
// stage, can be blocked for chip damage, and two of them cancel each other.
export const SPECIAL = {
  speed: 7.5,
  damage: 8,
  cooldownFrames: 80,
  radius: 15,
  chipDamage: 1,
};

export const BLOCK_CHIP = 1;
export const GRAVITY = 0.85;
export const FIGHTER_HALF_WIDTH = 34;

// The roster. Kestrel is the fast crimson ember-bird; Bramble is the slow
// teal thorn-golem with the longer, heavier kick.
export const FIGHTERS = {
  kestrel: {
    id: 'kestrel',
    name: 'KESTREL',
    title: 'the Ember Swift',
    color: '#ff4658',
    dark: '#7d1020',
    glow: '#ff9a3d',
    accent: '#ffd166',
    walkSpeed: 3.4,
    jumpSpeed: 13.8,
    weight: 0.9,
    height: 148,
    punch: { startup: 3 },
    kick: {},
    specialColor: '#ff7a2e',
  },
  bramble: {
    id: 'bramble',
    name: 'BRAMBLE',
    title: 'the Thorn Golem',
    color: '#17bfa0',
    dark: '#05594a',
    glow: '#7ee787',
    accent: '#d8f79a',
    walkSpeed: 2.2,
    jumpSpeed: 12.2,
    weight: 1.35,
    height: 176,
    punch: {},
    kick: { damage: 11, range: 76 },
    specialColor: '#5ee6a8',
  },
};

// Keyboard map. Player one owns the left hand, player two the right.
export const CONTROLS = {
  p1: {
    left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
    punch: 'KeyF', kick: 'KeyG', special: 'KeyH',
  },
  p2: {
    left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
    punch: 'Comma', kick: 'Period', special: 'Slash',
  },
};

export const META_KEYS = { start: 'Enter', restart: 'KeyR' };
