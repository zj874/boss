// 连点数次：快速连点目标，填满进度环
import { Challenge } from './Challenge.js';
import { hitCircle, rand } from '../core/geom.js';
import { circle, text, rect, heart } from '../render/draw.js';
import { drawAnimal, drawAnimalImage, randomAnimal } from '../render/animal.js';
import { hintBanner, iconTapN } from '../render/hint.js';
import { sfx } from '../audio/sfx.js';
import { fb } from '../render/feedback.js';

export class TapNTimesChallenge extends Challenge {
  constructor(cfg) {
    super(cfg);
    this.times = cfg.times || 6;
    this.count = 0;
    this.bounce = 0;
    this.size = cfg.size || 100;
    // 大场景：拍拍猫屁股 / 蹲马桶 / 老板朋友圈 / 老板直播
    this.toilet = !!(this.event && this.event.scene === 'toilet');
    this.moments = !!(this.event && this.event.scene === 'moments');
    this.live = !!(this.event && this.event.scene === 'live');
    this.big = !!(this.event && (this.event.bigCat || this.toilet || this.moments));
    if (this.big) {
      if (this.moments) {
        this.setupMoments();
      } else if (this.toilet) {
        // 蹲马桶：命中区覆盖整个人+马桶可见范围，避免点腿/马桶误判 -1s
        this.hitX = 375;
        this.hitY = 850;
        this.hitR = 330;
        this.bodyY = 900;
        this.faceY = 640;
        this.faceR = 90;
        this.textY = 430;
      } else {
        // 拍猫屁股：命中区覆盖猫脸+猫身体整个可见范围
        this.hitX = 375;
        this.hitY = 690;
        this.hitR = 370;
        this.bodyY = 820;
        this.faceY = 420;
        this.faceR = 88;
      }
    } else if (this.live) {
      // 老板直播：右下角大拇指点赞按钮
      this.hitX = 600;
      this.hitY = 960;
      this.hitR = 95;
    } else {
      this.x = cfg.x !== undefined ? cfg.x : rand(220, 530);
      this.y = cfg.y !== undefined ? cfg.y : rand(560, 760);
    }
    this.animal = randomAnimal();
  }

  // 朋友圈列表场景：点中列表里老板的心才成功
  setupMoments() {
    const names = ['小李', '同事小王', '前台小姐姐', '隔壁老张'];
    const contents = ['今天的夕阳真好看', '分享一首新歌', '新来的猫猫好可爱', '深夜放毒，别馋我'];
    const avatars = ['face_neutral', 'face_happy', 'face_neutral', 'face_happy'];
    // 好人老板：只发福利，不加班
    const bossContents = [
      '今天请大家喝奶茶！',
      '天气不错，全体提前下班！',
      '给大家发了大红包',
      '夏休倒计时，一起嗨！',
      '项目干完了，今晚聚餐！',
    ];
    const bossIdx = Math.floor(Math.random() * 4);
    const bossContent = bossContents[Math.floor(Math.random() * bossContents.length)];
    const rows = [];
    for (let i = 0; i < 4; i++) {
      const y = 470 + i * 175;
      if (i === bossIdx) {
        rows.push({ y, avatar: 'face_angry', name: '老板', content: bossContent, isBoss: true });
      } else {
        rows.push({ y, avatar: avatars[i], name: names[i], content: contents[i], isBoss: false });
      }
    }
    this.rows = rows;
    this.bossRow = rows[bossIdx];
    this.hitX = 620;
    this.hitY = this.bossRow.y;
    this.hitR = 62; // 老板的点赞心（手指大小命中区）
  }

  update(dt) {
    super.update(dt);
    if (this.bounce > 0) this.bounce = Math.max(0, this.bounce - dt * 4);
  }

