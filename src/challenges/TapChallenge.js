// 基础点按：目标出现，点中它
// 事件大场景：nap 趴桌午睡 / popup 弹窗广告 / mosquito 大蚊子乱飞
import { Challenge } from './Challenge.js';
import { hitCircle, rand } from '../core/geom.js';
import { circle, rect, text, roundedRectPath, heart } from '../render/draw.js';
import { drawAnimal, drawAnimalImage, randomAnimal } from '../render/animal.js';
import { hintBanner, iconTap } from '../render/hint.js';
import { sfx } from '../audio/sfx.js';
import { fb } from '../render/feedback.js';

export class TapChallenge extends Challenge {
  constructor(cfg) {
    super(cfg);
    this.size = cfg.size || 100;
    this.x = cfg.x !== undefined ? cfg.x : rand(150, 600);
    this.y = cfg.y !== undefined ? cfg.y : rand(380, 1000);
    this.animal = randomAnimal();
    this.scene = (this.event && this.event.scene) || null;
    if (this.scene === 'nap') {
      // 趴桌午睡：大头趴在桌沿
      this.x = 375;
      this.y = 730;
      this.size = 250;
    } else if (this.scene === 'popup') {
      // 弹窗广告：右上角 × 会躲
      this.popup = { x: 375, y: 700, w: 470, h: 330 };
      this.size = 56;
    } else if (this.scene === 'mosquito') {
      // 大蚊子满屏乱飞
      this.size = 170;
      this.mosq = { x: 375, y: 650 };
    } else if (this.scene === 'moments') {
      // 朋友圈列表：点中老板那条的赞（只点一次）
      const names = ['小李', '同事小王', '前台小姐姐', '隔壁老张'];
      const contents = ['今天的夕阳真好看', '分享一首新歌', '新来的猫猫好可爱', '深夜放毒，别馋我'];
      const avatars = ['face_neutral', 'face_happy', 'face_neutral', 'face_happy'];
      const bossContents = [
        '今天请大家喝奶茶！',
        '天气不错，全体提前下班！',
        '给大家发了大红包',
        '夏休倒计时，一起嗨！',
        '项目干完了，今晚聚餐！',
      ];
      const bossIdx = Math.floor(Math.random() * 4);
      const rows = [];
      for (let i = 0; i < 4; i++) {
        const y = 470 + i * 175;
        rows.push(
          i === bossIdx
            ? {
              y,
              avatar: 'face_angry',
              name: '老板',
              content: bossContents[Math.floor(Math.random() * bossContents.length)],
              isBoss: true,
            }
            : { y, avatar: avatars[i], name: names[i], content: contents[i], isBoss: false }
        );
      }
      this.rows = rows;
      this.bossRow = rows[bossIdx];
      this.hitX = 620;
      this.hitY = this.bossRow.y;
      this.hitR = 62;
    } else if (this.scene === 'baseball') {
      // 打棒球（倒计时关）：投手随机延迟投球（关卡越靠后投球越早、球越快），
      // 挥棒动画中球棒扫到球才击飞过关，球飞出屏幕底部没被打中则失败
      const baseW = this.windowMs; // 关卡窗口（越小=关卡越靠后=时间越短）
      this.windowMs = 3600000; // 棒球不靠窗口 miss，改由球飞出底部判定失败
      this.windowRemain = 3600000; // 同步窗口余量，避免 active 后提前 miss 重开
      this.ballX = 375;
      this.ballY0 = 200; // 投手位置（远处）
      this.ballBottom = 1380; // 球飞出屏幕底部
      this.ballY = this.ballY0;
      this.ballR = 26;
      this.pitching = false; // 球是否已投出
      // 时间越短投球越早、球越快
      const diff = Math.min(1, baseW / 1500);
      this.pitchDelay = Math.max(0.4, diff * (0.9 + Math.random() * 0.7));
      this.pitchTime = 0;
      this.ballTravel = 0; // 球飞行累计（ms）
      this.ballFlight = Math.max(1200, baseW * 1.4); // 球从远飞到飞出底部
      this.swing = 0; // 挥棒动画进度（1→0）
      this.swinging = false; // 挥棒动画中（不能重复点击）
      this.hitFlying = false; // 球被击飞
      this.hitFly = null;
      this.batCX = 150; // 挥棒中心（左下）
      this.batCY = 1060;
      this.batLen = 300;
      this.batAngle0 = -0.2; // 起始指向右下
      this.batAngle1 = -1.9; // 挥到左上
    }
  }

