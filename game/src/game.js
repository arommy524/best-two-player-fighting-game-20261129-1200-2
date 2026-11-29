// Ember Clash — the match.
// Owns the two fighters, the projectiles and the particles, and runs the
// match state machine: title → round intro → fighting → round end → match
// end. It also owns the feel: hitstop freezes the action on a clean hit,
// the screen shakes, a KO plays in slow motion, and the timer decides a
// round when nobody falls.

import { FIGHTERS, GROUND_Y, MATCH, META_KEYS, SPECIAL } from './config.js';
import { Fighter } from './fighter.js';
import { Particles } from './particles.js';
import { spawnSpecial } from './projectile.js';
import { drawFighter, drawHUD, drawBanner, drawProjectile, drawTitle, drawWin } from './render.js';
import { drawStage } from './stage.js';

export class Game {
  constructor(sounds) {
    this.sounds = sounds;
    this.fighters = [new Fighter(FIGHTERS.kestrel, 0), new Fighter(FIGHTERS.bramble, 1)];
    this.projectiles = [];
    this.particles = new Particles();
    this.state = 'title'; // title | intro | fight | roundEnd | matchEnd
    this.round = 1;
    this.timerFrames = MATCH.roundSeconds * 60;
    this.frame = 0;
    this.hitstop = 0;
    this.slowmo = 1;
    this.slowmoFrames = 0;
    this.shake = 0;
    this.banner = '';
    this.bannerSub = '';
    this.bannerColor = '#ffd166';
    this.bannerFrame = 0;
    this.winner = null;
    this.loser = null;
    this.stateFrame = 0;
    this.roundEndWinner = null;
    this.frozen = false; // Staged shots freeze the scene for the screenshot.
  }

  get timerSeconds() {
    return Math.max(0, Math.ceil(this.timerFrames / 60));
  }

  startMatch() {
    this.frozen = false;
    this.fighters[0].roundsWon = 0;
    this.fighters[1].roundsWon = 0;
    this.round = 1;
    this.startRound();
  }

  startRound() {
    for (const f of this.fighters) f.resetForRound();
    this.projectiles = [];
    this.timerFrames = MATCH.roundSeconds * 60;
    this.state = 'intro';
    this.stateFrame = 0;
    this.hitstop = 0;
    this.slowmo = 1;
    this.slowmoFrames = 0;
    this.shake = 0;
    this.winner = null;
    this.loser = null;
    this.roundEndWinner = null;
    this.setBanner(`ROUND ${this.round}`, '', '#ffd166');
    this.sounds.roundStart();
  }

  setBanner(text, sub = '', color = '#ffd166') {
    this.banner = text;
    this.bannerSub = sub;
    this.bannerColor = color;
    this.bannerFrame = 0;
  }

  clearBanner() {
    this.banner = '';
    this.bannerSub = '';
  }

  // One fixed 60 Hz logic step. Called with the two players' inputs.
  update(inputP1, inputP2) {
    this.frame++;
    // A staged shot holds its scene perfectly still for the screenshot.
    if (this.frozen) return;
    if (this.banner) {
      this.bannerFrame++;
      if (this.bannerFrame > 110) this.clearBanner();
    }
    if (this.shake > 0) this.shake *= 0.86;
    if (this.shake < 0.3) this.shake = 0;

    // Hitstop freezes fighters and projectiles, but particles keep drifting.
    if (this.hitstop > 0) {
      this.hitstop--;
      this.particles.update();
      return;
    }

    // KO slow motion: the world runs at a quarter speed for a beat.
    if (this.slowmoFrames > 0) {
      this.slowmoFrames--;
      if (this.slowmoFrames === 0) this.slowmo = 1;
    }

    switch (this.state) {
      case 'title':
        this.particles.update();
        break;
      case 'intro':
        this.stateFrame++;
        this.particles.update();
        if (this.stateFrame === 55) {
          this.setBanner('FIGHT!', '', '#ff5a3c');
          this.state = 'fight';
          this.stateFrame = 0;
        }
        break;
      case 'fight':
        this.updateFight(inputP1, inputP2);
        break;
      case 'roundEnd':
        this.stateFrame++;
        this.particles.update();
        this.updateProjectiles();
        if (this.stateFrame > 150) {
          if (this.winner) {
            this.state = 'matchEnd';
            this.stateFrame = 0;
            this.setBanner('', '');
            this.sounds.win();
          } else {
            this.round++;
            this.startRound();
          }
        }
        break;
      case 'matchEnd':
        this.particles.update();
        break;
      default:
        break;
    }
  }

