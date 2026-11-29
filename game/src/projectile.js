// Ember Clash — projectiles.
// An ember bolt from Kestrel or a thorn shot from Bramble. A projectile
// flies straight across the stage, hurts the first fighter it touches
// (chip damage through a block), and is destroyed — with a burst — when it
// meets an enemy projectile head on.

import { ARENA, GROUND_Y, SPECIAL } from './config.js';

export class Projectile {
  constructor(owner, kind, x, y, direction, color) {
    this.owner = owner;
    this.kind = kind; // 'ember' or 'thorn'
    this.x = x;
    this.y = y;
    this.vx = direction * SPECIAL.speed;
    this.radius = SPECIAL.radius;
    this.damage = SPECIAL.damage;
    this.color = color;
    this.alive = true;
    this.spin = 0;
    this.trail = [];
  }

  update() {
    this.spin += 0.3;
    this.trail.push({ x: this.x, y: this.y });
    if (this.trail.length > 7) this.trail.shift();
    this.x += this.vx;
    if (this.x < ARENA.left - 60 || this.x > ARENA.right + 60) this.alive = false;
  }

  // The projectile's height above the ground line, in screen space.
  // (y is already stored as a screen coordinate; see spawnSpecial.)
  get screenY() {
    return this.y;
  }

  hitsFighter(fighter) {
    if (fighter === this.owner || fighter.ko) return false;
    const dx = Math.abs(fighter.x - this.x);
    const dy = Math.abs((GROUND_Y - fighter.y - fighter.height / 2) - this.screenY);
    return dx < fighter.halfWidth + this.radius && dy < fighter.height / 2 + this.radius;
  }

  clashesWith(other) {
    if (!other.alive || other.owner === this.owner) return false;
    const dx = this.x - other.x;
    const dy = this.screenY - other.screenY;
    return dx * dx + dy * dy < (this.radius + other.radius) * (this.radius + other.radius);
  }
}

export function spawnSpecial(fighter, projectiles) {
  const dir = fighter.facing;
  const startX = fighter.x + dir * (fighter.halfWidth + 18);
  const startY = GROUND_Y - fighter.y - fighter.height * 0.62;
  const kind = fighter.def.id === 'kestrel' ? 'ember' : 'thorn';
  projectiles.push(new Projectile(fighter, kind, startX, startY, dir, fighter.def.specialColor));
}
