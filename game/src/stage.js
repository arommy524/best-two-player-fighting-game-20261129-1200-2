// Ember Clash — the stage.
// A dusk arena drawn entirely in canvas: a violet-to-ember sky, a low moon,
// far mountains, two braziers with living flames, a cracked stone floor and
// torn banners. Nothing here is an image file; the stage is code.

import { GROUND_Y, VIEW } from './config.js';

export function drawStage(ctx, t, particles) {
  const { w, h } = VIEW;

  // Sky: deep violet at the top, burning ember orange at the horizon.
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, '#1b1035');
  sky.addColorStop(0.45, '#3d1a4d');
  sky.addColorStop(0.78, '#8a2f3c');
  sky.addColorStop(1, '#c65a2e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, GROUND_Y + 2);

  // The low moon, half-hidden behind haze.
  ctx.save();
  ctx.globalAlpha = 0.9;
  const moon = ctx.createRadialGradient(1010, 130, 10, 1010, 130, 90);
  moon.addColorStop(0, 'rgba(255,236,190,0.95)');
  moon.addColorStop(0.35, 'rgba(255,214,150,0.55)');
  moon.addColorStop(1, 'rgba(255,214,150,0)');
  ctx.fillStyle = moon;
  ctx.beginPath();
  ctx.arc(1010, 130, 90, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffeec4';
  ctx.beginPath();
  ctx.arc(1010, 130, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(214,164,110,0.5)';
  ctx.beginPath();
  ctx.arc(995, 118, 9, 0, Math.PI * 2);
  ctx.arc(1024, 142, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Far mountains, two ridges for depth.
  ctx.fillStyle = '#2a1740';
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  ctx.lineTo(0, 470);
  ctx.lineTo(180, 380);
  ctx.lineTo(340, 460);
  ctx.lineTo(520, 360);
  ctx.lineTo(700, 470);
  ctx.lineTo(880, 390);
  ctx.lineTo(1060, 470);
  ctx.lineTo(1280, 400);
  ctx.lineTo(1280, GROUND_Y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#221239';
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  ctx.lineTo(0, 520);
  ctx.lineTo(240, 450);
  ctx.lineTo(480, 520);
  ctx.lineTo(760, 440);
  ctx.lineTo(1000, 520);
  ctx.lineTo(1280, 460);
  ctx.lineTo(1280, GROUND_Y);
  ctx.closePath();
  ctx.fill();

  // Drifting embers rise from the braziers, a few at a time.
  if (particles && Math.random() < 0.35) {
    const bx = Math.random() < 0.5 ? 150 : 1130;
    particles.emberDrift(bx + (Math.random() - 0.5) * 40, GROUND_Y - 120 - Math.random() * 60);
  }

  // The arena floor: dark stone slabs with cracks and a glowing seam.
  const floor = ctx.createLinearGradient(0, GROUND_Y, 0, h);
  floor.addColorStop(0, '#4a3428');
  floor.addColorStop(0.25, '#3a2a22');
  floor.addColorStop(1, '#1d1410');
  ctx.fillStyle = floor;
  ctx.fillRect(0, GROUND_Y, w, h - GROUND_Y);
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 2;
  for (let x = 120; x < w; x += 170) {
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y + 4);
    ctx.lineTo(x - 26, h);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y + 46);
  ctx.lineTo(w, GROUND_Y + 46);
  ctx.stroke();
  // A molten seam down the middle of the floor catches the light.
  ctx.save();
  ctx.globalAlpha = 0.5 + Math.sin(t * 0.05) * 0.12;
  ctx.strokeStyle = '#ff7a2e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y + 2);
  ctx.lineTo(w, GROUND_Y + 2);
  ctx.stroke();
  ctx.restore();

  // Torn banners on the back wall, one crimson, one teal.
  drawBanner(ctx, 250, 300, '#a11625', 'K');
  drawBanner(ctx, 1030, 300, '#0a6e5c', 'B');

  // Braziers at both ends, flames flickering.
  drawBrazier(ctx, 150, GROUND_Y, t);
  drawBrazier(ctx, 1130, GROUND_Y, t);
}

function drawBanner(ctx, x, y, color, letter) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-34, 0);
  ctx.lineTo(34, 0);
  ctx.lineTo(34, 120);
  ctx.lineTo(0, 96);
  ctx.lineTo(-34, 120);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,220,150,0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,235,190,0.9)';
  ctx.font = 'bold 44px Trebuchet MS, Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letter, 0, 52);
  ctx.restore();
}

function drawBrazier(ctx, x, groundY, t) {
  const flick = Math.sin(t * 0.35 + x) * 4 + Math.sin(t * 0.9 + x * 2) * 2;
  // Bowl and stand.
  ctx.fillStyle = '#241a14';
  ctx.beginPath();
  ctx.moveTo(x - 34, groundY - 58);
  ctx.lineTo(x + 34, groundY - 58);
  ctx.lineTo(x + 22, groundY - 34);
  ctx.lineTo(x - 22, groundY - 34);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(x - 5, groundY - 34, 10, 34);
  ctx.fillRect(x - 22, groundY - 4, 44, 6);
  // Flame: three layered teardrops that wobble with time.
  const flame = (scale, color, lift) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, groundY - 58 - 52 * scale - lift);
    ctx.bezierCurveTo(x + 20 * scale, groundY - 70 * scale, x + 12 * scale, groundY - 46 * scale, x, groundY - 46 * scale);
    ctx.bezierCurveTo(x - 12 * scale, groundY - 46 * scale, x - 20 * scale, groundY - 70 * scale, x, groundY - 58 - 52 * scale - lift);
    ctx.fill();
  };
  ctx.save();
  ctx.globalAlpha = 0.85;
  flame(1.15, '#ff7a2e', flick);
  ctx.globalAlpha = 0.9;
  flame(0.8, '#ffb347', flick * 1.4);
  flame(0.45, '#ffe9a8', flick * 1.8);
  ctx.restore();
  // Warm light pooling on the floor.
  const glow = ctx.createRadialGradient(x, groundY - 40, 6, x, groundY - 40, 130);
  glow.addColorStop(0, 'rgba(255,150,60,0.28)');
  glow.addColorStop(1, 'rgba(255,150,60,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, groundY - 40, 130, 0, Math.PI * 2);
  ctx.fill();
}
