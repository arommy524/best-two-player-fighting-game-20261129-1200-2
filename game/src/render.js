// Ember Clash — rendering.
// Everything the player sees is drawn here in canvas: the two fighters as
// vector characters (Kestrel the crimson ember-bird, Bramble the teal
// thorn-golem), the health bars and timer, the round banners, and the title
// and victory screens. Big flat shapes and strong colours, so the game
// stays readable when a screenshot is shrunk.

import { GROUND_Y, MATCH, VIEW } from './config.js';

const FONT = 'Trebuchet MS, Verdana, sans-serif';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// ---- fighters -----------------------------------------------------------

// Shared pose math: how far a limb extends during an attack, and how the
// body leans. `ext` runs 0..1 across startup+active, then back to 0.
function attackExtension(fighter) {
  if (fighter.state !== 'attack' || !fighter.attackKind) return 0;
  const data = fighter.moveData;
  if (!data) return fighter.attackKind === 'special' ? 0.5 : 0;
  const f = fighter.stateFrame;
  if (f < data.startup) return (f / data.startup) * 0.35;
  if (f < data.startup + data.active) return 1;
  const rec = (f - data.startup - data.active) / data.recovery;
  return Math.max(0, 1 - rec);
}

export function drawFighter(ctx, f, t) {
  const ground = GROUND_Y - f.y;
  const dir = f.facing;
  const h = f.height;
  const flash = f.flash > 0 && Math.floor(t / 2) % 2 === 0;
  const lean = f.state === 'hit' ? -dir * 0.18 : f.state === 'walk' ? dir * 0.08 : 0;
  const bob = f.state === 'idle' ? Math.sin(t * 0.09 + f.slot * 2) * 2 : 0;
  const ext = attackExtension(f);

  ctx.save();
  ctx.translate(f.x, ground + bob);
  ctx.scale(dir, 1);
  ctx.rotate(lean);

  if (f.state === 'ko') {
    // Lying flat, knocked out cold.
    ctx.rotate(-Math.PI / 2.4);
    ctx.translate(0, -h * 0.32);
  }

  const body = flash ? '#ffffff' : f.def.color;
  const dark = flash ? '#dddddd' : f.def.dark;
  const accent = f.def.accent;

  if (f.def.id === 'kestrel') drawKestrel(ctx, f, h, body, dark, accent, ext, t);
  else drawBramble(ctx, f, h, body, dark, accent, ext, t);

  ctx.restore();

  // A blocking fighter gets a visible guard shimmer in front of them.
  if (f.blocking && !f.ko) {
    ctx.save();
    ctx.globalAlpha = 0.55 + Math.sin(t * 0.2) * 0.15;
    ctx.strokeStyle = '#bfe9ff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(f.x + dir * 42, ground - h * 0.55, 46, -Math.PI / 2.4, Math.PI / 2.4);
    ctx.stroke();
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = '#bfe9ff';
    ctx.beginPath();
    ctx.arc(f.x + dir * 42, ground - h * 0.55, 46, -Math.PI / 2.4, Math.PI / 2.4);
    ctx.fill();
    ctx.restore();
  }
}

