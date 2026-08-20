// Boss 弹幕对射：操作小柴犬躲避大 Boss 头像的毒蘑菇子弹，柴犬自动射击，
// 子弹打中 Boss 掉血，Boss 共 130 格血，打空过关。
// 操作：按住屏幕左右拖动柴犬（只动 x，固定在下部）
import { Challenge } from './Challenge.js';
import { hitCircle } from '../core/geom.js';
import { circle, rect, text } from '../render/draw.js';
import { drawAnimal, drawAnimalImage } from '../render/animal.js';
import { hintBanner, iconPlane } from '../render/hint.js';
import { sfx } from '../audio/sfx.js';
import { fb } from '../render/feedback.js';

const BOSS_HP = 130; // Boss 血量（格）
const BOSS_X = 375; // Boss 基准中心
const BOSS_Y = 210;
const BOSS_R = 86;
const PLAYER_Y = 1055; // 柴犬固定高度
const PLAYER_R = 46; // 柴犬图标大小（保持不变）
const PLAYER_HIT_R = PLAYER_R / 3; // 命中判定点：约狗的三分之一大小，实际被击中判定只看这里

export class BossShooterChallenge extends Challenge {
  constructor(cfg) {
    super(cfg);
    this.hp = cfg.targets || BOSS_HP; // Boss 血量
    this.player = { x: 375 };
    this.playerBullets = [];
    this.bossBullets = [];
    this.playerShootTimer = 0.15;
    this.bossShootTimer = 0.8; // 开局稍缓
    this.invuln = 0; // 玩家被击中后的无敌帧（防连续掉血）
    this.bossX = BOSS_X;
    this.playerShootMs = 0.16; // 柴犬射速（约 6 发/秒）
    this.bossShootMs = 1.0; // Boss 毒蘑菇 1 秒发射一次，每次随机 1~8 颗
    this.rageMode = false; // 狂暴模式：Boss 血 ≤50 时 1 秒 2 次、固定 8 颗
  }