  updateFight(inputP1, inputP2) {
    const [a, b] = this.fighters;
    if (this.timerFrames > 0) this.timerFrames--;

    // Slow motion runs the fight at a quarter rate while it lasts.
    if (this.slowmo < 1 && this.frame % 3 !== 0) {
      this.particles.update();
      return;
    }

    a.update(inputP1, b);
    b.update(inputP2, a);

    // Strike resolution: a live attack that reaches the opponent.
    for (const [attacker, defender] of [[a, b], [b, a]]) {
      const data = attacker.attackReachNow(defender);
      if (data) this.landStrike(attacker, defender, data);
      // The special leaves the hand at frame 10 of the throw.
      if (attacker.state === 'attack' && attacker.attackKind === 'special' && attacker.attackHasHit && attacker.stateFrame === 10) {
        spawnSpecial(attacker, this.projectiles);
        attacker.attackHasHit = 'done';
        this.sounds.shoot();
        this.particles.dust(attacker.x, GROUND_Y - attacker.height * 0.6, 4);
      }
    }

    this.updateProjectiles();
    this.particles.update();

    // Body push: fighters cannot walk through each other.
    const gap = b.x - a.x;
    const minGap = a.halfWidth + b.halfWidth - 8;
    if (Math.abs(gap) < minGap && a.y < 60 && b.y < 60) {
      const push = (minGap - Math.abs(gap)) / 2;
      const dir = gap >= 0 ? 1 : -1;
      a.x -= dir * push;
      b.x += dir * push;
    }

    // Round end: a KO, or the clock running out.
    const ko = this.fighters.find((f) => f.ko);
    if (ko) {
      this.endRound(ko === a ? b : a, 'K.O.! ');
      return;
    }
    if (this.timerFrames <= 0) {
      if (a.hp === b.hp) {
        this.endRound(null, 'DRAW');
      } else {
        this.endRound(a.hp > b.hp ? a : b, 'TIME!');
      }
    }
  }

  landStrike(attacker, defender, data) {
    attacker.attackHasHit = true;
    const hitX = defender.x - defender.facing * defender.halfWidth;
    const hitY = GROUND_Y - defender.y - defender.height * 0.55;
    const result = defender.takeHit(data.damage, {
      push: data.push,
      fromX: attacker.x,
      hitstun: data.damage >= 9 ? 16 : 12,
    });
    this.hitstop = data.hitstop;
    this.shake = result.blocked ? 3 : data.damage >= 9 ? 9 : 6;
    if (result.blocked) {
      this.particles.blockSpark(hitX, hitY, '#bfe9ff');
      this.sounds.block();
    } else {
      this.particles.hitSpark(hitX, hitY, attacker.def.glow);
      if (data.damage >= 9) this.sounds.heavyHit();
      else this.sounds.hit();
    }
    if (result.ko) this.onKo(defender);
  }