function drawKestrel(ctx, f, h, body, dark, accent, ext, t) {
  const legSwing = f.state === 'walk' ? Math.sin(f.walkCycle) * 14 : 0;
  const crouch = f.state === 'block' ? 8 : 0;
  const punchExt = f.attackKind === 'punch' ? ext * 46 : 0;
  const kickExt = f.attackKind === 'kick' ? ext * 54 : 0;
  const top = -h + crouch;

  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 46, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs: slim, one forward, one back, swinging while walking.
  ctx.strokeStyle = dark;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4, -52 + crouch);
  ctx.lineTo(-12 + legSwing, -2);
  ctx.moveTo(6, -52 + crouch);
  ctx.lineTo(14 - legSwing + kickExt * 0.4, -2 - kickExt * 0.25);
  ctx.stroke();

  // Wing-cape sweeping behind the body.
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.moveTo(-8, top + 26);
  ctx.quadraticCurveTo(-52, top + 40 + Math.sin(t * 0.12) * 5, -58, top + 88);
  ctx.quadraticCurveTo(-30, top + 76, -14, top + 66);
  ctx.closePath();
  ctx.fill();

  // Torso: a slim crimson vest with an ember sash.
  ctx.fillStyle = body;
  rr(ctx, -22, top + 22, 44, 62, 14);
  ctx.fill();
  ctx.fillStyle = accent;
  ctx.fillRect(-22, top + 58, 44, 7);

  // Arms. The punch arm extends with the attack; the other guards the face.
  ctx.strokeStyle = body;
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(14, top + 34);
  ctx.lineTo(30 + punchExt, top + 34 - ext * 4);
  ctx.stroke();
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(30 + punchExt, top + 34 - ext * 4, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = dark;
  ctx.beginPath();
  ctx.moveTo(12, top + 44);
  ctx.lineTo(26, top + 18);
  ctx.stroke();

  // Head: a beaked ember-bird helm with a crest.
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(6, top + 8, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(20, top + 4);
  ctx.lineTo(38, top + 10);
  ctx.lineTo(20, top + 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(11, top + 4, 3.4, 0, Math.PI * 2);
  ctx.fill();
  // Crest feathers.
  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, top - 8);
  ctx.quadraticCurveTo(-6, top - 26, -16, top - 28);
  ctx.moveTo(4, top - 8);
  ctx.quadraticCurveTo(2, top - 28, -6, top - 32);
  ctx.stroke();

  // Special charge glow at the palm while throwing.
  if (f.attackKind === 'special' && f.state === 'attack') {
    ctx.save();
    ctx.globalAlpha = 0.7;
    ctx.fillStyle = '#ff7a2e';
    ctx.beginPath();
    ctx.arc(34, top + 30, 10 + Math.sin(t * 0.5) * 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawBramble(ctx, f, h, body, dark, accent, ext, t) {
  const legSwing = f.state === 'walk' ? Math.sin(f.walkCycle) * 8 : 0;
  const crouch = f.state === 'block' ? 10 : 0;
  const punchExt = f.attackKind === 'punch' ? ext * 42 : 0;
  const kickExt = f.attackKind === 'kick' ? ext * 62 : 0;
  const top = -h + crouch;

  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 56, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs: thick trunk-like pillars.
  ctx.strokeStyle = dark;
  ctx.lineWidth = 18;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-14, -58 + crouch);
  ctx.lineTo(-18 + legSwing, -4);
  ctx.moveTo(14, -58 + crouch);
  ctx.lineTo(20 - legSwing + kickExt * 0.5, -4 - kickExt * 0.3);
  ctx.stroke();

  // Torso: a broad mossy golem chest with bark plates.
  ctx.fillStyle = body;
  rr(ctx, -34, top + 30, 68, 78, 18);
  ctx.fill();
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.moveTo(-34, top + 52);
  ctx.lineTo(34, top + 52);
  ctx.lineTo(34, top + 66);
  ctx.lineTo(-34, top + 66);
  ctx.closePath();
  ctx.fill();
  // Glowing moss seams.
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-20, top + 40);
  ctx.lineTo(8, top + 44);
  ctx.moveTo(-8, top + 84);
  ctx.lineTo(20, top + 80);
  ctx.stroke();

  // Thorn shoulders.
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(-30, top + 34);
  ctx.lineTo(-44, top + 8);
  ctx.lineTo(-18, top + 30);
  ctx.closePath();
  ctx.moveTo(30, top + 34);
  ctx.lineTo(44, top + 8);
  ctx.lineTo(18, top + 30);
  ctx.closePath();
  ctx.fill();

  // Arms: heavy fists; the punch arm extends with the attack.
  ctx.strokeStyle = body;
  ctx.lineWidth = 17;
  ctx.beginPath();
  ctx.moveTo(26, top + 46);
  ctx.lineTo(44 + punchExt, top + 46 - ext * 4);
  ctx.stroke();
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.arc(44 + punchExt, top + 46 - ext * 4, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = dark;
  ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.moveTo(-24, top + 50);
  ctx.lineTo(-34, top + 76);
  ctx.stroke();

  // Head: a stone golem face, small eyes glowing teal.
  ctx.fillStyle = dark;
  rr(ctx, -18, top - 6, 40, 34, 10);
  ctx.fill();
  ctx.fillStyle = '#c8ffe9';
  ctx.beginPath();
  ctx.arc(2, top + 8, 4, 0, Math.PI * 2);
  ctx.arc(14, top + 8, 4, 0, Math.PI * 2);
  ctx.fill();
  // A sprout on top, swaying.
  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(4, top - 6);
  ctx.quadraticCurveTo(2 + Math.sin(t * 0.1) * 4, top - 22, 10, top - 26);
  ctx.stroke();
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.ellipse(12, top - 26, 9, 5, 0.5, 0, Math.PI * 2);
  ctx.fill();

  if (f.attackKind === 'special' && f.state === 'attack') {
    ctx.save();
    ctx.globalAlpha = 0.7;
    ctx.fillStyle = '#5ee6a8';
    ctx.beginPath();
    ctx.arc(48, top + 42, 11 + Math.sin(t * 0.5) * 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

// ---- projectiles ---------------------------------------------------------

export function drawProjectile(ctx, p) {
  ctx.save();
  for (let i = 0; i < p.trail.length; i++) {
    const tp = p.trail[i];
    ctx.globalAlpha = (i / p.trail.length) * 0.35;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(tp.x, tp.y, p.radius * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const glow = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.radius + 14);
  glow.addColorStop(0, 'rgba(255,255,255,0.85)');
  glow.addColorStop(0.35, p.color);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.radius + 14, 0, Math.PI * 2);
  ctx.fill();
  if (p.kind === 'thorn') {
    ctx.translate(p.x, p.y);
    ctx.rotate(p.spin);
    ctx.fillStyle = '#d8f79a';
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      ctx.rotate((Math.PI * 2) / 3);
      ctx.moveTo(0, 0);
      ctx.lineTo(6, -4);
      ctx.lineTo(20, 0);
      ctx.lineTo(6, 4);
      ctx.closePath();
    }
    ctx.fill();
  } else {
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ---- HUD -----------------------------------------------------------------

function healthBar(ctx, x, y, w, h, hp, maxHp, alignRight, color, dark) {
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  rr(ctx, x - 3, y - 3, w + 6, h + 6, 6);
  ctx.fill();
  const frac = Math.max(0, hp / maxHp);
  const fillW = (w - 4) * frac;
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, color);
  grad.addColorStop(1, '#ffd166');
  ctx.fillStyle = hp <= 25 ? '#ff2e3e' : grad;
  if (alignRight) {
    rr(ctx, x + 2 + (w - 4 - fillW), y + 2, fillW, h - 4, 4);
  } else {
    rr(ctx, x + 2, y + 2, fillW, h - 4, 4);
  }
  ctx.fill();
  // Segment ticks every 25 HP.
  ctx.strokeStyle = 'rgba(0,0,0,0.5)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) {
    const sx = x + (w * i) / 4;
    ctx.beginPath();
    ctx.moveTo(sx, y);
    ctx.lineTo(sx, y + h);
    ctx.stroke();
  }
  ctx.restore();
}

function roundPips(ctx, cx, y, won, color) {
  for (let i = 0; i < MATCH.roundsToWin; i++) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx + (i - 0.5) * 26, y, 9, 0, Math.PI * 2);
    if (i < won) {
      ctx.fillStyle = color;
      ctx.fill();
    } else {
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    ctx.restore();
  }
}

export function drawHUD(ctx, game) {
  const { w } = VIEW;
  const p1 = game.fighters[0];
  const p2 = game.fighters[1];

  // Names.
  ctx.save();
  ctx.textBaseline = 'alphabetic';
  ctx.font = `bold 26px ${FONT}`;
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'left';
  ctx.fillText(p1.def.name, 44, 44);
  ctx.fillStyle = '#ffd166';
  ctx.font = `15px ${FONT}`;
  ctx.fillText(p1.def.title, 44, 64);
  ctx.textAlign = 'right';
  ctx.font = `bold 26px ${FONT}`;
  ctx.fillStyle = '#fff';
  ctx.fillText(p2.def.name, w - 44, 44);
  ctx.fillStyle = '#7ee787';
  ctx.font = `15px ${FONT}`;
  ctx.fillText(p2.def.title, w - 44, 64);
  ctx.restore();

  // Health bars.
  healthBar(ctx, 40, 74, 480, 26, p1.hp, MATCH.maxHp, false, p1.def.color, p1.def.dark);
  healthBar(ctx, w - 520, 74, 480, 26, p2.hp, MATCH.maxHp, true, p2.def.color, p2.def.dark);

  // Round pips under each bar.
  roundPips(ctx, 140, 122, p1.roundsWon, '#ff4658');
  roundPips(ctx, w - 140, 122, p2.roundsWon, '#17bfa0');

  // Timer in the middle.
  const secs = Math.max(0, Math.ceil(game.timerFrames / 60));
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.arc(w / 2, 92, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = secs <= 10 ? '#ff2e3e' : '#ffd166';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = secs <= 10 ? '#ff6b76' : '#fff';
  ctx.font = `bold 30px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(secs), w / 2, 94);
  ctx.restore();

  // Round label under the timer.
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = `bold 15px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(`ROUND ${game.round}`, w / 2, 142);
  ctx.restore();

  // Special cooldown meters, small, under the bars.
  drawCooldown(ctx, 44, 132, p1, 'F / G / H — punch, kick, ember bolt');
  drawCooldown(ctx, w - 44, 132, p2, 'Punch ,  Kick .  Thorn /', true);
}

function drawCooldown(ctx, x, y, fighter, hint, alignRight = false) {
  const frac = 1 - fighter.specialCooldown / 80;
  ctx.save();
  ctx.font = `13px ${FONT}`;
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.textAlign = alignRight ? 'right' : 'left';
  ctx.fillText(hint, x, y + 24);
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  const bw = 130;
  const bx = alignRight ? x - bw : x;
  rr(ctx, bx, y + 30, bw, 6, 3);
  ctx.fill();
  ctx.fillStyle = frac >= 1 ? fighter.def.accent : fighter.def.color;
  rr(ctx, bx, y + 30, bw * frac, 6, 3);
  ctx.fill();
  ctx.restore();
}

// ---- banners, title and victory ------------------------------------------

export function drawBanner(ctx, game, t) {
  if (!game.banner) return;
  const { w } = VIEW;
  const scale = game.bannerFrame < 8 ? 0.7 + (game.bannerFrame / 8) * 0.3 : 1;
  ctx.save();
  ctx.translate(w / 2, 330);
  ctx.scale(scale, scale);
  ctx.globalAlpha = Math.min(1, game.bannerFrame / 4);
  ctx.font = `900 92px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(0,0,0,0.75)';
  ctx.strokeText(game.banner, 0, 0);
  ctx.fillStyle = game.bannerColor || '#ffd166';
  ctx.fillText(game.banner, 0, 0);
  if (game.bannerSub) {
    ctx.font = `bold 26px ${FONT}`;
    ctx.fillStyle = '#fff';
    ctx.lineWidth = 6;
    ctx.strokeText(game.bannerSub, 0, 68);
    ctx.fillText(game.bannerSub, 0, 68);
  }
  ctx.restore();
}

export function drawTitle(ctx, t) {
  const { w, h } = VIEW;
  ctx.save();
  ctx.fillStyle = 'rgba(10,6,20,0.55)';
  ctx.fillRect(0, 0, w, h);
  // Logo.
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 118px ${FONT}`;
  const grad = ctx.createLinearGradient(0, 150, 0, 300);
  grad.addColorStop(0, '#ffe9a8');
  grad.addColorStop(0.5, '#ff7a2e');
  grad.addColorStop(1, '#ff2e3e');
  ctx.lineWidth = 16;
  ctx.strokeStyle = 'rgba(0,0,0,0.8)';
  ctx.strokeText('EMBER CLASH', w / 2, 218);
  ctx.fillStyle = grad;
  ctx.fillText('EMBER CLASH', w / 2, 218);
  ctx.font = `bold 30px ${FONT}`;
  ctx.fillStyle = '#fff';
  ctx.fillText('TWO PLAYERS  ·  ONE KEYBOARD  ·  BEST OF THREE', w / 2, 300);

  // The fighters facing off under the logo.
  ctx.font = `bold 24px ${FONT}`;
  ctx.fillStyle = '#ff8b96';
  ctx.fillText('KESTREL', 400, 560);
  ctx.fillStyle = '#7ee787';
  ctx.fillText('BRAMBLE', 880, 560);
  ctx.fillStyle = '#ffd166';
  ctx.font = `900 44px ${FONT}`;
  ctx.fillText('VS', w / 2, 556);

  // Controls, two columns.
  ctx.font = `19px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd9d9';
  const p1Lines = ['P1 — KESTREL', 'A / D move    W jump    S block', 'F punch    G kick    H ember bolt'];
  const p2Lines = ['P2 — BRAMBLE', '← / → move    ↑ jump    ↓ block', ', punch    . kick    / thorn shot'];
  p1Lines.forEach((line, i) => ctx.fillText(line, 180, 606 + i * 26));
  ctx.fillStyle = '#c9f5e3';
  p2Lines.forEach((line, i) => ctx.fillText(line, 760, 606 + i * 26));

  if (Math.floor(t / 30) % 2 === 0) {
    ctx.textAlign = 'center';
    ctx.font = `bold 26px ${FONT}`;
    ctx.fillStyle = '#fff';
    ctx.fillText('PRESS ENTER TO FIGHT', w / 2, 396);
  }
  ctx.restore();
}

export function drawWin(ctx, game, t) {
  const { w } = VIEW;
  const winner = game.winner;
  ctx.save();
  ctx.fillStyle = 'rgba(10,6,20,0.6)';
  ctx.fillRect(0, 0, w, VIEW.h);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 84px ${FONT}`;
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(0,0,0,0.8)';
  const text = `${winner.def.name} WINS`;
  ctx.strokeText(text, w / 2, 240);
  ctx.fillStyle = winner.def.color;
  ctx.fillText(text, w / 2, 240);
  ctx.font = `bold 28px ${FONT}`;
  ctx.fillStyle = '#fff';
  ctx.fillText(`${winner.def.title} takes the match ${winner.roundsWon} – ${game.loser.roundsWon}`, w / 2, 316);
  ctx.font = `21px ${FONT}`;
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText('Press R to run it back', w / 2, 380);
  ctx.restore();
}
