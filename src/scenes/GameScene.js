// 游戏主场景：管理无限关卡、时间、生命、得分
import { BALANCE } from '../data/balance.js';
import { generateLevel } from '../data/levelGen.js';
import { createChallenge } from '../challenges/index.js';
import * as draw from '../render/draw.js';
import * as store from '../core/Storage.js';
import { sfx } from '../audio/sfx.js';
import { fb } from '../render/feedback.js';
import { GameOverScene } from './GameOverScene.js';

export class GameScene {
  constructor(api) {
    this.api = api;
  }

  enter() {
    this.level = 1;
    this.lives = BALANCE.maxLives;
    this.totalScore = 0;
    this.totalStars = 0;
    this.stats = {};
    this.nextLevel = null;
    this.startLevel();
  }

  startLevel() {
    fb.clear(); // 清掉上一关残留的反馈特效
    this.def = generateLevel(this.level);
    this.timeLeft = this.def.time;
    this.subIndex = 0;
    this.levelScore = 0;
    this.levelPerfects = 0;
    this.levelMistakes = 0;
    this.transition = 0;
    this.pendingGameOver = false;
    this.failFlash = 0;
    this.penaltyFlash = 0;
    this.hitFlash = 0; // 无限倒计时关：被打中扣命的红闪
    this.infiniteHits = 0; // 无限倒计时关被击中次数（影响星级）
    this.lastClear = null;
    this.current = this.makeSub(this.def.subs[0]);
  }

  makeSub(cfg) {
    const ch = createChallenge(cfg);
    ch.onSuccess = (perfect) => this.subSuccess(perfect);
    ch.onWrong = () => this.subWrong();
    ch.onMiss = () => this.subMiss();
    ch.onFail = () => this.levelFail();
    return ch;
  }

  countStat(type) {
    this.stats[type] = (this.stats[type] || 0) + 1;
  }

  subSuccess(perfect) {
    this.levelScore += perfect ? BALANCE.scorePerfect : BALANCE.scoreGood;
    if (perfect) this.levelPerfects++;
    this.countStat(this.current.type);
    this.advance();
  }

  subWrong() {
    if (this.def && this.def.infinite) {
      // 无限倒计时关：失误直接扣 1 格生命
      this.hitLife();
    } else {
      this.penalty(BALANCE.penaltySec);
    }
  }

  subMiss() {
    this.levelMistakes++;
    if (this.def && this.def.infinite) {
      // 无限倒计时关窗口无穷大，正常情况下不会 miss；万一触发也按扣命处理
      this.hitLife();
    } else {
      // 漏点不扣时间、不重开小节：软重置（跳过 hint、道具/进度保留，只有点错才扣时间、倒计时归零才失败）
      if (this.current && typeof this.current.restart === 'function') {
        this.current.restart();
      } else {
        this.current = this.makeSub(this.def.subs[this.subIndex]);
      }
    }
  }

  penalty(sec) {
    this.timeLeft = Math.max(0, this.timeLeft - sec);
    this.penaltyFlash = 0.35;
  }

  // 无限倒计时关：被打中/失误扣 1 格生命，生命归零则 GameOver
  hitLife() {
    this.lives--;
    this.infiniteHits++;
    this.hitFlash = 1.2;
    sfx.wrong();
    fb.addShake(0.7);
    fb.burst(375, 300, '#ef476f', 10, 220);
    if (this.lives <= 0) {
      this.pendingGameOver = true;
      this.transition = 1.5;
    }
  }

  advance() {
    this.subIndex++;
    if (this.subIndex >= this.def.subs.length) {
      this.levelClear();
    } else {
      this.current = this.makeSub(this.def.subs[this.subIndex]);
    }
  }

