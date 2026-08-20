// Go/No-Go：绿色要点，红色不能点
// 事件大场景：shelf 取餐架 / corridor 走廊老板
import { Challenge } from './Challenge.js';
import { hitCircle, shuffle, pick } from '../core/geom.js';
import { circle, rect, text } from '../render/draw.js';
import { drawAnimal, randomAnimal } from '../render/animal.js';
import { hintBanner, iconNoGo } from '../render/hint.js';

const RED_ANIMALS = ['cat', 'dog', 'husky', 'bear', 'pig', 'rabbit'];

function grid(n) {
  const cx = 375;
  const cy = 700;
  if (n <= 3) {
    const xs = n === 1 ? [cx] : n === 2 ? [cx - 150, cx + 150] : [cx - 160, cx, cx + 160];
    return xs.map((x) => ({ x, y: cy }));
  }
  return [
    { x: cx - 150, y: cy - 130 },
    { x: cx + 150, y: cy - 130 },
    { x: cx - 150, y: cy + 130 },
    { x: cx + 150, y: cy + 130 },
  ];
}

export class GoNoGoChallenge extends Challenge {
  constructor(cfg) {
    super(cfg);
    this.size = cfg.size || 90;
    this.scene = (this.event && this.event.scene) || null;
    const total = cfg.targets || 3;
    const greens = Math.min(cfg.greens !== undefined ? cfg.greens : 2, total);
    const flags = [];
    for (let i = 0; i < total; i++) flags.push(i < greens);
    shuffle(flags);
    const positions = grid(total);
    this.items = positions.map((p, i) => ({
      x: p.x,
      y: p.y,
      green: flags[i],
      animal: flags[i] ? 'frog' : pick(RED_ANIMALS),
      hit: false,
    }));
  }

  pointerDown(x, y) {
    if (this.done) return; // 提示阶段即可点击
    for (const it of this.items) {
      if (!it.hit && hitCircle(x, y, it.x, it.y, this.size * 0.62)) {
        if (it.green) {
          it.hit = true;
          this.lastHit = { x: it.x, y: it.y };
          this.refreshWindow(); // 多点中持续刷新窗口：找下一个绿时不被中途重置
          if (this.items.every((i) => !i.green || i.hit)) {
            // 完美判定用实际耗时（刷新窗口后 windowRemain 不再可靠）
            const activeElapsed = Math.max(0, this.phaseTime * 1000 - this.hintMs);
            this.succeed(activeElapsed / this.windowMs <= 0.5);
          }
        } else {
          this.wrong();
        }
        return;
      }
    }
    // 点空不惩罚（本类型核心是"别点红的"）
  }

  // 反馈特效落在最后点中的绿色目标上
  feedbackPos() {
    return this.lastHit || null;
  }

  render(ctx, t) {
    if (this.scene === 'shelf') { this.renderShelf(ctx, t); return; }
    if (this.scene === 'corridor') { this.renderCorridor(ctx, t); return; }
    if (this.phase === 'hint' && this.showHint) {
      hintBanner(ctx, 375, 240, this.bannerTitle('点绿的'), iconNoGo, this.phaseTime, '#06d6a0');
    }
    for (const it of this.items) {
      if (it.hit) {
        circle(ctx, it.x, it.y, this.size * 0.5, '#2a2a44');
      } else {
        drawAnimal(ctx, it.x, it.y, this.size * 0.5, it.animal, it.green ? '#06d6a0' : '#ef476f');
      }
    }
  }

  // —— 门口取餐架：绿外卖要点，红快递别点 ——
  renderShelf(ctx, t) {
    // 取餐架
    const ys = [...new Set(this.items.map((i) => Math.round(i.y)))];
    const shelves = ys.map((y) => y + 70);
    const top = Math.min(...shelves);
    rect(ctx, 128, top - 10, 14, 350, '#6e5238', 7); // 左腿
    rect(ctx, 608, top - 10, 14, 350, '#6e5238', 7); // 右腿
    for (const sy of shelves) rect(ctx, 116, sy, 518, 14, '#8a6a4f', 7); // 搁板
    // 墙上小牌子
    rect(ctx, 262, 330, 226, 58, '#5c5f78', 14);
    text(ctx, '🏢 取餐架', 375, 360, 28, '#e8ecf5');
    // 物品：外卖盒(绿) / 快递盒(红)
    const goodImg = (this.event && this.event.goodImage) || 'frog';
    const badImg = (this.event && this.event.badImage) || 'pig';
    for (const it of this.items) {
      if (it.hit) {
        circle(ctx, it.x, it.y, this.size * 0.5, '#2a2a44');
      } else {
        drawAnimal(ctx, it.x, it.y, this.size * 0.5, it.green ? goodImg : badImg, it.green ? '#06d6a0' : '#ef476f');
      }
    }
    if (this.phase === 'hint' && this.showHint) {
      hintBanner(ctx, 375, 240, '外卖(绿)点 · 快递(红)别点', iconNoGo, this.phaseTime, '#06d6a0');
    }
  }

  // —— 走廊老板：迎面走来(绿)打招呼，转身(红)别戳 ——
  renderCorridor(ctx, t) {
    // 走廊地面（透视）
    const cx = 375;
    rect(ctx, 0, 520, 750, 640, '#3a3f5c', 0);
    for (let i = -3; i <= 3; i++) {
      const x0 = cx + i * 40;
      const x1 = cx + i * 150;
      ctx.beginPath();
      ctx.moveTo(x0, 520);
      ctx.lineTo(x1, 1160);
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    // 走廊墙 + 门
    rect(ctx, 0, 300, 750, 220, '#2b3050', 0);
    rect(ctx, 150, 330, 150, 190, '#46506e', 8);
    rect(ctx, 450, 330, 150, 190, '#46506e', 8);
    text(ctx, '老板办公室', 375, 430, 30, '#8fa3c8');
    // 物品 = 老板（分身）
    const goodImg = (this.event && this.event.goodImage) || 'frog';
    const badImg = (this.event && this.event.badImage) || 'pig';
    for (const it of this.items) {
      if (it.hit) {
        circle(ctx, it.x, it.y, this.size * 0.5, '#2a2a44');
      } else {
        drawAnimal(ctx, it.x, it.y, this.size * 0.5, it.green ? goodImg : badImg, it.green ? '#06d6a0' : '#ef476f');
      }
    }
    if (this.phase === 'hint' && this.showHint) {
      hintBanner(ctx, 375, 240, '走近(绿)打招呼 · 转身(红)别戳', iconNoGo, this.phaseTime, '#06d6a0');
    }
  }
}
