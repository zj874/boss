// Boss 找茬：N 只同款小动物里 1 只不对劲，点出那只；共 8 次全对过关
// 目标数量递增：4、4、6、6、8、8、10、10
// 事件大场景：desks 工位被偷换 / sleeping 闭眼的猫
import { Challenge } from './Challenge.js';
import { hitCircle } from '../core/geom.js';
import { circle, rect, text } from '../render/draw.js';
import { drawAnimal, randomAnimal } from '../render/animal.js';
import { hintBanner, iconSelect } from '../render/hint.js';

// 每轮找茬的目标数量
const SPOT_COUNTS = [4, 4, 6, 6, 8, 8, 10, 10];

export class BossSpotChallenge extends Challenge {
  constructor(cfg) {
    super(cfg);
    this.size = cfg.size || 85;
    this.scene = (this.event && this.event.scene) || null;
    this.maxRound = cfg.targets || SPOT_COUNTS.length; // 8 次
    this.round = 0;
    if (this.scene === 'sleeping') {
      // 闭眼的猫：N 只橘猫，1 只睡着
      this.type = (this.event && this.event.wrongImage) || 'cat';
      this.oddType = (this.event && this.event.oddImage) || 'cat_sleep';
    } else {
      this.type = randomAnimal();
      this.oddType = null;
    }
    this.makeRound();
  }

  // 当前轮次的目标数量（4,4,6,6,8,8,10,10）
  roundCount() {
    return SPOT_COUNTS[Math.min(this.round, SPOT_COUNTS.length - 1)];
  }

  // 生成当前轮次布局
  makeRound() {
    const positions = this.layout(this.roundCount());
    this.odd = Math.floor(Math.random() * positions.length);
    this.items = positions.map((p, i) => ({ x: p.x, y: p.y, odd: i === this.odd }));
  }

  // 布局：每行最多 4 个、居中；数量多时行数增加
  layout(count) {
    const perRow = 4;
    const rows = Math.ceil(count / perRow);
    const rowH = 165;
    const y0 = rows === 1 ? 600 : rows === 2 ? 525 : 505;
    const positions = [];
    for (let r = 0; r < rows; r++) {
      const rowCount = Math.min(perRow, count - r * perRow);
      const y = y0 + r * rowH;
      for (let c = 0; c < rowCount; c++) {
        const x = 375 + (c - (rowCount - 1) / 2) * 160;
        positions.push({ x, y });
      }
    }
    return positions;
  }

  pointerDown(x, y) {
    if (this.done) return; // 提示阶段即可点击
    for (const it of this.items) {
      if (hitCircle(x, y, it.x, it.y, this.size * 0.6)) {
        if (it.odd) {
          this.lastHit = { x: it.x, y: it.y };
          this.round++;
          if (this.round >= this.maxRound) this.succeed(true);
          else this.makeRound(); // 下一轮（数量递增）
        } else {
          this.wrong();
        }
        return;
      }
    }
    this.wrong();
  }

  // 反馈落在那只不对劲的目标上
  feedbackPos() {
    return this.lastHit || null;
  }

  // 轮次标题
  roundTitle(prefix) {
    return `${prefix} ${Math.min(this.round + 1, this.maxRound)}/${this.maxRound} · ${this.items.length} 个里找`;
  }

  render(ctx, t) {
    if (this.scene === 'desks') { this.renderDesks(ctx, t); return; }
    if (this.scene === 'sleeping') { this.renderSleeping(ctx, t); return; }
    text(ctx, this.roundTitle('找茬'), 375, 170, 28, '#f4a261');
    for (const it of this.items) {
      drawAnimal(ctx, it.x, it.y, this.size * 0.5, this.type, '#ffd166', it.odd ? 'flip' : null);
    }
    if (this.phase === 'hint' && this.showHint) {
      hintBanner(ctx, 375, 240, this.bannerTitle('找茬'), iconSelect, this.phaseTime, '#f4a261');
    }
  }

  // —— 办公室工位：哪只的工位被偷换了？ ——
  renderDesks(ctx, t) {
    text(ctx, this.roundTitle('哪只工位被偷换'), 375, 170, 26, '#f4a261');
    const w = this.items.length >= 8 ? 120 : 150; // 数量多时工位挤一点
    for (const it of this.items) {
      if (it.odd) {
        // 被掀翻的工位：隔板倒了 + 显示器摔地上
        ctx.save();
        ctx.translate(it.x, it.y + 60);
        ctx.rotate(-0.35);
        rect(ctx, -w / 2, -60, w, 110, '#3a4157', 8);
        rect(ctx, -46, -95, 92, 52, '#2b3150', 6);
        ctx.restore();
        // 摔碎的水杯
        circle(ctx, it.x + 70, it.y + 150, 10, '#7fd4ff');
        circle(ctx, it.x + 85, it.y + 160, 7, '#7fd4ff');
      } else {
        // 正常工位：隔板 + 显示器
        rect(ctx, it.x - w / 2, it.y + 40, w, 150, '#3a4157', 10);
        rect(ctx, it.x - 42, it.y + 12, 84, 55, '#2b3150', 6);
      }
      drawAnimal(ctx, it.x, it.y, this.size * 0.5, this.type, '#ffd166', it.odd ? 'flip' : null);
    }
    if (this.phase === 'hint' && this.showHint) {
      hintBanner(ctx, 375, 240, this.bannerTitle('找茬'), iconSelect, this.phaseTime, '#f4a261');
    }
  }

  // —— 深夜加班：哪只猫睡着了？ ——
  renderSleeping(ctx, t) {
    // 星空夜色
    rect(ctx, 26, 300, 698, 880, 'rgba(10,14,32,0.6)', 20);
    // 月亮
    circle(ctx, 640, 360, 34, '#f7c948');
    circle(ctx, 630, 352, 30, '#1a2542');
    // 星星
    ctx.font = '24px sans-serif';
    ctx.fillStyle = '#ffd166';
    ctx.textAlign = 'center';
    for (let i = 0; i < 5; i++) ctx.fillText('✦', 96 + i * 140, 330 + (i % 2) * 44);
    text(ctx, this.roundTitle('哪只猫睡着了'), 375, 170, 26, '#f4a261');
    for (const it of this.items) {
      drawAnimal(ctx, it.x, it.y, this.size * 0.5, it.odd ? this.oddType : this.type, '#ffd166');
    }
    if (this.phase === 'hint' && this.showHint) {
      hintBanner(ctx, 375, 240, this.bannerTitle('找茬'), iconSelect, this.phaseTime, '#f4a261');
    }
  }
}