  levelClear() {
    // 无限倒计时关没有时间概念：无时间奖励，星级按被击中次数
    const timeBonus = this.def.infinite ? 0 : Math.round(this.timeLeft * BALANCE.timeBonusPerSec);
    let bonus = this.levelScore + timeBonus;
    if (this.def.isBoss) bonus *= BALANCE.bossScoreMultiplier;
    this.totalScore += bonus;

    let stars = 1;
    if (this.def.infinite) {
      const hits = this.infiniteHits || 0;
      if (hits === 0) stars = 3;
      else if (hits <= 3) stars = 2;
      else stars = 1;
    } else {
      const ratio = this.timeLeft / this.def.time;
      if (ratio >= 0.3 && this.levelMistakes === 0) stars = 3;
      else if (ratio >= 0.15 || this.levelMistakes <= 1) stars = 2;
    }
    this.totalStars += stars;

    let bossRestored = false;
    if (this.def.isBoss) {
      // 每 5 关 Boss 只回 1 颗心（不再回满）
      this.lives = Math.min(this.lives + 1, BALANCE.maxLives);
      bossRestored = true;
    }

    this.lastClear = { bonus, stars, bossRestored };
    this.nextLevel = this.level + 1;
    this.transition = 0.9; // 单次关卡：过关动画短一些，节奏更快

    // 过关音效 + 庆祝粒子
    if (this.def.isBoss) {
      sfx.bossClear();
      fb.burst(375, 560, '#f4a261', 26, 320);
      fb.burst(200, 900, '#ffd166', 18, 300);
      fb.burst(550, 900, '#06d6a0', 18, 300);
      fb.floatText(375, 500, 'BOSS 通过！', '#f4a261', 50);
    } else {
      sfx.levelClear();
      fb.burst(375, 560, '#06d6a0', 22, 300);
      fb.burst(200, 820, '#ffd166', 16, 280);
      fb.burst(550, 820, '#f4a261', 16, 280);
      fb.floatText(375, 500, '过关！', '#06d6a0', 54);
    }
    fb.floatText(375, 680, `+${bonus}`, '#ffd166', 52);

    // 存档最佳关卡
    const save = store.loadSave();
    if (this.level > save.bestLevel) {
      save.bestLevel = this.level;
      store.save(save);
    }
  }

  levelFail() {
    this.lives--;
    this.failFlash = 1.2;
    sfx.levelFail();
    fb.addShake(0.9);
    fb.burst(375, 580, '#ef476f', 18, 260);
    if (this.lives <= 0) {
      this.pendingGameOver = true;
      this.transition = 1.5;
    } else {
      this.transition = 1.0;
    }
  }

  onTransitionEnd() {
    if (this.pendingGameOver) {
      const result = {
        score: this.totalScore,
        stars: this.totalStars,
        levels: this.level - 1,
        stats: this.stats,
      };
      this.api.stateMachine.set(new GameOverScene(this.api, result));
      return;
    }
    if (this.nextLevel !== null) {
      this.level = this.nextLevel;
      this.nextLevel = null;
    }
    this.startLevel();
  }

  update(dt) {
    fb.update(dt);
    if (this.transition > 0) {
      this.transition -= dt;
      if (this.transition <= 0) this.onTransitionEnd();
      return;
    }
    if (this.failFlash > 0) this.failFlash -= dt;
    if (this.penaltyFlash > 0) this.penaltyFlash -= dt;
    if (this.hitFlash > 0) this.hitFlash -= dt;

    if (!(this.def && this.def.infinite)) {
      // 普通关：倒计时归零失败；无限倒计时关不递减时间，靠失误扣命 + 达成目标
      this.timeLeft -= dt;
      if (this.timeLeft <= 0) {
        this.timeLeft = 0;
        this.levelFail();
        return;
      }
    }
    if (this.current) this.current.update(dt);
  }

  pointerDown(x, y) {
    if (this.transition > 0) return;
    // 部分玩法（如天降道具只靠滑动接物）没有按下逻辑，需判空
    if (this.current && this.current.pointerDown) this.current.pointerDown(x, y);
  }

  pointerMove(x, y) {
    if (this.transition > 0) return;
    if (this.current && this.current.pointerMove) this.current.pointerMove(x, y);
  }

  pointerUp(x, y) {
    if (this.transition > 0) return;
    if (this.current && this.current.pointerUp) this.current.pointerUp(x, y);
  }

  render(ctx, t) {
    const isBoss = this.def && this.def.isBoss;
    ctx.fillStyle = isBoss ? '#2a1c0e' : '#1a1a2e';
    ctx.fillRect(0, 0, 750, 1334);

    // 屏幕震动：场景内容整体平移，HUD 与目标一起动
    ctx.save();
    ctx.translate(fb.shakeX, fb.shakeY);
    this.renderHUD(ctx);
    if (this.current) this.current.render(ctx, t);
    ctx.restore();

    // 反馈特效（粒子/浮动文字）画在最上层，遮罩之下
    fb.render(ctx);
    this.renderOverlays(ctx);
  }