  update(dt) {
    super.update(dt);
    if (this.scene === 'mosquito' && !this.done) {
      const t = performance.now() / 1000;
      this.mosq.x = 375 + Math.sin(t * 1.3) * 250 + Math.sin(t * 2.7) * 40;
      this.mosq.y = 660 + Math.cos(t * 0.9) * 280 + Math.sin(t * 3.1) * 26;
    }
    if (this.scene === 'baseball' && !this.done && this.phase === 'active') {
      // 投球随机延迟后球才投出
      if (!this.pitching && !this.hitFlying) {
        this.pitchTime += dt;
        if (this.pitchTime >= this.pitchDelay) {
          this.pitching = true;
          this.ballTravel = 0;
        }
      }
      // 球从远处飞来，一路飞向屏幕底部，越近越大
      if (this.pitching && !this.hitFlying) {
        this.ballTravel += dt * 1000;
        const p = Math.min(1, this.ballTravel / this.ballFlight);
        this.ballY = this.ballY0 + (this.ballBottom - this.ballY0) * p;
        this.ballR = 24 + p * 34;
        // 球飞出底部没被打中 → 失败
        if (p >= 1) {
          this.fail();
          return;
        }
      }
      // 击飞后球飞出（带重力）
      if (this.hitFlying && this.hitFly) {
        this.hitFly.x += this.hitFly.vx * dt;
        this.hitFly.y += this.hitFly.vy * dt;
        this.hitFly.vy += 1500 * dt;
        this.ballX = this.hitFly.x;
        this.ballY = this.hitFly.y;
        if (this.hitFly.y > 1334 || this.hitFly.x > 800 || this.hitFly.x < -50) {
          this.succeed(true);
        }
      }
      // 挥棒动画 + 碰撞检测：动画中球棒扫到球 → 击飞
      if (this.swing > 0) {
        this.swing = Math.max(0, this.swing - dt / 0.42);
        const ang = this.batAngle0 + (this.batAngle1 - this.batAngle0) * (1 - this.swing);
        if (!this.hitFlying && this.pitching) {
          const dx = this.ballX - this.batCX;
          const dy = this.ballY - this.batCY;
          const dist = Math.hypot(dx, dy);
          const ballAng = Math.atan2(dy, dx);
          let angDiff = Math.abs(ballAng - ang);
          if (angDiff > Math.PI) angDiff = Math.PI * 2 - angDiff;
          // 球在球棒扫过的范围内且角度吻合 → 碰撞击飞
          if (dist >= this.batLen * 0.22 && dist <= this.batLen + 30 && angDiff < 0.3) {
            this.hitFlying = true;
            this.hitFly = { x: this.ballX, y: this.ballY, vx: 380 + Math.random() * 120, vy: -760 };
            sfx.pop();
            fb.burst(this.ballX, this.ballY, '#ffd166', 10, 240);
          }
        }
        if (this.swing <= 0) this.swinging = false;
      }
    }
  }

  // 弹窗右上角会躲的 ×（随时间左右乱跳）
  closeBtn() {
    const p = this.popup;
    const t = performance.now() / 1000;
    const jig = Math.sin(t * 18) * 9;
    return { x: p.x + p.w / 2 - 30 + jig, y: p.y - p.h / 2 + 30 };
  }

  // 反馈特效出现在目标/点击位置
  feedbackPos() {
    if (this.scene === 'popup') return this.closeBtn();
    if (this.scene === 'mosquito') return { x: this.mosq.x, y: this.mosq.y };
    if (this.scene === 'baseball') return { x: this.ballX, y: this.ballY };
    return { x: this.x, y: this.y };
  }