  updateProjectiles() {
    for (const p of this.projectiles) p.update();
    // Projectile clashes: two enemy shots meeting destroy each other.
    for (let i = 0; i < this.projectiles.length; i++) {
      for (let j = i + 1; j < this.projectiles.length; j++) {
        const p = this.projectiles[i];
        const q = this.projectiles[j];
        if (p.alive && q.alive && p.clashesWith(q)) {
          p.alive = false;
          q.alive = false;
          const cx = (p.x + q.x) / 2;
          const cy = (p.screenY + q.screenY) / 2;
          this.particles.burst(cx, cy, '#ffd166', 22, 8);
          this.particles.burst(cx, cy, '#ffffff', 8, 5);
          this.shake = Math.max(this.shake, 7);
          this.hitstop = Math.max(this.hitstop, 4);
          this.sounds.clash();
        }
      }
    }
    // Projectile hits.
    for (const p of this.projectiles) {
      if (!p.alive) continue;
      for (const f of this.fighters) {
        if (p.hitsFighter(f)) {
          p.alive = false;
          const result = f.takeHit(p.damage, { push: 7, fromX: p.x - p.vx, hitstun: 14 });
          this.particles.hitSpark(p.x, p.screenY, p.color);
          this.hitstop = Math.max(this.hitstop, 4);
          this.shake = Math.max(this.shake, result.blocked ? 3 : 7);
          if (result.blocked) this.sounds.block();
          else if (result.ko) this.onKo(f);
          else this.sounds.hit();
          break;
        }
      }
    }
    this.projectiles = this.projectiles.filter((p) => p.alive);
  }

  onKo(loser) {
    this.slowmo = 0.3;
    this.slowmoFrames = 55;
    this.shake = 14;
    this.sounds.ko();
    this.particles.burst(loser.x, GROUND_Y - loser.y - loser.height * 0.5, loser.def.color, 26, 9);
  }

  endRound(winner, label) {
    this.state = 'roundEnd';
    this.stateFrame = 0;
    this.roundEndWinner = winner;
    if (winner) {
      winner.roundsWon++;
      this.setBanner(label + winner.def.name, 'takes the round', winner.def.color);
      if (winner.roundsWon >= MATCH.roundsToWin) {
        this.winner = winner;
        this.loser = winner === this.fighters[0] ? this.fighters[1] : this.fighters[0];
        this.loser.won = false;
        winner.won = true;
        this.setBanner('K.O.!', `${winner.def.name} wins the match`, winner.def.color);
      }
    } else {
      this.setBanner('DRAW', 'nobody takes the round', '#ffffff');
    }
  }

  // Restart from the title screen or after a match, with R or Enter.
  handleMeta(keyboard) {
    if (keyboard.wasPressed(META_KEYS.restart)) {
      this.startMatch();
      return true;
    }
    if (this.state === 'title' && keyboard.wasPressed(META_KEYS.start)) {
      this.startMatch();
      return true;
    }
    if (this.state === 'matchEnd' && keyboard.wasPressed(META_KEYS.start)) {
      this.startMatch();
      return true;
    }
    return false;
  }

  draw(ctx) {
    ctx.save();
    if (this.shake > 0.3) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }
    drawStage(ctx, this.frame, this.particles);
    for (const p of this.projectiles) drawProjectile(ctx, p);
    // The fighter further back draws first so the front one overlaps.
    const [a, b] = this.fighters;
    const order = a.y > b.y ? [a, b] : [b, a];
    for (const f of order) drawFighter(ctx, f, this.frame);
    this.particles.draw(ctx);
    ctx.restore();

    if (this.state === 'title') {
      drawTitle(ctx, this.frame);
      return;
    }
    drawHUD(ctx, this);
    drawBanner(ctx, this, this.frame);
    if (this.state === 'matchEnd' && this.winner) {
      drawWin(ctx, this, this.frame);
    }
  }

  // A plain read-out for the automated playtest.
  describe() {
    return {
      state: this.state,
      round: this.round,
      timerSeconds: this.timerSeconds,
      fighters: this.fighters.map((f) => f.describe()),
      projectiles: this.projectiles.length,
      winner: this.winner ? this.winner.def.name : null,
    };
  }
}