  renderHUD(ctx) {
    const isBoss = this.def && this.def.isBoss;
    // 生命格
    for (let i = 0; i < BALANCE.maxLives; i++) {
      const filled = i < this.lives;
      draw.heart(
        ctx,
        50 + i * 52,
        55,
        40,
        filled ? (isBoss ? '#f4a261' : '#ef476f') : '#33334d'
      );
    }
    // 关卡号
    draw.text(ctx, `第 ${this.level} 关${isBoss ? ' · BOSS' : ''}`, 375, 55, 36, '#ffffff');
    // 剩余时间（无限倒计时关显示 ∞，不画时间条）
    if (this.def) {
      if (this.def.infinite) {
        draw.text(ctx, '∞', 660, 55, 44, '#f4a261');
        const tip =
          this.def.type === 'boss_moto'
            ? '躲避小动物，收集油箱！'
            : this.def.type === 'boss_shooter'
              ? '躲开子弹，达成目标'
              : this.def.type === 'boss_catch'
                ? '接住红包，躲开平底锅'
                : '达成目标过关';
        draw.text(ctx, tip, 375, 100, 22, '#9aa0b5');
      } else {
        const ratio = this.timeLeft / this.def.time;
        draw.text(ctx, this.timeLeft.toFixed(1), 660, 55, 40, ratio > 0.3 ? '#ffffff' : '#ef476f');
        draw.rect(ctx, 40, 92, 670, 16, '#2a2a44', 8);
        draw.rect(ctx, 40, 92, 670 * Math.max(0, ratio), 16, ratio > 0.3 ? '#06d6a0' : '#ef476f', 8);
      }
    }
    // 小节进度点
    if (this.def) {
      for (let i = 0; i < this.def.subs.length; i++) {
        const x = 375 + (i - (this.def.subs.length - 1) / 2) * 36;
        draw.circle(
          ctx,
          x,
          140,
          10,
          i < this.subIndex ? '#ffd166' : i === this.subIndex ? '#ffffff' : '#3a3a5c'
        );
      }
    }
  }

  renderOverlays(ctx) {
    // 无限倒计时关被打中：红闪 + 扣生命提示
    if (this.hitFlash > 0) {
      ctx.fillStyle = `rgba(239,71,111,${0.2 * (this.hitFlash / 1.2)})`;
      ctx.fillRect(0, 0, 750, 1334);
      draw.text(ctx, '-1♥', 375, 300, 64, '#ef476f');
    }
    // 失误扣时闪烁
    if (this.penaltyFlash > 0) {
      ctx.fillStyle = `rgba(239,71,111,${0.25 * (this.penaltyFlash / 0.35)})`;
      ctx.fillRect(0, 0, 750, 1334);
      draw.text(ctx, `-${BALANCE.penaltySec}s`, 375, 300, 60, '#ef476f');
    }
    // 过关结算（遮罩调淡，让盖章/场景反馈更清晰）
    if (this.lastClear && this.transition > 0) {
      ctx.fillStyle = 'rgba(13,13,26,0.35)';
      ctx.fillRect(0, 0, 750, 1334);
      if (this.lastClear.bossRestored) {
        draw.text(ctx, '老板跑路了！', 375, 560, 64, '#f4a261');
        draw.text(ctx, '生命 +1 · 双倍得分', 375, 640, 32, '#ffd166');
      } else {
        draw.text(ctx, '过关！', 375, 540, 64, '#06d6a0');
      }
      draw.text(ctx, `+${this.lastClear.bonus} 分`, 375, 630, 44, '#ffffff');
      draw.text(ctx, '★'.repeat(this.lastClear.stars), 375, 700, 44, '#ffd166');
    }
    // 失败提示
    if (this.failFlash > 0) {
      ctx.fillStyle = 'rgba(13,13,26,0.5)';
      ctx.fillRect(0, 0, 750, 1334);
      if (this.pendingGameOver) {
        draw.text(ctx, '游戏结束', 375, 580, 64, '#ef476f');
      } else {
        draw.text(ctx, `本关失败 -1♥（剩余 ${this.lives} 格）`, 375, 580, 44, '#ef476f');
      }
    }
  }
}
