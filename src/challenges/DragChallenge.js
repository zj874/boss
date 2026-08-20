// 拖拽：把小动物拖进指定圆圈内松手
// 事件大场景：desk 办公桌咖啡 / catnest 猫窝毛线球 / captcha 滑块验证码
import { Challenge } from './Challenge.js';
import { hitCircle, hitRect, rand } from '../core/geom.js';
import { circle, rect, text, roundedRectPath } from '../render/draw.js';
import { drawAnimal, drawAnimalImage, randomAnimal } from '../render/animal.js';
import { hintBanner, iconDrag } from '../render/hint.js';
import { sfx } from '../audio/sfx.js';

export class DragChallenge extends Challenge {
  constructor(cfg) {
    super(cfg);
    this.size = cfg.size || 90;
    this.scene = (this.event && this.event.scene) || null;
    this.captcha = this.scene === 'captcha';
    this.animal = randomAnimal();
    if (this.captcha) {
      // 滑块验证码：照片位置随机 + 缺口位置随机 + 碎片起始位置随机
      this.imgW = 560;
      this.imgH = 420;
      this.imgX = rand(310, 440); // 照片水平位置随机
      this.imgY = rand(540, 760); // 照片垂直位置随机
      this.slotW = 130;
      this.slotX = rand(this.imgX - this.imgW / 2 + 150, this.imgX + this.imgW / 2 - 150); // 缺口水平随机（照片内）
      this.slotY = rand(this.imgY - 60, this.imgY + 100); // 缺口垂直随机（照片内）
      this.startX = rand(60, 160); // 碎片起始位置随机（左侧）
      this.piece = { x: this.startX, y: this.slotY, w: this.slotW, h: this.slotW };
      this.stay = 0; // 停在缺口内的累计秒数
      this.tol = this.slotW * 0.1; // 重合度 ≥90% 的容差（偏移 ≤ 碎片宽 10%）
      this.dragging = false;
      this.offset = { x: 0, y: 0 };
    } else {
      this.zone = { x: 560, y: 430, r: 120 };
      this.start = this.randomStart();
      this.dragging = false;
      this.offset = { x: 0, y: 0 };
    }
  }

  // 滑块验证码：碎片在缺口容差内停住累计 1 秒 → 校验过关
  update(dt) {
    super.update(dt);
    if (this.done) return;
    if (this.captcha && this.phase === 'active') {
      if (Math.abs(this.piece.x - this.slotX) <= this.tol) {
        this.stay += dt;
        if (this.stay >= 1.0) this.succeed(true);
      } else {
        this.stay = 0;
      }
    }
  }

  // 拖拽起点随机（避开目标区，保证有拖动距离）
  randomStart() {
    const z = this.zone;
    const minDist = z.r + this.size * 0.7 + 40;
    let x = 170, y = 900, guard = 0;
    do {
      x = rand(110, 640);
      y = rand(520, 980);
      guard++;
    } while (Math.hypot(x - z.x, y - z.y) < minDist && guard < 100);
    return { x, y };
  }

  pointerDown(x, y) {
    if (this.done) return; // 提示阶段即可拖拽
    if (this.captcha) {
      // 按住碎片开始水平拖动
      if (hitRect(x, y, this.piece.x - this.piece.w / 2, this.piece.y - this.piece.h / 2, this.piece.w, this.piece.h)) {
        this.dragging = true;
        this.offset = { x: x - this.piece.x, y: 0 };
      }
      return;
    }
    if (hitCircle(x, y, this.start.x, this.start.y, this.size * 0.65)) {
      this.dragging = true;
      this.offset = { x: x - this.start.x, y: y - this.start.y };
    } else {
      this.wrong();
    }
  }

  pointerMove(x, y) {
    if (this.captcha) {
      if (!this.dragging) return;
      this.piece.x = Math.max(80, Math.min(670, x - this.offset.x));
      if (Math.abs(this.piece.x - this.slotX) > this.tol) this.stay = 0; // 移出容差重置停留
      return;
    }
    if (!this.dragging) return;
    const nx = Math.max(80, Math.min(670, x - this.offset.x));
    const ny = Math.max(220, Math.min(1100, y - this.offset.y));
    const moved = Math.hypot(nx - this.start.x, ny - this.start.y);
    this.start.x = nx;
    this.start.y = ny;
    if (moved > 14) sfx.drag(); // 跟手轻音（节流：移动够多才响，避免糊成一片）
  }

  pointerUp(x, y) {
    if (this.captcha) {
      if (!this.dragging) return;
      this.dragging = false;
      // 松手未对准缺口 → 回弹重试
      if (Math.abs(this.piece.x - this.slotX) > this.tol) {
        this.stay = 0;
        this.piece.x = this.startX;
        this.wrong();
      }
      return;
    }
    if (!this.dragging) return;
    this.dragging = false;
    if (hitCircle(x, y, this.zone.x, this.zone.y, this.zone.r * 1.25)) {
      this.succeed(true);
    } else {
      this.wrong();
      this.start = { x: 170, y: 900 };
    }
  }