  pointerDown(x, y) {
    if (this.done) return; // 提示阶段即可点击
    if (this.scene === 'popup') {
      // 只有点中 × 才算关掉广告，点广告本体＝被套路了
      const b = this.closeBtn();
      if (hitCircle(x, y, b.x, b.y, this.size * 0.5)) this.succeed(true);
      else this.wrong();
      return;
    }
    if (this.scene === 'mosquito') {
      // 拍蚊子：判定必须用实时移动的蚊子位置（之前误用固定初始位置，导致怎么点都判空）
      if (hitCircle(x, y, this.mosq.x, this.mosq.y, this.size * 0.7)) this.succeed(true);
      else this.wrong();
      return;
    }
    if (this.scene === 'moments') {
      // 点中老板的心 = 点赞成功（只点一次）；点别人的心 = 失误；点空白不惩罚
      if (hitCircle(x, y, this.hitX, this.hitY, this.hitR)) {
        this.succeed(true);
      } else {
        for (const row of this.rows) {
          if (!row.isBoss && hitCircle(x, y, 620, row.y, 44)) {
            this.wrong();
            break;
          }
        }
      }
      return;
    }
    if (this.scene === 'baseball') {
      // 挥棒（动画中不能重复点击）；命中判定在挥棒动画里做
      if (this.phase !== 'active') return;
      if (this.swinging || this.hitFlying || this.done) return;
      this.swing = 1;
      this.swinging = true;
      return;
    }
    if (hitCircle(x, y, this.x, this.y, this.size * 0.62)) {
      const ratio = 1 - this.windowRemain / this.windowMs;
      this.succeed(ratio <= 0.5);
    } else {
      this.wrong();
    }
  }

  render(ctx, t) {
    if (this.scene === 'nap') { this.renderNap(ctx, t); return; }
    if (this.scene === 'popup') { this.renderPopup(ctx, t); return; }
    if (this.scene === 'mosquito') { this.renderMosquito(ctx, t); return; }
    if (this.scene === 'moments') { this.renderMoments(ctx, t); return; }
    if (this.scene === 'baseball') { this.renderBaseball(ctx, t); return; }
    const pulse = this.phase === 'hint' ? 1 + 0.12 * Math.sin(t * 9) : 1;
    const imgKey = (this.event && this.event.image) || this.animal;
    drawAnimal(ctx, this.x, this.y, this.size * 0.5 * pulse, imgKey, '#ffd166');
    if (this.phase === 'active') {
      circle(ctx, this.x, this.y, this.size * 0.5 + 12, null, 'rgba(255,255,255,0.7)');
    }
    if (this.phase === 'hint' && this.showHint) {
      hintBanner(ctx, 375, 240, this.bannerTitle('点它'), iconTap, this.phaseTime);
    }
  }

