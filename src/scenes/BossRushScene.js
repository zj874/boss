// Boss Rush 模式：按顺序挑战全部 5 种 Boss 关，全程不回血，打完即通关
import { BALANCE } from '../data/balance.js';
import { makeRushBoss } from '../data/levelGen.js';
import { createChallenge } from '../challenges/index.js';
import * as draw from '../render/draw.js';
import { sfx } from '../audio/sfx.js';
import { fb } from '../render/feedback.js';
import { hitRect } from '../core/geom.js';
import { MenuScene } from './MenuScene.js';

const RUSH_ORDER = ['boss_planes', 'boss_catch', 'boss_shooter', 'boss_moto'];
const RUSH_NAMES = {
  boss_planes: '🦟 打蚊子',
  boss_catch: '🧧 接红包',
  boss_shooter: '🐶 弹幕对射',
  boss_moto: '🏍️ 飙摩托',
};
const BACK = { x: 175, y: 1020, w: 400, h: 110 };

export class BossRushScene {
  constructor(api) {
    this.api = api;
  }

  enter() {
    this.index = 0;
    this.lives = BALANCE.maxLives;
    this.totalScore = 0;
    this.transition = 0;
    this.failFlash = 0;
    this.hitFlash = 0;
    this.infiniteHits = 0;
    this.state = 'playing'; // 'playing' | 'clear' | 'over'
    this.startBoss();
  }

  startBoss() {
    fb.clear();
    const type = RUSH_ORDER[this.index];
    const cfg = makeRushBoss(type, 1);
    this.def = { type, isBoss: true, infinite: true };
    this.current = this.makeSub(cfg);
  }

  makeSub(cfg) {
    const ch = createChallenge(cfg);
    ch.onSuccess = () => this.bossDone();
    ch.onWrong = () => this.hitLife();
    ch.onMiss = () => this.hitLife();
    return ch;
  }

  // 单个 Boss 完成：不回血，进入下一个
  bossDone() {
    this.totalScore += BALANCE.scorePerfect * 5;
    this.index++;
    if (this.index >= RUSH_ORDER.length) {
      // 全部打完 = 通关
      this.state = 'clear';
      sfx.bossClear();
      fb.burst(375, 400, '#06d6a0', 30, 340);
      fb.burst(200, 800, '#ffd166', 20, 300);
      fb.burst(550, 800, '#f4a261', 20, 300);
    } else {
      this.transition = 0.9;
      sfx.levelClear();
      fb.floatText(375, 480, 'Boss 通过！', '#06d6a0', 48);
    }
  }

  // Boss Rush 全程不回血：被打中/失误直接扣生命
  hitLife() {
    this.lives--;
    this.hitFlash = 1.2;
    sfx.wrong();
    fb.addShake(0.7);
    fb.burst(375, 300, '#ef476f', 10, 220);
    if (this.lives <= 0) {
      this.state = 'over';
      sfx.levelFail();
    }
  }

  update(dt) {
    fb.update(dt);
    if (this.state !== 'playing') return; // 结算画面不更新
    if (this.transition > 0) {
      this.transition -= dt;
      if (this.transition <= 0) this.startBoss();
      return;
    }
    if (this.failFlash > 0) this.failFlash -= dt;
    if (this.hitFlash > 0) this.hitFlash -= dt;
    if (this.current) this.current.update(dt);
  }

  pointerDown(x, y) {
    if (this.state !== 'playing') {
      if (hitRect(x, y, BACK.x, BACK.y, BACK.w, BACK.h)) {
        sfx.tap();
        this.api.stateMachine.set(new MenuScene(this.api));
      }
      return;
    }
    if (this.transition > 0) return;
    if (this.current && this.current.pointerDown) this.current.pointerDown(x, y);
  }

  pointerMove(x, y) {
    if (this.state !== 'playing' || this.transition > 0) return;
    if (this.current && this.current.pointerMove) this.current.pointerMove(x, y);
  }

  pointerUp(x, y) {
    if (this.state !== 'playing' || this.transition > 0) return;
    if (this.current && this.current.pointerUp) this.current.pointerUp(x, y);
  }

  render(ctx, t) {
    if (this.state === 'clear') { this.renderEnd(ctx, 'Boss Rush 通关！', '#06d6a0', '🏆'); return; }
    if (this.state === 'over') { this.renderEnd(ctx, '挑战失败', '#ef476f', '💔'); return; }

    ctx.fillStyle = '#2a1c0e';
    ctx.fillRect(0, 0, 750, 1334);

    ctx.save();
    ctx.translate(fb.shakeX, fb.shakeY);
    this.renderHUD(ctx);
    if (this.current) this.current.render(ctx, t);
    ctx.restore();

    fb.render(ctx);
    // 被打中红闪
    if (this.hitFlash > 0) {
      ctx.fillStyle = `rgba(239,71,111,${0.2 * (this.hitFlash / 1.2)})`;
      ctx.fillRect(0, 0, 750, 1334);
      draw.text(ctx, '-1♥', 375, 300, 64, '#ef476f');
    }
  }

  renderHUD(ctx) {
    // 生命格（金色 = Boss Rush）
    for (let i = 0; i < BALANCE.maxLives; i++) {
      draw.heart(ctx, 50 + i * 52, 55, 40, i < this.lives ? '#f4a261' : '#33334d');
    }
    draw.text(
      ctx,
      `BOSS RUSH ${this.index + 1}/${RUSH_ORDER.length} · ${RUSH_NAMES[RUSH_ORDER[this.index]]}`,
      375,
      55,
      28,
      '#ffffff'
    );
    // 5 个 Boss 进度点
    for (let i = 0; i < RUSH_ORDER.length; i++) {
      draw.circle(
        ctx,
        375 + (i - (RUSH_ORDER.length - 1) / 2) * 48,
        140,
        11,
        i < this.index ? '#06d6a0' : i === this.index ? '#ffffff' : '#3a3a5c'
      );
    }
    draw.text(ctx, '全程不回血 · 通关全部 Boss', 375, 175, 24, '#9aa0b5');
  }

  renderEnd(ctx, title, color, emoji) {
    ctx.fillStyle = '#14141f';
    ctx.fillRect(0, 0, 750, 1334);
    draw.text(ctx, emoji, 375, 290, 90, color);
    draw.text(ctx, title, 375, 440, 60, color);
    draw.text(ctx, `完成 ${Math.min(this.index, RUSH_ORDER.length)}/${RUSH_ORDER.length} 个 Boss`, 375, 540, 34, '#ffffff');
    draw.text(ctx, `得分 ${this.totalScore}`, 375, 610, 34, '#ffd166');
    draw.rect(ctx, BACK.x, BACK.y, BACK.w, BACK.h, '#ffd166', 24);
    draw.text(ctx, '返回菜单', 375, BACK.y + BACK.h / 2, 40, '#1a1a2e');
  }
}
