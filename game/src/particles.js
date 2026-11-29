// Ember Clash — particles.
// Hit sparks, block glints, dust puffs, drifting embers and the big burst
// when two projectiles clash. Everything is a short-lived circle or spark
// line drawn straight on the canvas; nothing is loaded from a file.

export class Particles {
  constructor() {
    this.list = [];
  }

  add(p) {
    this.list.push({ life: 0, gravity: 0, drag: 1, size: 4, shape: 'circle', ...p });
    if (this.list.length > 420) this.list.splice(0, this.list.length - 420);
  }

  burst(x, y, color, count = 14, speed = 6) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.4 + Math.random() * 0.8);
      this.add({
        x, y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 1.5,
        maxLife: 14 + Math.random() * 12,
        size: 2 + Math.random() * 4,
        color,
        gravity: 0.35,
        shape: Math.random() < 0.5 ? 'spark' : 'circle',
      });
    }
  }

  hitSpark(x, y, color) {
    // A bright impact flash, then a spray of sparks and white glints.
    this.add({ x, y, vx: 0, vy: 0, maxLife: 7, size: 24, color: 'rgba(255,255,255,0.9)', shape: 'circle' });
    this.burst(x, y, color, 26, 8);
    this.burst(x, y, '#ffffff', 10, 5);
  }

  blockSpark(x, y, color) {
    for (let i = 0; i < 8; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.8;
      this.add({
        x, y,
        vx: Math.cos(a) * (2 + Math.random() * 3),
        vy: Math.sin(a) * (2 + Math.random() * 3),
        maxLife: 10 + Math.random() * 8,
        size: 2 + Math.random() * 2,
        color,
        shape: 'spark',
      });
    }
  }

  dust(x, y, count = 5) {
    for (let i = 0; i < count; i++) {
      this.add({
        x: x + (Math.random() - 0.5) * 30,
        y: y - Math.random() * 4,
        vx: (Math.random() - 0.5) * 2,
        vy: -0.5 - Math.random(),
        maxLife: 18 + Math.random() * 10,
        size: 5 + Math.random() * 6,
        color: 'rgba(190,170,140,0.55)',
        drag: 0.96,
      });
    }
  }

  emberDrift(x, y) {
    this.add({
      x, y,
      vx: (Math.random() - 0.5) * 0.4,
      vy: -0.6 - Math.random() * 0.8,
      maxLife: 90 + Math.random() * 60,
      size: 1.5 + Math.random() * 2.5,
      color: Math.random() < 0.5 ? '#ff9a3d' : '#ffc46b',
      shape: 'ember',
    });
  }

  update() {
    for (const p of this.list) {
      p.life++;
      p.vy += p.gravity;
      p.vx *= p.drag;
      p.vy *= p.drag;
      p.x += p.vx;
      p.y += p.vy;
    }
    this.list = this.list.filter((p) => p.life < p.maxLife);
  }

  draw(ctx) {
    for (const p of this.list) {
      const t = 1 - p.life / p.maxLife;
      ctx.globalAlpha = Math.max(0, t);
      ctx.fillStyle = p.color;
      if (p.shape === 'spark') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(Math.atan2(p.vy, p.vx));
        ctx.fillRect(-p.size * 1.8, -1, p.size * 3.6, 2);
        ctx.restore();
      } else if (p.shape === 'ember') {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * t + 0.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.5 + t * 0.5), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }
}
