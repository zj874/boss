// Boss 俯视飙车：俯视角小车，路上左右躲避猫猫狗狗等小动物，
// 收集路上出现的油箱加满油（13 次）过关；每次加油速度会略微增加。
// 操作：按住屏幕左右拖动小车（只动 x，固定在下部）
import { Challenge } from './Challenge.js';
import { hitCircle, rand } from '../core/geom.js';
import { circle, rect, text } from '../render/draw.js';
import { drawAnimal, drawAnimalImage } from '../render/animal.js';
import { hintBanner, iconDrag } from '../render/hint.js';
import { sfx } from '../audio/sfx.js';
import { fb } from '../render/feedback.js';

const MOTO_Y = 1120; // 小车固定高度
const MOTO_R = 50; // 小车碰撞半径（俯视小车，拇指大小）
const BASE_SPEED = 400; // 基础下移速度（px/s）
const SPEED_STEP = 0.08; // 每次加油速度 +8%
const ANIMALS = ['cat', 'dog', 'husky', 'rabbit', 'bear', 'pig', 'frog'];

export class BossMotoChallenge extends Challenge {
  constructor(cfg) {
    super(cfg);
    this.target = cfg.targets || 13; // 加满 13 次油过关
    this.count = 0;
    this.speed = BASE_SPEED;
    this.motoX = 375;
    this.obstacles = []; // 路上的小动物
    this.fuels = []; // 油箱
    this.spawnT = 0.5;
    this.fuelT = 1.0;
    this.invuln = 0; // 撞小动物后的无敌帧
  }

  update(dt) {
    super.update(dt);
    if (this.done || this.phase !== 'active') return;

    // 生成小动物
    this.spawnT -= dt;
    if (this.spawnT <= 0) {
      this.obstacles.push({
        x: rand(120, 630),
        y: -70,
        r: 56, // 首页徽章大小
        animal: ANIMALS[Math.floor(Math.random() * ANIMALS.length)],
        fill: ['#ffd166', '#06d6a0', '#ef476f', '#f4a261', '#a78bfa'][Math.floor(Math.random() * 5)],
        spd: 0.7 + Math.random() * 0.8, // 下落速度随机倍率（快慢不一）
        wob: rand(-0.5, 0.5),
      });
      this.spawnT = rand(0.55, 1.0);
    }
    // 生成油箱（保持 1~2 个在场）
    this.fuelT -= dt;
    if (this.fuelT <= 0) {
      if (this.fuels.length < 2) {
        this.fuels.push({ x: rand(130, 620), y: -60, r: 34, wob: rand(-0.6, 0.6) });
      }
      this.fuelT = rand(1.3, 2.2);
    }

    // 下移（速度随加油递增；小动物另有各自随机倍率，快慢不一）
    for (const o of this.obstacles) o.y += this.speed * (o.spd || 1) * dt;
    for (const f of this.fuels) f.y += this.speed * dt;
    this.obstacles = this.obstacles.filter((o) => o.y < 1400);
    this.fuels = this.fuels.filter((f) => f.y < 1400);

    // 撞小动物 → 扣命（无敌帧防连续扣命）
    if (this.invuln > 0) this.invuln -= dt;
    const obRemain = [];
    for (const o of this.obstacles) {
      if (this.invuln <= 0 && hitCircle(o.x, o.y, this.motoX, MOTO_Y, o.r + MOTO_R * 0.6)) {
        this.invuln = 0.9;
        this.wrong(); // 撞小动物：失误扣命
      } else {
        obRemain.push(o);
      }
    }
    this.obstacles = obRemain;

    // 收集油箱 → 加油，速度略微增加
    const fuRemain = [];
    for (const f of this.fuels) {
      if (hitCircle(f.x, f.y, this.motoX, MOTO_Y, f.r + MOTO_R * 0.6)) {
        this.addFuel();
      } else {
        fuRemain.push(f);
      }
    }
    this.fuels = fuRemain;
  }