  pointerDown(x, y) {
    if (this.done) return; // 提示阶段即可点击
    if (this.moments) {
      // 点中老板的心 = 点赞；点到别人的心 = 失误；点空白不惩罚
      if (hitCircle(x, y, this.hitX, this.hitY, this.hitR)) {
        this.count++;
        this.refreshWindow(); // 连点中持续刷新窗口：停顿太久才 miss
        this.bounce = 0.15;
        sfx.count();
        fb.burst(620, this.bossRow.y, '#06d6a0', 5, 170);
        if (this.count >= this.times) this.succeed(true);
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
    if (this.live) {
      // 直播点赞：点中右下角大拇指 +1，点空白不惩罚
      if (hitCircle(x, y, this.hitX, this.hitY, this.hitR)) {
        this.count++;
        this.refreshWindow(); // 连点中持续刷新窗口：停顿太久才 miss
        this.bounce = 0.15;
        sfx.count();
        fb.burst(this.hitX, this.hitY - 20, '#ffd166', 6, 180);
        if (this.count >= this.times) this.succeed(true);
      }
      return;
    }
    const hx = this.big ? this.hitX : this.x;
    const hy = this.big ? this.hitY : this.y;
    const hr = this.big ? this.hitR : this.size * 0.7;
    if (hitCircle(x, y, hx, hy, hr)) {
      this.count++;
      this.refreshWindow(); // 连点中持续刷新窗口：停顿太久才 miss
      if (this.big) this.bounce = 0.14; // 拍一下猫猫跳一下
      sfx.count();
      fb.burst(hx, hy, '#06d6a0', 5, 170);
      if (this.count >= this.times) this.succeed(true);
    } else {
      this.wrong();
    }
  }

  // 连点完成用清脆音效；反馈落在目标上
  successSfx() {
    return 'count';
  }

  feedbackPos() {
    if (this.big || this.live) return { x: this.hitX, y: this.hitY };
    return { x: this.x, y: this.y };
  }

  // 事件表情进度（憋→用力→爽）
  faceForProgress() {
    if (this.event && this.event.faces && this.event.faces.length) {
      const ratio = this.count / this.times;
      const idx = ratio < 0.34 ? 0 : ratio < 0.67 ? 1 : this.event.faces.length - 1;
      return this.event.faces[Math.min(idx, this.event.faces.length - 1)];
    }
    return null;
  }

  render(ctx, t) {
    if (this.big) {
      if (this.moments) this.renderMoments(ctx, t);
      else if (this.toilet) this.renderToilet(ctx, t);
      else this.renderBigCat(ctx, t);
      return;
    }
    if (this.live) { this.renderLive(ctx, t); return; }
    const pulse = this.phase === 'hint' ? 1 + 0.1 * Math.sin(t * 9) : 1;
    const face = this.faceForProgress();
    const mainKey = face || (this.event && this.event.image) || this.animal;
    drawAnimal(ctx, this.x, this.y, this.size * 0.5 * pulse, mainKey, '#ffd166');
    // 事件伴随图标（如便便）画在左上方
    if (face && this.event && this.event.image) {
      drawAnimal(ctx, this.x - this.size * 0.8, this.y - this.size * 0.5, this.size * 0.22, this.event.image, '#3a3a5c');
    }
    // 进度环
    const ratio = this.count / this.times;
    circle(ctx, this.x, this.y, this.size * 0.5 + 20, null, '#2a2a44');
    ctx.strokeStyle = '#06d6a0';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size * 0.5 + 20, -Math.PI / 2, -Math.PI / 2 + ratio * Math.PI * 2);
    ctx.stroke();
    // 进度文案放目标下方，避免挡住表情
    text(ctx, this.progressText(this.count, this.times), this.x, this.y + this.size * 0.5 + 30, 28, '#ffffff');
    if (this.phase === 'hint' && this.showHint) {
      hintBanner(ctx, 375, 240, this.bannerTitle('连点！'), iconTapN, this.phaseTime);
    }
  }

  // 大橘猫场景：屁股朝玩家，猫猫回头看，表情随满意度变化
  renderBigCat(ctx, t) {
    const ratio = this.count / this.times;
    const bodyY = this.bodyY - this.bounce * 50; // 拍一下往上跳
    // 地面阴影
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(375, 1010, 230, 36, 0, 0, Math.PI * 2);
    ctx.fill();
    // 大橘猫屁股（朝玩家）
    drawAnimalImage(ctx, 375, bodyY, 210, this.event.image || 'cat_butt');
    // 猫猫回头看的脸（表情随满意度变化）
    const face = this.faceForProgress() || 'face_neutral';
    drawAnimalImage(ctx, 375, this.faceY, this.faceR, face);
    // 满意度进度环（围绕脸）
    circle(ctx, 375, this.faceY, this.faceR + 16, null, '#2a2a44');
    ctx.strokeStyle = '#06d6a0';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(375, this.faceY, this.faceR + 16, -Math.PI / 2, -Math.PI / 2 + ratio * Math.PI * 2);
    ctx.stroke();
    // 满意度文案
    text(ctx, this.progressText(this.count, this.times), 375, 560, 36, '#ffffff');
    if (this.phase === 'hint' && this.showHint) {
      hintBanner(ctx, 375, 240, this.bannerTitle('连点！'), iconTapN, this.phaseTime);
    }
  }

  // 蹲马桶场景：人坐在马桶上，便便被马桶挡住不显示，表情随用力值变化
  renderToilet(ctx, t) {
    const ratio = this.count / this.times;
    const bounce = this.bounce * 40; // 点一下人抖一下
    // 地面阴影
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(375, 1080, 230, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    // 马桶 + 人的身体（便便被马桶挡住，不显示）
    drawAnimalImage(ctx, 375, this.bodyY - bounce, 250, 'poop_scene');
    // 人的脸（憋→用力→爽），跟身体一起上跳保持连接
    const face = this.faceForProgress() || 'face_strain';
    drawAnimalImage(ctx, 375, this.faceY - bounce, this.faceR, face);
    // 用力值进度环（围绕脸）
    circle(ctx, 375, this.faceY - bounce, this.faceR + 16, null, '#2a2a44');
    ctx.strokeStyle = '#06d6a0';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(375, this.faceY - bounce, this.faceR + 16, -Math.PI / 2, -Math.PI / 2 + ratio * Math.PI * 2);
    ctx.stroke();
    // 用力值文案
    text(ctx, this.progressText(this.count, this.times), 375, this.textY, 34, '#ffffff');
    if (this.phase === 'hint' && this.showHint) {
      hintBanner(ctx, 375, 240, this.bannerTitle('连点！'), iconTapN, this.phaseTime);
    }
  }

  // 老板直播：手机画面，老板在直播，点右下角大拇指点赞
  renderLive(ctx, t) {
    // 手机面板
    rect(ctx, 60, 300, 630, 830, '#1d1d36', 28);
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 2;
    ctx.strokeRect(60, 300, 630, 830);
    // 直播画面（上半）
    rect(ctx, 88, 370, 574, 400, '#23233a', 16);
    // 直播中的老板
    const face = this.faceForProgress() || 'face_angry';
    drawAnimalImage(ctx, 320, 570, 135, face);
    // LIVE 标签
    rect(ctx, 100, 382, 92, 34, '#ef476f', 10);
    text(ctx, 'LIVE', 146, 400, 22, '#ffffff');
    // 标题 + 观看人数
    text(ctx, '老板的直播间', 375, 335, 30, '#ffffff');
    text(ctx, '👀 12.6万 人在看', 375, 840, 22, '#9aa0b5');
    // 点赞数
    text(ctx, this.progressText(this.count, this.times), 375, 905, 30, '#ffffff');
    // 右下角大拇指按钮
    const pop = this.bounce > 0 ? 1 + this.bounce * 1.6 : 1;
    const bx = this.hitX, by = this.hitY;
    circle(ctx, bx, by, this.hitR * 0.72 * pop, '#ffd166');
    circle(ctx, bx, by, this.hitR * 0.72 * pop, null, '#e0a93f');
    ctx.font = `bold ${66 * pop}px "PingFang SC", Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('👍', bx, by + 2 * pop);
    if (this.phase === 'hint' && this.showHint) {
      hintBanner(ctx, 375, 240, this.bannerTitle('狂点赞！'), iconTapN, this.phaseTime);
    }
  }

  // 朋友圈列表：点中列表里老板的心才算点赞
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
      // 头像
      drawAnimalImage(ctx, 110, yy, 30, row.avatar);
      // 名字 / 内容 / 时间（不用颜色区分老板，靠头像+名字「老板」认）
      text(ctx, row.name, 155, yy - 36, 18, '#cfd4e8', 'left');
      text(ctx, row.content, 155, yy - 4, 17, '#9aa0b5', 'left');
      text(ctx, '刚刚', 155, yy + 26, 14, '#6f7690', 'left');
      // 点赞心：手指大小，同色同大小；点中老板的心会弹一下（事后反馈）
      const pop = row.isBoss && this.bounce > 0 ? 1.25 : 1;
      heart(ctx, 620, yy, 46 * pop, '#9aa0b5');
      // 分隔线（最后一条不画）
      if (i < this.rows.length - 1) {
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.fillRect(155, yy + 92, 480, 1);
      }
    }
    // 点赞数进度
    text(ctx, this.progressText(this.count, this.times), 375, 318, 30, '#ffffff');
    if (this.phase === 'hint' && this.showHint) {
      hintBanner(ctx, 375, 240, this.bannerTitle('连点！'), iconTapN, this.phaseTime);
    }
  }
}