  // 拖放成功用清脆音效；反馈落在目标位置
  successSfx() {
    return 'drop';
  }

  feedbackPos() {
    if (this.captcha) return { x: this.piece.x, y: this.piece.y };
    return { x: this.start.x, y: this.start.y };
  }

  render(ctx, t) {
    if (this.scene === 'desk') { this.renderDesk(ctx, t); return; }
    if (this.scene === 'catnest') { this.renderCatNest(ctx, t); return; }
    if (this.scene === 'captcha') { this.renderCaptcha(ctx, t); return; }
    // 目标区
    circle(ctx, this.zone.x, this.zone.y, this.zone.r, 'rgba(255,255,255,0.08)');
    circle(ctx, this.zone.x, this.zone.y, this.zone.r, null, 'rgba(255,255,255,0.55)');
    const pulse = this.phase === 'hint' ? 1 + 0.08 * Math.sin(t * 8) : 1;
    circle(ctx, this.zone.x, this.zone.y, this.zone.r * pulse, null, 'rgba(6,214,160,0.8)');
    text(ctx, '拖到这', this.zone.x, this.zone.y + this.zone.r + 34, 28, '#9aa0b5');
    // 可拖动目标（事件可换形象）
    const imgKey = (this.event && this.event.image) || this.animal;
    drawAnimal(ctx, this.start.x, this.start.y, this.size * 0.5, imgKey, '#ffd166');
    if (this.phase === 'hint' && this.showHint) {
      hintBanner(ctx, 375, 240, this.bannerTitle('拖拽'), iconDrag, this.phaseTime);
    }
  }

  // —— 办公桌：咖啡快洒了，拖回杯垫 ——
  renderDesk(ctx, t) {
    // 办公桌桌面
    rect(ctx, 20, 250, 710, 720, '#c8a06a', 16);
    rect(ctx, 20, 235, 710, 26, '#b08a52', 10);
    // 显示器
    rect(ctx, 90, 330, 300, 210, '#1e2740', 10);
    rect(ctx, 112, 352, 256, 166, '#3f7dd6', 6);
    rect(ctx, 220, 540, 40, 62, '#5a5f6b', 8);
    rect(ctx, 170, 602, 140, 16, '#5a5f6b', 8);
    // 键盘
    rect(ctx, 90, 650, 300, 80, '#2c2f35', 10);
    for (let i = 0; i < 12; i++) {
      const kx = 112 + (i % 6) * 45;
      const ky = 668 + Math.floor(i / 6) * 38;
      rect(ctx, kx, ky, 30, 24, '#4a4f57', 4);
    }
    // 文件堆
    rect(ctx, 430, 620, 130, 160, '#e8ecf5', 6);
    rect(ctx, 442, 640, 106, 9, '#c9d4e0', 3);
    rect(ctx, 442, 662, 106, 9, '#c9d4e0', 3);
    rect(ctx, 442, 684, 106, 9, '#c9d4e0', 3);
    // 杯垫（目标区）
    const z = this.zone;
    circle(ctx, z.x, z.y, z.r * 0.9, '#8a6a4f');
    circle(ctx, z.x, z.y, z.r * 0.9, null, 'rgba(255,255,255,0.6)');
    circle(ctx, z.x, z.y, z.r * 0.55, null, 'rgba(255,255,255,0.35)');
    text(ctx, '杯垫', z.x, z.y + 8, 26, '#5a4632');
    // 咖啡杯（快洒了，微微晃动）
    const imgKey = (this.event && this.event.image) || this.animal;
    const s = this.start;
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(Math.sin(t * 10) * 0.12);
    ctx.translate(-s.x, -s.y);
    drawAnimal(ctx, s.x, s.y, this.size * 0.55, imgKey, '#ffd166');
    ctx.restore();
    // 桌沿滴落的咖啡
    if (Math.abs(Math.sin(t * 4)) > 0.5) {
      circle(ctx, s.x - 40, s.y + 62, 6, '#6f4e37');
      circle(ctx, s.x - 18, s.y + 74, 4, '#6f4e37');
    }
    if (this.phase === 'hint' && this.showHint) {
      hintBanner(ctx, 375, 240, '咖啡要洒了，拖回杯垫！', iconDrag, this.phaseTime, '#f4a261');
    }
  }

