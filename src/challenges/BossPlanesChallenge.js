// Boss 打飞机：目标从屏幕飞过，打掉 13 个过关；混入 Boss 头不能打；
// 普通目标没打掉飞出屏幕会扣命（无限倒计时，失误扣生命）
// 事件大场景：mosquitoes 把飞机改成满屏飞的大蚊子
import { Challenge } from './Challenge.js';
import { hitCircle } from '../core/geom.js';
import { text, drawPlane } from '../render/draw.js';
import { drawAnimal, drawAnimalImage } from '../render/animal.js';
import { hintBanner, iconPlane } from '../render/hint.js';

export class BossPlanesChallenge extends Challenge {
  constructor(cfg) {
    super(cfg);
    this.need = cfg.targets || 13; // 打掉 13 个目标过关
    this.shot = 0;
    this.planes = [];
    this.size = cfg.size || 70;
    this.spawnTimer = 0;
  }

  update(dt) {
    super.update(dt);
    if (this.phase !== 'active' || this.done) return;
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.planes.push(this.makePlane());
      this.spawnTimer = 0.4;
    }
    const remaining = [];
    let escaped = false; // 同一帧最多扣一次命，避免一波同时飞出连扣
    for (const p of this.planes) {
      p.x += p.speed * dt;
      p.t += dt;
      if (p.x < 900) {
        remaining.push(p);
      } else if (!p.isBoss && !escaped) {
        // 普通目标飞出屏幕没打掉：扣命；Boss 头飞过不扣（它不是要打的目标）
        escaped = true;
        this.lastHit = { x: 715, y: p.y };
        this.wrong();
      }
    }
    this.planes = remaining;
  }

  makePlane() {
    // 混入 Boss 头（约 25%）：不能打，打了算失误扣命
    const isBoss = Math.random() < 0.25;
    return { x: -80, y: 360 + Math.random() * 560, speed: 170 + Math.random() * 130, t: Math.random() * 10, isBoss };
  }

  pointerDown(x, y) {
    if (this.done) return; // 提示阶段即可点击
    let hit = false;
    // 命中判定半径（0.8×size）覆盖蚊子/飞机视觉大小（0.72×size）+ 手指容差，
    // 避免点到目标边缘被判"点空"扣 1 秒
    for (let i = 0; i < this.planes.length; i++) {
      const p = this.planes[i];
      if (hitCircle(x, y, p.x, p.y, this.size * 0.8)) {
        if (p.isBoss) {
          // 打到 Boss 头：失误扣命，Boss 头不消失
          hit = true;
          this.wrong();
        } else {
          this.planes.splice(i, 1);
          this.shot++;
          hit = true;
          this.lastHit = { x: p.x, y: p.y };
          if (this.shot >= this.need) this.succeed(true);
        }
        break;
      }
    }
    if (!hit) this.wrong();
  }

  // 拍蚊子用啪叽音效；反馈落在被击中的目标上
  successSfx() {
    return this.event && this.event.image === 'mosquito' ? 'splat' : 'good';
  }

  feedbackPos() {
    return this.lastHit || null;
  }

  render(ctx, t) {
    const isMosq = !!(this.event && this.event.image === 'mosquito');
    if (isMosq) text(ctx, `拍死 ${this.shot}/${this.need} · 别打老板`, 375, 175, 32, '#f4a261');
    else text(ctx, `打下 ${this.shot}/${this.need} · 别打老板`, 375, 175, 32, '#f4a261');
    for (const p of this.planes) {
      if (p.isBoss) {
        // Boss 头：红底徽章 + ✗ 标记，不能打
        drawAnimal(ctx, p.x, p.y, this.size * 0.72, 'face_angry', '#ef476f');
        ctx.font = 'bold 24px "PingFang SC", Arial, sans-serif';
        ctx.fillStyle = '#ffd166';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('✗', p.x, p.y - this.size * 0.72 - 14);
      } else if (isMosq) {
        // 大蚊子：翅膀扇动 + 嗡嗡轨迹
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(Math.sin(p.t * 40) * 0.12);
        ctx.translate(-p.x, -p.y);
        drawAnimalImage(ctx, p.x, p.y, this.size * 0.72, 'mosquito');
        ctx.restore();
        if (Math.sin(p.t * 12) > 0) {
          ctx.font = 'bold 20px "PingFang SC", Arial, sans-serif';
          ctx.fillStyle = 'rgba(200,220,255,0.6)';
          ctx.textAlign = 'left';
          ctx.fillText('嗡', p.x - this.size * 0.9, p.y - this.size * 0.7);
        }
      } else {
        drawPlane(ctx, p.x, p.y, this.size, p.t);
      }
    }
    if (this.phase === 'hint' && this.showHint) {
      hintBanner(ctx, 375, 240, isMosq ? '拍蚊子，别打老板！' : this.bannerTitle('打飞机！'), iconPlane, this.phaseTime, '#f4a261');
    }
  }
}
