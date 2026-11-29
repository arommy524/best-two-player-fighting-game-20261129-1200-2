// Ember Clash — staged screenshots.
// `?shot=title|play|clash|win` puts the game into a fixed, lively scene so
// the four screenshots show the game at its best: the title screen, a
// mid-fight exchange, two projectiles clashing, and the victory screen.
// Every scene is built from the live game objects, so each shot is a real
// render of the game's own code. When the scene is drawn, the shot is ready.

import { GROUND_Y } from './config.js';
import { spawnSpecial } from './projectile.js';

function placeFighters(game, ax, bx, aHp, bHp, round, seconds) {
  const [a, b] = game.fighters;
  game.state = 'fight';
  game.stateFrame = 0;
  game.round = round;
  game.timerFrames = seconds * 60;
  game.projectiles = [];
  a.resetForRound();
  b.resetForRound();
  a.hp = aHp;
  b.hp = bHp;
  a.x = ax;
  b.x = bx;
  a.facing = 1;
  b.facing = -1;
}

export function applyShot(game, name) {
  const [a, b] = game.fighters;
  game.particles.list = [];
  game.frozen = true; // Hold the staged scene still for the screenshot.
  switch (name) {
    case 'title': {
      game.state = 'title';
      game.stateFrame = 0;
      a.resetForRound();
      b.resetForRound();
      a.x = 470;
      b.x = 810;
      a.facing = 1;
      b.facing = -1;
      break;
    }
    case 'play': {
      // Round 2, 47 seconds left, Kestrel's punch landing on Bramble.
      // Gap 118: the fist's edge just meets Bramble's chest.
      placeFighters(game, 545, 663, 62, 74, 2, 47);
      a.roundsWon = 1;
      b.roundsWon = 0;
      a.startAttack('punch');
      a.stateFrame = 5; // mid active frames: fist out, sparks on Bramble
      b.state = 'hit';
      b.stateFrame = 2;
      b.hitstun = 12;
      b.flash = 0; // No white flash in the still: the sparks carry the impact.
      game.particles.hitSpark(629, GROUND_Y - 95, '#ff9a3d');
      game.particles.dust(663, GROUND_Y, 4);
      game.setBanner('', '');
      break;
    }
    case 'clash': {
      // Round 1, both specials meeting dead centre in a burst of light.
      placeFighters(game, 420, 860, 80, 80, 1, 52);
      a.startAttack('special');
      a.stateFrame = 12;
      a.attackHasHit = 'done';
      b.startAttack('special');
      b.stateFrame = 12;
      b.attackHasHit = 'done';
      spawnSpecial(a, game.projectiles);
      spawnSpecial(b, game.projectiles);
      // Walk the two shots to the middle so they meet on screen.
      for (const p of game.projectiles) {
        p.x = 640 + (p.vx > 0 ? -14 : 14);
        p.y = GROUND_Y - 110;
      }
      game.particles.burst(640, GROUND_Y - 110, '#ffd166', 26, 9);
      game.particles.burst(640, GROUND_Y - 110, '#ffffff', 10, 6);
      game.setBanner('CLASH!', '', '#ffd166');
      break;
    }
    case 'win': {
      // Match over: Kestrel takes it 2–0, Bramble knocked out on the floor.
      placeFighters(game, 520, 780, 41, 0, 3, 12);
      a.roundsWon = 2;
      b.roundsWon = 0;
      b.hp = 0;
      b.ko = true;
      b.state = 'ko';
      b.stateFrame = 40;
      a.state = 'idle';
      a.won = true;
      game.winner = a;
      game.loser = b;
      game.state = 'matchEnd';
      game.stateFrame = 30;
      game.clearBanner();
      game.particles.burst(780, GROUND_Y - 60, '#17bfa0', 18, 7);
      game.particles.burst(520, GROUND_Y - 160, '#ff9a3d', 12, 5);
      break;
    }
    default:
      return false;
  }
  return true;
}
