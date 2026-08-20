// Boss 九宫格找不同：3x3 小动物里混入一只不同种类，点它；共 13 轮全对才过关
// 事件大场景：party 猫咪聚会（猫堆里混进狗）
import { Challenge } from './Challenge.js';
import { hitCircle } from '../core/geom.js';
import { circle, rect, text } from '../render/draw.js';
import { drawAnimal, randomAnimal } from '../render/animal.js';
import { hintBanner, iconSelect } from '../render/hint.js';

export class BossGrid9Challenge extends Challenge {
  constructor(cfg) {
    super(cfg);
    this.size = cfg.size || 70;
    this.maxRound = cfg.targets || 13; // 13 轮
    this.round = 0;
    this.makeGrid();
  }

  // 生成一轮新的 3x3 找不同
  makeGrid() {
    const odd = Math.floor(Math.random() * 9);
    const ev = this.event;
    let common;
    let oddType;
    if (ev && ev.correctImage && ev.wrongImage) {
      common = ev.wrongImage;
      oddType = ev.correctImage;
    } else {
      common = randomAnimal();
      oddType = randomAnimal();
      while (oddType === common) oddType = randomAnimal();
    }
    this.grid = [];
    for (let i = 0; i < 9; i++) {
      const cx = 375 + (i % 3 - 1) * 170;
      const cy = 640 + (Math.floor(i / 3) - 1) * 170;
      this.grid.push({ x: cx, y: cy, odd: i === odd, type: i === odd ? oddType : common });
    }
  }

  pointerDown(x, y) {
    if (this.done) return; // 提示阶段即可点击
    for (const g of this.grid) {
      if (hitCircle(x, y, g.x, g.y, this.size * 0.6)) {
        if (g.odd) {
          this.lastHit = { x: g.x, y: g.y };
          this.round++;
          if (this.round >= this.maxRound) this.succeed(true);
          else this.makeGrid(); // 进入下一轮
        } else {
          this.wrong();
        }
        return;
      }
    }
    this.wrong();
  }

  // 反馈落在那只混进去的不同目标上
  feedbackPos() {
    return this.lastHit || null;
  }

  render(ctx, t) {
    if (this.event && this.event.scene === 'party') {
      // 猫咪派对布景：横幅 + 彩带 + 气球 + 猫粮碗
      rect(ctx, 30, 300, 690, 800, 'rgba(255,183,77,0.10)', 20);
      // 横幅
      rect(ctx, 175, 350, 400, 76, '#ef476f', 38);
      text(ctx, '🎉 猫咪聚会 🎉', 375, 388, 34, '#ffffff');
      // 彩带
      const cols = ['#06d6a0', '#ffd166', '#118ab2', '#ef476f', '#f4a261', '#a78bfa'];
      for (let i = 0; i < 6; i++) {
        const bx = 66 + i * 124;
        const sway = Math.sin(t * 2 + i) * 6;
        ctx.strokeStyle = cols[i];
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(bx, 320 + sway);
        ctx.quadraticCurveTo(bx + 18, 400 + sway, bx + 8, 470 + sway);
        ctx.stroke();
      }
      // 气球
      for (let i = 0; i < 3; i++) {
        const bx = 100 + i * 275;
        circle(ctx, bx, 330, 24, i === 1 ? '#06d6a0' : '#118ab2');
        ctx.beginPath();
        ctx.moveTo(bx - 7, 352);
        ctx.lineTo(bx + 7, 352);
        ctx.lineTo(bx, 372);
        ctx.closePath();
        ctx.fillStyle = '#2c2c2c';
        ctx.fill();
      }
      // 地上猫粮碗
      rect(ctx, 100, 1070, 92, 42, '#8a6a4f', 14);
      rect(ctx, 558, 1070, 92, 42, '#8a6a4f', 14);
    }
    // 顶部轮次标题提示（互动内不做高亮）
    text(ctx, `第 ${Math.min(this.round + 1, this.maxRound)}/${this.maxRound} 轮 · 找不同`, 375, 178, 28, '#f4a261');
    for (const g of this.grid) {
      drawAnimal(ctx, g.x, g.y, this.size * 0.5, g.type, '#ffd166');
    }
    if (this.phase === 'hint' && this.showHint) {
      hintBanner(ctx, 375, 240, this.bannerTitle('找不同'), iconSelect, this.phaseTime, '#f4a261');
    }
  }
}
