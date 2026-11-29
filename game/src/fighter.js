// Ember Clash — the fighter.
// A fighter is a small state machine: idle, walking, jumping, attacking,
// blocking, reeling from a hit, or knocked out. Attacks run on frame data
// (startup / active / recovery) from config.js, and a hit only lands while
// the attack is in its active window and the opponent is inside its reach.

import { ARENA, BLOCK_CHIP, FIGHTER_HALF_WIDTH, GRAVITY, MATCH, MOVES, SPECIAL } from './config.js';

export class Fighter {
  constructor(def, slot) {
    this.def = def;
    this.slot = slot; // 0 = left, 1 = right
    this.x = 0;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.facing = slot === 0 ? 1 : -1;
    this.hp = MATCH.maxHp;
    this.roundsWon = 0;
    this.state = 'idle';
    this.stateFrame = 0;
    this.attackKind = null;
    this.attackHasHit = false;
    this.specialCooldown = 0;
    this.hitstun = 0;
    this.flash = 0;
    this.walkCycle = Math.random() * 6;
    this.onGround = true;
    this.ko = false;
    this.won = false;
  }

  get height() {
    return this.def.height;
  }

  get halfWidth() {
    return FIGHTER_HALF_WIDTH;
  }

  get moveData() {
    if (!this.attackKind) return null;
    const base = MOVES[this.attackKind];
    if (!base) return null; // 'special' has no strike frame data; it throws instead.
    const over = this.def[this.attackKind] || {};
    return { ...base, ...over };
  }

  get blocking() {
    return this.state === 'block';
  }

  get busy() {
    return this.state === 'attack' || this.state === 'hit' || this.ko;
  }

  resetForRound() {
    this.x = this.slot === 0 ? 380 : 900;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.facing = this.slot === 0 ? 1 : -1;
    this.hp = MATCH.maxHp;
    this.state = 'idle';
    this.stateFrame = 0;
    this.attackKind = null;
    this.attackHasHit = false;
    this.specialCooldown = 0;
    this.hitstun = 0;
    this.flash = 0;
    this.ko = false;
    this.won = false;
    this.onGround = true;
  }

  // Feet position in screen space (y is height above the ground line).
  get feetY() {
    return this.y;
  }

  startAttack(kind) {
    this.attackKind = kind;
    this.attackHasHit = false;
    this.state = 'attack';
    this.stateFrame = 0;
    this.vx = 0;
  }

  // Returns 'thrown' when a projectile actually leaves the fighter.
  trySpecial() {
    if (this.specialCooldown > 0 || this.busy || !this.onGround) return false;
    this.specialCooldown = SPECIAL.cooldownFrames;
    this.state = 'attack';
    this.stateFrame = 0;
    this.attackKind = 'special';
    this.attackHasHit = false;
    return true;
  }

  takeHit(damage, opts = {}) {
    if (this.ko) return { blocked: false, ko: true };
    const wasBlocking = this.blocking && this.onGround && !opts.unblockable;
    const dealt = wasBlocking ? BLOCK_CHIP : damage;
    this.hp = Math.max(0, this.hp - dealt);
    this.flash = wasBlocking ? 4 : 8;
    const push = (opts.push ?? 6) * (wasBlocking ? 0.4 : 1) * (this.def.weight >= 1 ? 0.7 : 1);
    this.vx = (opts.fromX ?? 0) >= this.x ? -push : push;
    if (this.hp <= 0) {
      this.ko = true;
      this.state = 'ko';
      this.stateFrame = 0;
      this.vy = -7;
      this.onGround = false;
      return { blocked: wasBlocking, ko: true };
    }
    if (!wasBlocking) {
      this.state = 'hit';
      this.stateFrame = 0;
      this.hitstun = opts.hitstun ?? 12;
      this.attackKind = null;
    }
    return { blocked: wasBlocking, ko: false };
  }