  // —— 趴桌午睡：同事打呼冒 Zzz，戳醒他 ——
  renderNap(ctx, t) {
    // 办公桌
    rect(ctx, 30, 900, 690, 300, '#a97b52', 20);
    rect(ctx, 30, 866, 690, 44, '#8f6440', 14);
    // 趴着的同事身体（衬衫）
    roundedRectPath(ctx, 205, 640, 340, 250, 46);
    ctx.fillStyle = '#4a7fb5';
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 4;
    ctx.stroke();
    // 两条胳膊搭在桌上
    roundedRectPath(ctx, 235, 828, 112, 72, 30);
    ctx.fillStyle = '#5d8fc4';
    ctx.fill();
    roundedRectPath(ctx, 403, 828, 112, 72, 30);
    ctx.fillStyle = '#5d8fc4';
    ctx.fill();
    // 脑袋（闭眼打呼）
    drawAnimalImage(ctx, 375, 720, 130, 'sleep_face');
    // Zzz 冒泡
    const zs = [[470, 560, 1], [516, 490, 0.72], [558, 428, 0.5]];
    for (let i = 0; i < zs.length; i++) {
      const [zx, zy, s] = zs[i];
      const bob = Math.sin(t * 3 + i * 1.3) * 7;
      ctx.font = `bold ${56 * s}px "PingFang SC", Arial, sans-serif`;
      ctx.fillStyle = '#a3b8ff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Z', zx, zy + bob);
    }
    if (this.phase === 'hint' && this.showHint) {
      hintBanner(ctx, 375, 240, '同事在打呼，戳醒他！', iconTap, this.phaseTime, '#8aa0ff');
    }
  }

  // —— 弹窗广告：点掉那个会躲的 × ——
  renderPopup(ctx, t) {
    // 电脑桌面
    rect(ctx, 26, 310, 698, 880, '#333e63', 0);
    rect(ctx, 26, 1140, 698, 50, '#1c2440', 0);
    // 桌面图标
    for (let i = 0; i < 6; i++) {
      const ix = 96 + (i % 3) * 130;
      const iy = 390 + Math.floor(i / 3) * 150;
      rect(ctx, ix - 32, iy - 28, 64, 56, 'rgba(255,255,255,0.12)', 10);
      circle(ctx, ix, iy - 8, 15, '#f4a261');
    }
    // 弹窗广告
    const p = this.popup;
    rect(ctx, p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, '#ffffff', 14);
    rect(ctx, p.x - p.w / 2, p.y - p.h / 2, p.w, 54, '#e74c3c', 12);
    text(ctx, '🔥 恭喜你中奖了！', p.x, p.y - p.h / 2 + 40, 30, '#ffffff');
    text(ctx, '您已获得 1 亿红包！', p.x, p.y - 28, 36, '#2c2c2c');
    text(ctx, '点击领取 · 仅剩 1 天', p.x, p.y + 22, 24, '#9aa0b5');
    rect(ctx, p.x - 92, p.y + 62, 184, 68, '#f7c948', 34);
    text(ctx, '立即提现', p.x, p.y + 106, 30, '#7a4b00');
    // 会躲的 ×（右上角）
    const b = this.closeBtn();
    circle(ctx, b.x, b.y, 26, '#ffd9d9');
    circle(ctx, b.x, b.y, 26, null, '#ef476f');
    text(ctx, '×', b.x, b.y + 2, 40, '#e74c3c');
    if (this.phase === 'hint' && this.showHint) {
      hintBanner(ctx, 375, 240, '点掉那个会躲的×！', iconTap, this.phaseTime, '#ef476f');
    }
  }

  // —— 大蚊子满屏乱飞：拍死它 ——
  renderMosquito(ctx, t) {
    // 夜晚房间
    rect(ctx, 26, 300, 698, 880, 'rgba(18,24,46,0.85)', 20);
    // 窗户
    rect(ctx, 60, 400, 220, 220, '#223055', 8);
    rect(ctx, 150, 400, 40, 220, '#1a2542', 0);
    rect(ctx, 60, 490, 220, 40, '#1a2542', 0);
    // 蚊子（翅膀扇动抖动）
    const m = this.mosq;
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.rotate(Math.sin(t * 30) * 0.08);
    ctx.translate(-m.x, -m.y);
    drawAnimalImage(ctx, m.x, m.y, 95, 'mosquito');
    ctx.restore();
    text(ctx, '嗡嗡嗡…', m.x + 10, m.y - 118, 26, '#8fa3c8');
    if (this.phase === 'hint' && this.showHint) {
      hintBanner(ctx, 375, 240, '拍死这只蚊子！', iconTap, this.phaseTime, '#ef476f');
    }
  }

  // —— 朋友圈列表：点中老板那条的赞（只点一次）——
  renderMoments(ctx, t) {
    // 手机面板
    rect(ctx, 70, 340, 610, 770, '#1d1d36', 28);
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 2;
    ctx.strokeRect(70, 340, 610, 770);
    // 顶栏：返回 + 标题 + 相机
    text(ctx, '‹', 100, 372, 34, '#ffffff', 'center');
    text(ctx, '朋友圈', 375, 372, 28, '#ffffff');
    circle(ctx, 642, 372, 16, '#2a2a44');
    text(ctx, '＋', 642, 372, 24, '#ffffff');
    ctx.fillStyle = '#2a2a44';
    ctx.fillRect(100, 400, 550, 2);
    for (let i = 0; i < this.rows.length; i++) {
      const row = this.rows[i];
      const yy = row.y;
      // 头像 / 名字 / 内容 / 时间
      drawAnimalImage(ctx, 110, yy, 30, row.avatar);
      text(ctx, row.name, 155, yy - 36, 18, '#cfd4e8', 'left');
      text(ctx, row.content, 155, yy - 4, 17, '#9aa0b5', 'left');
      text(ctx, '刚刚', 155, yy + 26, 14, '#6f7690', 'left');
      // 点赞心：点中老板的心会弹一下（事后反馈）
      const pop = row.isBoss && this.phase === 'hint' ? 1.2 : 1;
      heart(ctx, 620, yy, 46 * pop, '#9aa0b5');
      // 分隔线（最后一条不画）
      if (i < this.rows.length - 1) {
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.fillRect(155, yy + 92, 480, 1);
      }
    }
    if (this.phase === 'hint' && this.showHint) {
      hintBanner(ctx, 375, 240, '给老板朋友圈点个赞！', iconTap, this.phaseTime, '#f4a261');
    }
  }

  // —— 打棒球：投手随机延迟投球，挥棒（右下往上，中心左下）碰到球击飞过关 ——
  renderBaseball(ctx, t) {
    // 球场草地（避开顶部 HUD 区 y<160，否则盖住倒计时/生命/关卡号）
    rect(ctx, 0, 160, 750, 1174, '#3e7a4c');
    // 本垒区
    circle(ctx, 375, 1010, 150, 'rgba(255,255,255,0.07)');
    circle(ctx, 375, 1010, 100, 'rgba(255,255,255,0.05)');
    // 投手（远处）
    drawAnimal(ctx, 375, 200, 40, 'husky', '#3d7dd6');
    text(ctx, '投手', 375, 262, 20, '#cfd4e8');
    // 投球路径虚线（球一路飞到屏幕底部）
    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 10]);
    ctx.beginPath();
    ctx.moveTo(375, 240);
    ctx.lineTo(375, 1360);
    ctx.stroke();
    ctx.setLineDash([]);
    // 球（未击飞时显示，越近越大）
    if (!this.hitFlying) {
      const b = this.ballY;
      circle(ctx, this.ballX, b, this.ballR, '#ffffff');
      circle(ctx, this.ballX, b, this.ballR, null, '#c9c9d2');
      ctx.strokeStyle = '#d43d3d';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(this.ballX, b, this.ballR * 0.55, -0.5, 1.0);
      ctx.stroke();
    } else {
      // 击飞中的球（向右上飞出）
      circle(ctx, this.ballX, this.ballY, 26, '#ffffff');
      circle(ctx, this.ballX, this.ballY, 26, null, '#c9c9d2');
    }
    // 球棒：中心在左下，从右下往上挥
    const sw = this.swing > 0 ? this.swing : 0;
    const ang = this.batAngle0 + (this.batAngle1 - this.batAngle0) * (1 - sw);
    ctx.save();
    ctx.translate(this.batCX, this.batCY);
    ctx.rotate(ang);
    rect(ctx, 0, -9, this.batLen, 18, '#c88b4a', 9); // 棒身
    rect(ctx, this.batLen - 62, -9, 62, 18, '#8a5a2b', 8); // 手柄
    ctx.restore();
    // 投球前提示
    if (!this.pitching && !this.hitFlying) {
      text(ctx, '投手准备中…', 375, 320, 22, '#cfd4e8');
    }
    if (this.phase === 'hint' && this.showHint) {
      hintBanner(ctx, 375, 240, '等球到跟前，挥棒击中！', iconTap, this.phaseTime, '#f4a261');
    }
  }
}
