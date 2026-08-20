// 小节基类：提示阶段(1~2s) -> 操作阶段(反应窗口)
// 事件回调由关卡层注入：
//   onSuccess(perfect)  成功
//   onWrong()           点错（扣时间，不推进）
//   onMiss()            窗口耗尽（漏点不扣时间，重开当前小节）
// 手感反馈：成功/失误自动播放音效 + 粒子/震动（子类可覆写 successSfx / feedbackPos）
import { sfx, vibrate } from '../audio/sfx.js';
import { fb } from '../render/feedback.js';

export class Challenge {
  constructor(cfg) {
    this.type = cfg.type;
    this.event = cfg.event || null; // 搞笑事件皮肤（可为空）
    this.hintMs = cfg.hintMs;
    this.windowMs = cfg.windowMs;
    this.hintRemain = cfg.hintMs;
    this.windowRemain = cfg.windowMs;
    this.phase = 'hint'; // 'hint' | 'active'
    this.phaseTime = 0; // 当前阶段已耗时（秒），用于提示动画
    this.showHint = cfg.showHint !== false; // 是否展示玩法提示横幅（每关只在开头展示一次）
    this.done = false;
    this.onSuccess = null;
    this.onWrong = null;
    this.onMiss = null;
    this.onActive = null;
    this.onFail = null;
  }

  update(dt) {
    if (this.done) return;
    this.phaseTime += dt;
    if (this.phase === 'hint') {
      this.hintRemain -= dt * 1000;
      if (this.hintRemain <= 0) {
        this.hintRemain = 0;
        this.phase = 'active';
        if (this.onActive) this.onActive();
      }
    } else {
      this.windowRemain -= dt * 1000;
      if (this.windowRemain <= 0) {
        this.windowRemain = 0;
        this.done = true;
        sfx.miss();
        if (this.onMiss) this.onMiss();
      }
    }
  }

  pointerMove(x, y) { }

  pointerUp(x, y) { }

  // 多步操作（连点/多点）每成功一步调用：重置反应窗口，避免操作中途被窗口耗尽重置进度
  refreshWindow() {
    this.windowRemain = this.windowMs;
  }

  // 直接失败（如挥棒落空）：不经扣时间，直接关卡失败
  fail() {
    this.done = true;
    if (this.onFail) this.onFail();
  }

  // 漏点软重置：跳过 hint、窗口重新计时、道具/进度保留（不重开小节，避免弹提示+道具重置）
  restart() {
    this.done = false;
    this.phase = 'active'; // 直接进操作阶段
    this.windowRemain = this.windowMs;
    this.hintRemain = this.hintMs;
    this.phaseTime = 0;
    this.showHint = false; // 不再弹 hint
  }

  // ===== 手感反馈钩子（子类可覆写）=====
  // 成功时播放的音效名（sfx 里的方法名），子类按玩法/场景定制
  successSfx(perfect) {
    const sc = this.event && this.event.scene;
    if (sc === 'popup') return 'pop';
    if (sc === 'mosquito') return 'splat';
    if (sc === 'toilet') return 'count';
    return perfect ? 'perfect' : 'good';
  }
  // 反馈效果出现的位置（默认屏幕中央，子类返回目标/点击位置）
  feedbackPos() {
    return null;
  }

  succeed(perfect) {
    if (this.done) return;
    this.done = true;
    const pos = this.feedbackPos() || { x: 375, y: 620 };
    const s = this.successSfx(perfect);
    if (sfx[s]) sfx[s]();
    if (perfect) {
      fb.burst(pos.x, pos.y, '#ffd166', 16);
      fb.floatText(pos.x, pos.y - 50, '完美!', '#ffd166', 48);
      vibrate([10, 20, 30]);
    } else {
      fb.burst(pos.x, pos.y, '#06d6a0', 10);
      vibrate(12);
    }
    if (this.onSuccess) this.onSuccess(perfect);
  }

  wrong() {
    if (this.done) return;
    const pos = this.feedbackPos() || { x: 375, y: 620 };
    sfx.wrong();
    fb.addShake(0.45);
    fb.burst(pos.x, pos.y, '#ef476f', 9, 210);
    fb.floatText(pos.x, pos.y - 44, '✗', '#ef476f', 46);
    vibrate([35, 25, 45]);
    if (this.onWrong) this.onWrong();
  }

  // ===== 事件化皮肤辅助 =====
  // 进度文案（如「兴奋度 3/8」），无事件时退回默认
  progressText(count, total) {
    const label = this.event && this.event.progressLabel ? this.event.progressLabel : '';
    return label ? `${label} ${count}/${total}` : `${count}/${total}`;
  }

  // 横幅标题，无事件时用默认文案
  bannerTitle(fallback) {
    return this.event && this.event.title ? this.event.title : fallback;
  }
}