  // —— 猫窝：猫猫眼巴巴，把毛线球拖进窝 ——
  renderCatNest(ctx, t) {
    // 木地板
    for (let i = 0; i < 6; i++) {
      rect(ctx, 0, 280 + i * 160, 750, 128, i % 2 ? '#c9a06a' : '#bf9660', 0);
    }
    // 猫窝（目标区）
    const z = this.zone;
    roundedRectPath(ctx, z.x - z.r * 1.15, z.y - z.r * 0.42, z.r * 2.3, z.r * 1.28, 40);
    ctx.fillStyle = '#b0764a';
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.15)';
    ctx.lineWidth = 4;
    ctx.stroke();
    circle(ctx, z.x, z.y + 12, z.r * 0.82, '#f2b8c6');
    circle(ctx, z.x, z.y + 12, z.r * 0.82, null, 'rgba(255,255,255,0.5)');
    text(ctx, '猫窝', z.x, z.y - z.r * 0.95, 28, '#8a6a4f');
    // 眼巴巴看着的猫猫
    drawAnimal(ctx, 130, 300, 56, 'cat', '#ffd166');
    text(ctx, '🥺', 205, 285, 34, '#ffffff');
    // 毛线球（可拖动）
    const imgKey = (this.event && this.event.image) || this.animal;
    drawAnimal(ctx, this.start.x, this.start.y, this.size * 0.5, imgKey, '#ffd166');
    if (this.phase === 'hint' && this.showHint) {
      hintBanner(ctx, 375, 240, '帮猫把毛线球拖进窝！', iconDrag, this.phaseTime, '#f4a261');
    }
  }

  // —— 滑块验证码：把碎片从左往右拖进抠空缺口，停住 1 秒（重合度 ≥90%）过关 ——
  renderCaptcha(ctx, t) {
    const cx = this.imgX, cy = this.imgY;
    // 背景图片卡片（验证码图片）
    rect(ctx, cx - this.imgW / 2, cy - this.imgH / 2, this.imgW, this.imgH, '#e9edf5', 18);
    rect(ctx, cx - this.imgW / 2 + 22, cy - this.imgH / 2 + 22, this.imgW - 44, this.imgH - 44, '#dbe3f0', 12);
    // 顶部提示条
    rect(ctx, cx - 190, cy - this.imgH / 2 + 44, 380, 58, '#ffd166', 29);
    text(ctx, '按住碎片，拖到红色缺口处', cx, cy - this.imgH / 2 + 74, 22, '#7a4b00');
    // 图片里的装饰（老板 + 小动物）
    drawAnimalImage(ctx, cx - 150, cy + 40, 62, 'face_angry');
    drawAnimalImage(ctx, cx + 150, cy - 30, 52, 'cat');
    drawAnimalImage(ctx, cx + 40, cy + 90, 40, 'dog');
    drawAnimalImage(ctx, cx - 60, cy - 90, 36, 'frog');
    // 抠空缺口：红色虚线框
    const sx = this.slotX, sy = this.slotY;
    ctx.strokeStyle = '#ef476f';
    ctx.lineWidth = 4;
    ctx.setLineDash([10, 8]);
    ctx.strokeRect(sx - this.slotW / 2, sy - this.slotW / 2, this.slotW, this.slotW);
    ctx.setLineDash([]);
    text(ctx, '缺口', sx, sy + this.slotW / 2 + 26, 20, '#b3546b');
    // 碎片（内容 = 老板头像局部，可水平拖动）
    const px = this.piece.x, pw = this.piece.w;
    const wob = this.dragging ? Math.sin(t * 20) * 2 : 0;
    rect(ctx, px - pw / 2, sy - pw / 2 + wob, pw, pw, '#ffffff', 10);
    ctx.strokeStyle = '#b7c2d8';
    ctx.lineWidth = 3;
    ctx.strokeRect(px - pw / 2, sy - pw / 2 + wob, pw, pw);
    drawAnimalImage(ctx, px, sy + wob, pw * 0.44, 'face_angry');
    // 拖动柄
    rect(ctx, px - 32, sy + pw / 2 - 18 + wob, 64, 22, '#3d7dd6', 11);
    text(ctx, '⇔', px, sy + pw / 2 - 7 + wob, 18, '#ffffff');
    // 停留校验进度条
    const ratio = Math.min(1, this.stay / 1.0);
    if (ratio > 0) {
      rect(ctx, cx - 100, cy + this.imgH / 2 - 52, 200, 12, '#2a2a44', 6);
      rect(ctx, cx - 100, cy + this.imgH / 2 - 52, 200 * ratio, 12, '#06d6a0', 6);
      text(ctx, `校验中 ${Math.round(ratio * 100)}%`, cx, cy + this.imgH / 2 - 68, 20, '#06d6a0');
    }
    if (this.phase === 'hint' && this.showHint) {
      hintBanner(ctx, 375, 240, this.bannerTitle('拖碎片进缺口，停住 1 秒'), iconDrag, this.phaseTime, '#f4a261');
    }
  }
}
