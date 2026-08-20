// 双目标选择：2~4 个目标，点高亮那个
import { Challenge } from './Challenge.js';
import { hitCircle, hitRect } from '../core/geom.js';
import { circle, rect, text } from '../render/draw.js';
import { drawAnimal, drawAnimalImage, randomAnimal } from '../render/animal.js';
import { hintBanner, iconSelect } from '../render/hint.js';

function spread(cx, cy, r, count) {
  const pts = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 - Math.PI / 2;
    pts.push({ x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) });
  }
  return pts;
}

export class TargetSelectChallenge extends Challenge {
  constructor(cfg) {
    super(cfg);
    this.size = cfg.size || 90;
    const ev = this.event;
    // 请假表单：老板审批，纵向理由卡片
    if (ev && ev.kind === 'form' && ev.reasons) {
      this.formMode = true;
      this.stamped = false; // 审批通过后盖红章「准」
      this.reasons = ev.reasons;
      this.count = this.reasons.length;
      this.correct = Math.floor(Math.random() * this.count);
      this.cards = this.reasons.map((_, i) => ({
        x: 375,
        y: 500 + i * 135,
        w: 520,
        h: 110,
      }));
      return;
    }
    this.formMode = false;
    // 假发找真老板：大场景，头像放大、随机位置生成
    this.lineup = !!(ev && ev.scene === 'lineup');
    if (this.lineup) this.size = 130;
    this.count = cfg.targets || 2;
    const cx = 375;
    const cy = 700;
    const r = this.count <= 2 ? 200 : 240;
    this.positions = this.lineup ? this.randomPositions(this.count) : spread(cx, cy, r, this.count);
    this.animals = this.positions.map(() => randomAnimal());
    this.correct = Math.floor(Math.random() * this.count);
    if (this.lineup) {
      // 随机真假头像：真老板固定生气脸，假员工从不同人类表情里随机（不再全是同一张脸）
      const wrongPool = ['face_neutral', 'face_happy', 'face_love', 'face_exert'];
      this.avatars = this.positions.map((_, i) =>
        i === this.correct ? ev.correctImage || 'face_angry' : wrongPool[Math.floor(Math.random() * wrongPool.length)]
      );
    }
  }

  // 随机位置生成：避开顶部提示区，防重叠
  randomPositions(count) {
    const positions = [];
    let guard = 0;
    const minGap = this.size * 1.15;
    while (positions.length < count && guard++ < 800) {
      const x = 110 + Math.random() * 530;
      const y = 480 + Math.random() * 500;
      if (!positions.some((p) => Math.hypot(p.x - x, p.y - y) < minGap)) {
        positions.push({ x, y });
      }
    }
    return positions;
  }

  // 盖章成功用盖章音效；反馈位置落在正确目标上
  successSfx() {
    return this.formMode ? 'stamp' : 'perfect';
  }

  feedbackPos() {
    if (this.formMode) {
      const c = this.cards[this.correct];
      return { x: c.x, y: c.y - 30 };
    }
    const p = this.positions[this.correct];
    return p ? { x: p.x, y: p.y } : null;
  }

  pointerDown(x, y) {
    if (this.done) return; // 提示阶段即可点击
    if (this.formMode) {
      for (let i = 0; i < this.cards.length; i++) {
        const c = this.cards[i];
        if (hitRect(x, y, c.x - c.w / 2, c.y - c.h / 2, c.w, c.h)) {
          if (i === this.correct) {
            this.stamped = true; // 老板盖章通过
            this.succeed(true);
          } else {
            this.wrong();
          }
          return;
        }
      }
      this.wrong();
      return;
    }
    for (let i = 0; i < this.count; i++) {
      const p = this.positions[i];
      if (hitCircle(x, y, p.x, p.y, this.size * 0.62)) {
        if (i === this.correct) {
          const ratio = 1 - this.windowRemain / this.windowMs;
          this.succeed(ratio <= 0.5);
        } else {
          this.wrong();
        }
        return;
      }
    }
    this.wrong();
  }

  optionImage(i) {
    // 假发找真老板：使用随机生成的真假头像（真老板生气脸 + 随机假员工表情）
    if (this.lineup && this.avatars) return this.avatars[i];
    if (this.event && this.event.correctImage && this.event.wrongImage) {
      return i === this.correct ? this.event.correctImage : this.event.wrongImage;
    }
    return this.animals[i];
  }

  render(ctx, t) {
    // 请假表单：老板审批 + 理由卡片 + 红章
    if (this.formMode) {
      // 老板（审批官）坐镇上方，通过后变开心
      drawAnimalImage(ctx, 375, 350, 55, this.stamped ? 'face_happy' : 'face_angry');
      text(ctx, '老板的请假审批', 375, 428, 26, '#9aa0b5');
      for (let i = 0; i < this.reasons.length; i++) {
        const c = this.cards[i];
        const isCorrect = i === this.correct;
        const pulse = this.phase === 'hint' && isCorrect ? 1 + 0.03 * Math.sin(t * 9) : 1;
        rect(ctx, c.x - (c.w * pulse) / 2, c.y - c.h / 2, c.w * pulse, c.h, isCorrect ? '#ffd166' : '#2a2a44', 22);
        if (isCorrect && this.phase === 'active') {
          circle(ctx, c.x, c.y, c.h * 0.6, null, 'rgba(255,255,255,0.8)');
        }
        text(ctx, this.reasons[i], c.x, c.y, 30, isCorrect ? '#1a1a2e' : '#cfd4e8');
        // 审批通过：盖红章「准」
        if (this.stamped && isCorrect) {
          ctx.save();
          ctx.translate(c.x, c.y);
          ctx.rotate(-0.15);
          ctx.strokeStyle = '#ef476f';
          ctx.lineWidth = 5;
          ctx.strokeRect(-58, -35, 116, 70);
          text(ctx, '准', 0, 2, 46, '#ef476f');
          ctx.restore();
        }
      }
      if (this.phase === 'hint' && this.showHint) {
        hintBanner(ctx, 375, 240, this.bannerTitle('点对的'), iconSelect, this.phaseTime);
      }
      return;
    }
    if (this.lineup) {
      // 找真假老板：所有头像统一外观、统一戴假发，互动里不做任何高亮/压暗提示，
      // 玩家靠观察头像（谁是老板的生气脸）自己辨认
      for (let i = 0; i < this.count; i++) {
        const p = this.positions[i];
        drawAnimal(ctx, p.x, p.y, this.size * 0.5, this.optionImage(i), '#ffd166');
        drawAnimalImage(ctx, p.x, p.y, this.size * 0.5, 'wig');
      }
      text(ctx, '老板做完新发型混进员工里，点出真老板！', 375, 430, 28, '#9aa0b5');
    } else {
      // 标准目标选择：高亮正确项
      for (let i = 0; i < this.count; i++) {
        const p = this.positions[i];
        if (i === this.correct) {
          const pulse = this.phase === 'hint' ? 1 + 0.12 * Math.sin(t * 9) : 1;
          drawAnimal(ctx, p.x, p.y, this.size * 0.5 * pulse, this.optionImage(i), '#ffd166');
          circle(ctx, p.x, p.y, this.size * 0.5 * pulse + 10, null, 'rgba(255,255,255,0.8)');
        } else {
          drawAnimal(ctx, p.x, p.y, this.size * 0.5, this.optionImage(i), '#3a3a5c', null, true);
        }
      }
    }
    if (this.phase === 'hint' && this.showHint) {
      hintBanner(ctx, 375, 240, this.bannerTitle('点对的'), iconSelect, this.phaseTime);
    }
  }
}