  update(dt) {
    super.update(dt);
    if (this.done || this.phase !== 'active') return;
    // Boss 左右晃动
    this.bossX = BOSS_X + Math.sin(this.phaseTime * 1.3) * 95;

    // 柴犬自动射击
    this.playerShootTimer -= dt;
    if (this.playerShootTimer <= 0) {
      this.playerShootTimer = this.playerShootMs;
      this.playerBullets.push({ x: this.player.x, y: PLAYER_Y - PLAYER_R, speed: 760 });
    }
    // Boss 发射毒蘑菇：血量 >50 时 1 秒一次、随机 1~8 颗；血量 ≤50 进入狂暴：1 秒两次、固定 8 颗
    const rage = this.hp <= 50;
    if (rage && !this.rageMode) {
      this.rageMode = true;
      this.bossShootMs = 0.5; // 狂暴：1 秒 2 次
      this.bossShootTimer = Math.min(this.bossShootTimer, 0.2); // 立即来一波
    }
    this.bossShootTimer -= dt;
    if (this.bossShootTimer <= 0) {
      this.bossShootTimer = this.bossShootMs;
      const n = rage ? 8 : 1 + Math.floor(Math.random() * 8); // 狂暴固定 8 颗，否则随机 1~8 颗
      for (let k = 0; k < n; k++) this.spawnBossBullet(n);
    }

    // 玩家子弹移动 + 命中 Boss
    const pbRemain = [];
    for (const b of this.playerBullets) {
      b.y -= b.speed * dt;
      if (hitCircle(b.x, b.y, this.bossX, BOSS_Y, BOSS_R)) {
        this.hp--;
        sfx.count();
        fb.burst(b.x, b.y, '#ffd166', 4, 150);
        if (this.hp <= 0) {
          this.succeed(true);
          return;
        }
      } else if (b.y > 0) {
        pbRemain.push(b);
      }
    }
    this.playerBullets = pbRemain;

    // Boss 子弹移动 + 命中柴犬
    const bbRemain = [];
    for (const b of this.bossBullets) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      const off =
        b.y > 1180 ||
        b.y < -60 ||
        b.x < -50 ||
        b.x > 800;
      if (off) {
        // 出屏消失
      } else if (this.invuln <= 0 && hitCircle(b.x, b.y, this.player.x, PLAYER_Y, PLAYER_HIT_R)) {
        this.wrong(); // 被毒蘑菇击中：扣生命 + 震动反馈
        this.invuln = 0.8; // 无敌帧
      } else {
        bbRemain.push(b);
      }
    }
    this.bossBullets = bbRemain;
    if (this.invuln > 0) this.invuln -= dt;
  }

  // 发射一颗毒蘑菇：n=1 精确瞄准柴犬；n>1 在瞄准方向 ± 扇形内随机
  spawnBossBullet(n) {
    const dx = this.player.x - this.bossX;
    const dy = PLAYER_Y - BOSS_Y;
    const base = Math.atan2(dy, dx);
    const ang = n <= 1 ? base + (Math.random() - 0.5) * 0.22 : base + (Math.random() - 0.5) * 1.1;
    const speed = 250 + Math.random() * 90;
    this.bossBullets.push({
      x: this.bossX,
      y: BOSS_Y + 45,
      vx: Math.cos(ang) * speed,
      vy: Math.sin(ang) * speed,
    });
  }

  pointerMove(x) {
    if (this.done) return;
    this.player.x = Math.max(58, Math.min(692, x));
  }

  pointerDown() {
    // 跟随移动，按下不处理（拖动手感由 pointerMove 提供）
  }

  pointerUp() { }

  successSfx() {
    return 'bossClear';
  }

  feedbackPos() {
    return { x: this.player.x, y: PLAYER_Y - 60 };
  }

  // Boss 血条：130 格小格子
  renderBossHP(ctx) {
    const total = BOSS_HP;
    const gW = 4;
    const gap = 1;
    const h = 15;
    const totalW = total * (gW + gap) - gap;
    const x0 = 375 - totalW / 2;
    const y0 = 150;
    for (let i = 0; i < total; i++) {
      rect(ctx, x0 + i * (gW + gap), y0, gW, h, i < this.hp ? '#f4a261' : '#3a3a5c', 1);
    }
    // 血量数字
    text(ctx, `${this.hp}/${total}`, 375, y0 + h + 24, 26, '#f4a261');
  }

  render(ctx, t) {
    const ev = this.event || {};
    const bossImg = ev.bossImage || 'face_angry';
    const bulletImg = ev.bulletImage || 'mushroom';
    // 战场背景：暗色山谷
    rect(ctx, 0, 300, 750, 800, 'rgba(0,0,0,0.18)', 0);
    // 顶部 Boss 血条
    this.renderBossHP(ctx);
    // Boss 大头像（左右晃动 + 生气脸）
    const flash = this.invuln > 0 && Math.floor(t * 18) % 2 === 0;
    drawAnimalImage(ctx, this.bossX, BOSS_Y, BOSS_R, bossImg);
    // Boss 光圈
    circle(ctx, this.bossX, BOSS_Y, BOSS_R + 14, null, 'rgba(244,162,97,0.5)');
    // 玩家小柴犬（被击中时闪烁）
    ctx.save();
    ctx.globalAlpha = flash ? 0.4 : 1;
    drawAnimal(ctx, this.player.x, PLAYER_Y, PLAYER_R, 'dog', '#ffd166');
    // 命中判定点：约狗的三分之一大小，被击中只看这个点
    circle(ctx, this.player.x, PLAYER_Y, PLAYER_HIT_R, 'rgba(255,255,255,0.25)');
    circle(ctx, this.player.x, PLAYER_Y, PLAYER_HIT_R, null, 'rgba(239,71,111,0.9)');
    ctx.restore();
    // 玩家子弹
    for (const b of this.playerBullets) {
      circle(ctx, b.x, b.y, 9, '#ffd166');
      circle(ctx, b.x, b.y, 4, '#ffffff');
    }
    // Boss 毒蘑菇子弹（画在最上层：穿过狗头时也能看清是否落在判定点里）
    for (const b of this.bossBullets) {
      drawAnimalImage(ctx, b.x, b.y, 24, bulletImg);
    }
    // 提示
    if (this.phase === 'hint' && this.showHint) {
      hintBanner(ctx, 375, 240, '拖动柴犬躲毒蘑菇，自动开炮打 Boss！', iconPlane, this.phaseTime, '#f4a261');
    }
  }
}