  update(input, opponent) {
    this.stateFrame++;
    if (this.flash > 0) this.flash--;
    if (this.specialCooldown > 0) this.specialCooldown--;

    // Face the opponent while standing free.
    if (!this.busy && this.onGround) {
      this.facing = opponent.x >= this.x ? 1 : -1;
    }

    if (this.ko) {
      this.applyPhysics();
      return;
    }

    switch (this.state) {
      case 'idle':
      case 'walk': {
        const dir = input.moveDirection();
        if (input.blocking && this.onGround) {
          this.state = 'block';
          this.stateFrame = 0;
          this.vx = 0;
          break;
        }
        if (input.jumpPressed && this.onGround) {
          this.vy = -this.def.jumpSpeed;
          this.onGround = false;
          this.state = 'jump';
          this.stateFrame = 0;
          break;
        }
        if (input.punchPressed) {
          this.startAttack('punch');
          break;
        }
        if (input.kickPressed) {
          this.startAttack('kick');
          break;
        }
        if (input.specialPressed && this.trySpecial()) break;
        if (dir !== 0) {
          this.state = 'walk';
          this.vx = dir * this.def.walkSpeed;
          this.walkCycle += 0.22;
        } else {
          this.state = 'idle';
          this.vx = 0;
        }
        break;
      }
      case 'jump': {
        const dir = input.moveDirection();
        this.vx = dir * this.def.walkSpeed * 0.85;
        if (this.onGround) {
          this.state = 'idle';
          this.stateFrame = 0;
        }
        break;
      }
      case 'block': {
        if (!input.blocking || !this.onGround) {
          this.state = 'idle';
          this.stateFrame = 0;
        }
        this.vx = 0;
        break;
      }
      case 'attack': {
        this.vx = 0;
        const data = this.moveData;
        const total = data ? data.startup + data.active + data.recovery : 24;
        // The special leaves the hand at the end of its startup.
        if (this.attackKind === 'special' && !this.attackHasHit && this.stateFrame === 10) {
          this.attackHasHit = true;
        }
        if (this.stateFrame >= total) {
          this.state = 'idle';
          this.stateFrame = 0;
          this.attackKind = null;
        }
        break;
      }
      case 'hit': {
        if (this.stateFrame >= this.hitstun) {
          this.state = 'idle';
          this.stateFrame = 0;
        }
        break;
      }
      default:
        break;
    }

    this.applyPhysics();
  }

  applyPhysics() {
    // Gravity and landing.
    if (!this.onGround) {
      this.vy += GRAVITY;
      this.y += this.vy;
      if (this.y >= 0) {
        this.y = 0;
        this.vy = 0;
        this.onGround = true;
      }
    }
    // Friction on the ground while free.
    if (this.onGround && !this.busy && this.state !== 'walk') {
      this.vx *= 0.7;
      if (Math.abs(this.vx) < 0.1) this.vx = 0;
    }
    this.x += this.vx;
    this.x = Math.max(ARENA.left, Math.min(ARENA.right, this.x));
  }

  // Is this fighter's attack live right now, and does it reach the target?
  attackReachNow(target) {
    if (this.state !== 'attack' || !this.attackKind || this.attackKind === 'special') return null;
    const data = this.moveData;
    const f = this.stateFrame;
    if (f < data.startup || f >= data.startup + data.active) return null;
    if (this.attackHasHit) return null;
    const gap = Math.abs(target.x - this.x) - (this.halfWidth + target.halfWidth);
    const verticalOk = Math.abs(target.y - this.y) < 110;
    if (gap > data.range || !verticalOk) return null;
    // The attack only lands in front of the attacker.
    const inFront = (target.x - this.x) * this.facing > 0;
    if (!inFront) return null;
    return data;
  }

  // A read-out for the playtest and the HUD: what the fighter is doing.
  describe() {
    return {
      name: this.def.name,
      x: Math.round(this.x),
      y: Math.round(this.y),
      hp: this.hp,
      state: this.state,
      attack: this.attackKind,
      roundsWon: this.roundsWon,
      ko: this.ko,
    };
  }
}
