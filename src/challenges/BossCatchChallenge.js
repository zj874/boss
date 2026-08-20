// Boss 天降道具：底部滑动接住绿色道具攒分，躲开炸弹，达到目标分过关
import { Challenge } from './Challenge.js';
import { text, rect, circle, bomb } from '../render/draw.js';
import { drawAnimal } from '../render/animal.js';
import { hintBanner, iconCatch } from '../render/hint.js';
import { sfx } from '../audio/sfx.js';
import { fb } from '../render/feedback.js';

export class BossCatchChallenge extends Challenge {
  constructor(cfg) {
    super(cfg);
    this.target = cfg.targets || 6;
    this.good = 0;
    this.catcher = { x: 375, w: 170, y: 1050 };
    this.items = [];
    this.spawnTimer = 0.5;
    this.spawnMs = (cfg.spawnMs || 450) / 1000;
  }

  update(dt) {
    super.update(dt);
    if (this.phase !== 'active' || this.done) return;
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.items.push(this.makeItem());
      this.spawnTimer = this.spawnMs;
    }
    const remaining = [];
    for (const it of this.items) {
      it.y += it.speed * dt;
      let consumed = false;
      // 判定带加宽（上下 + 左右），更容易接住；掉出屏幕不惩罚
      if (it.y > this.catcher.y - 75 && it.y < this.catcher.y + 30 && Math.abs(it.x - this.catcher.x) < this.catcher.w / 2 + 60) {
        consumed = true;
        if (it.good) {
          this.good++;
          // 每接住一个立即反馈（叮咚 + 金色粒子 + 计数），明确知道接住了
          sfx.coin();
          fb.burst(it.x, it.y, '#ffd166', 8, 200);
          fb.floatText(it.x, it.y - 42, '+1', '#ffd166', 34);
          if (this.good >= this.target) this.succeed(true);
        } else {
          // 接到平底锅：明确的红叉 + 震动 + 扣时，与红包区分开
          this.wrong();
        }
      } else if (it.y > 1150) {
        consumed = true; // 掉出屏幕不惩罚
      }
      if (!consumed) remaining.push(it);
    }
    this.items = remaining;
  }

  makeItem() {
    const good = Math.random() < 0.62;
    return { x: 70 + Math.random() * 610, y: -50, speed: 150 + Math.random() * 110, good };
  }

  pointerDown() {
    // 天降道具只靠左右滑动接物，按下不处理（防止 GameScene 调用时报错）
  }

  pointerMove(x) {
    if (this.done) return; // 提示阶段即可移动接物筐
    this.catcher.x = Math.max(70, Math.min(680, x));
  }

  // 接红包用清脆音效；反馈落在托盘上方
  successSfx() {
    return this.event && this.event.goodImage === 'redpacket' ? 'coin' : 'good';
  }

  feedbackPos() {
    return { x: this.catcher.x, y: this.catcher.y - 50 };
  }

  render(ctx, t) {
    const ev = this.event;
    const isRed = !!(ev && ev.goodImage === 'redpacket');
    if (isRed) text(ctx, `接住 ${this.good}/${this.target} 个红包`, 375, 175, 34, '#ef476f');
    else text(ctx, `接住 ${this.good}/${this.target}`, 375, 175, 34, '#f4a261');
    for (const it of this.items) {
      if (it.good) {
        if (isRed) drawAnimal(ctx, it.x, it.y, 40, 'redpacket', '#06d6a0');
        else drawAnimal(ctx, it.x, it.y, 36, 'frog', '#06d6a0');
      } else {
        if (isRed) drawAnimal(ctx, it.x, it.y, 42, 'pan', '#ef476f');
        else bomb(ctx, it.x, it.y, 30);
      }
    }
    if (isRed) {
      // 托盘（接红包）
      rect(ctx, this.catcher.x - this.catcher.w / 2, this.catcher.y - 22, this.catcher.w, 48, '#ef476f', 22);
      circle(ctx, this.catcher.x - this.catcher.w / 2 + 16, this.catcher.y - 18, 11, 'rgba(255,255,255,0.35)');
      circle(ctx, this.catcher.x + this.catcher.w / 2 - 16, this.catcher.y - 18, 11, 'rgba(255,255,255,0.35)');
      text(ctx, '接住红包！', this.catcher.x, this.catcher.y + 8, 22, '#ffffff');
    } else {
      // 接物筐
      rect(ctx, this.catcher.x - this.catcher.w / 2, this.catcher.y - 22, this.catcher.w, 44, '#f4a261', 14);
      circle(ctx, this.catcher.x - this.catcher.w / 2 + 10, this.catcher.y, 10, 'rgba(0,0,0,0.25)');
      circle(ctx, this.catcher.x + this.catcher.w / 2 - 10, this.catcher.y, 10, 'rgba(0,0,0,0.25)');
    }
    if (this.phase === 'hint' && this.showHint) {
      hintBanner(ctx, 375, 240, isRed ? '接红包，躲平底锅！' : this.bannerTitle('接住绿的'), iconCatch, this.phaseTime, isRed ? '#ef476f' : '#f4a261');
    }
  }
}