  addFuel() {
    this.count++;
    this.speed *= 1 + SPEED_STEP; // 每次加油速度 +6%
    sfx.coin();
    fb.burst(this.motoX, MOTO_Y - 90, '#f4a261', 10, 240);
    fb.floatText(this.motoX, MOTO_Y - 150, `⛽ +1 (${this.count}/${this.target})`, '#f4a261', 32);
    if (this.count >= this.target) this.succeed(true);
  }

  pointerMove(x) {
    if (this.done) return;
    this.motoX = Math.max(95, Math.min(655, x));
  }

  pointerDown() {
    // 跟随移动，按下不处理（拖动手感由 pointerMove 提供）
  }

  pointerUp() { }

  successSfx() {
    return 'bossClear';
  }

  feedbackPos() {
    return { x: this.motoX, y: MOTO_Y };
  }

  render(ctx, t) {
    this.renderRoad(ctx, t);
    // 小动物（首页同款圆形徽章样式：彩色圆底 + 白边 + 头像）
    for (const o of this.obstacles) {
      const wob = Math.sin(t * 6 + o.wob * 10) * 0.15;
      drawAnimal(ctx, o.x, o.y + wob * 20, o.r, o.animal, o.fill);
    }
    // 油箱
    for (const f of this.fuels) {
      const bob = Math.sin(t * 5 + f.wob * 10) * 6;
      drawAnimalImage(ctx, f.x, f.y + bob, f.r * 2, 'fuel');
    }
    // 俯视小车
    this.renderMoto(ctx, t);
    // 加油进度
    text(ctx, `⛽ 加油 ${this.count}/${this.target}`, 375, 175, 30, '#ffffff');
    if (this.phase === 'hint' && this.showHint) {
      hintBanner(ctx, 375, 240, '左右躲避小动物，收集油箱！', iconDrag, this.phaseTime, '#f4a261');
    }
  }

  // —— 越肩视角道路：草地 + 马路 + 滚动车道线 ——
  renderRoad(ctx, t) {
    // 草地
    rect(ctx, 0, 0, 750, 1334, '#3e7a4c');
    // 道路
    rect(ctx, 56, 0, 638, 1334, '#4b4b5c');
    // 路缘
    rect(ctx, 56, 0, 14, 1334, '#d8d8e2');
    rect(ctx, 680, 0, 14, 1334, '#d8d8e2');
    // 车道线滚动（模拟前进）
    const off = (t * this.speed * 0.9) % 140;
    ctx.fillStyle = '#e9c44d';
    for (let y = -140 + off; y < 1334; y += 140) {
      ctx.fillRect(369, y, 12, 64);
    }
  }

  // —— 俯视小车（亮黄车身 + 轮胎 + 车灯，拇指大小），随左右倾斜 ——
  renderMoto(ctx, t) {
    const x = this.motoX;
    const lean = ((x - 375) / 375) * 0.3;
    // 地面阴影
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.beginPath();
    ctx.ellipse(x, MOTO_Y + 28, 60, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(x, MOTO_Y);
    ctx.rotate(lean);
    // 四个轮胎（俯视可见，凸出车身）
    circle(ctx, -36, -22, 13, '#17172a');
    circle(ctx, 36, -22, 13, '#17172a');
    circle(ctx, -36, 22, 13, '#17172a');
    circle(ctx, 36, 22, 13, '#17172a');
    // 车身（亮黄，圆润）
    rect(ctx, -38, -28, 76, 56, '#ffd166', 18);
    // 挡风玻璃（前）
    rect(ctx, -28, -22, 56, 18, '#1f3a5f', 9);
    // 后窗
    rect(ctx, -28, 4, 56, 12, '#23233a', 6);
    // 前车灯
    circle(ctx, -18, -26, 6, '#fff3b0');
    circle(ctx, 18, -26, 6, '#fff3b0');
    // 后尾灯
    circle(ctx, -18, 26, 5, '#ef476f');
    circle(ctx, 18, 26, 5, '#ef476f');
    // 后视镜
    circle(ctx, -36, -14, 5, '#3d3d5c');
    circle(ctx, 36, -14, 5, '#3d3d5c');
    ctx.restore();
  }
}
