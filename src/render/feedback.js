// 轻量手感反馈系统：浮动文字 / 粒子爆点 / 屏幕震动
// GameScene 每帧 update(dt) + render(ctx)；粒子文字用逻辑坐标
import * as draw from './draw.js';

class Feedback {
  constructor() {
    this.texts = [];
    this.particles = [];
    this.shake = 0;
    this.shakeX = 0;
    this.shakeY = 0;
  }

  clear() {
    this.texts.length = 0;
    this.particles.length = 0;
    this.shake = 0;
    this.shakeX = 0;
    this.shakeY = 0;
  }

  update(dt) {
    for (let i = this.texts.length - 1; i >= 0; i--) {
      const ft = this.texts[i];
      ft.t += dt;
      ft.y -= ft.vy * dt;
      if (ft.t >= ft.life) this.texts.splice(i, 1);
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.t += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.g * dt;
      if (p.t >= p.life) this.particles.splice(i, 1);
    }
    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - dt * 3);
      const k = this.shake;
      this.shakeX = (Math.random() - 0.5) * k * 16;
      this.shakeY = (Math.random() - 0.5) * k * 16;
    } else {
      this.shakeX = 0;
      this.shakeY = 0;
    }
  }

  // 上浮 + 弹跳入场 + 淡出 的文字
  floatText(x, y, str, color = '#ffffff', size = 42, life = 0.85, vy = 95) {
    this.texts.push({ x, y, str, color, size, life, vy, t: 0 });
  }

  // 粒子爆点（向上抛撒）
  burst(x, y, color = '#ffd166', n = 12, speed = 260, g = 620) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = speed * (0.35 + Math.random() * 0.65);
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - speed * 0.3,
        g,
        r: 3 + Math.random() * 5,
        color,
        life: 0.45 + Math.random() * 0.35,
        t: 0,
      });
    }
  }

  addShake(amount) {
    this.shake = Math.min(1.2, this.shake + amount);
  }

  render(ctx) {
    for (const p of this.particles) {
      const a = Math.max(0, 1 - p.t / p.life);
      ctx.globalAlpha = a;
      draw.circle(ctx, p.x, p.y, p.r * (0.6 + 0.4 * a), p.color);
    }
    ctx.globalAlpha = 1;
    for (const ft of this.texts) {
      const pop = Math.min(1, ft.t * 9); // 弹跳入场
      const s = 0.5 + 0.5 * pop;
      const a = ft.t > ft.life - 0.22 ? Math.max(0, (ft.life - ft.t) / 0.22) : 1;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(ft.x, ft.y);
      ctx.scale(s, s);
      draw.text(ctx, ft.str, 0, 0, ft.size, ft.color);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
}

export const fb = new Feedback();
