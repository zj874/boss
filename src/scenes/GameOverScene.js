// Game Over 结算场景：得分 / 过关数 / 各类型统计 / 「老板的夏休结束了」
import { hitRect } from '../core/geom.js';
import { rect, text } from '../render/draw.js';
import { sfx } from '../audio/sfx.js';
import { MenuScene } from './MenuScene.js';

const BTN = { x: 175, y: 1020, w: 400, h: 120 };

const TYPE_NAMES = {
  tap: '点按',
  select: '双目标',
  tapN: '连点',
  drag: '拖拽',
  boss_planes: '打飞机',
  boss_catch: '天降道具',
  boss_moto: '飙摩托',
};

export class GameOverScene {
  constructor(api, result) {
    this.api = api;
    this.result = result;
  }

  pointerDown(x, y) {
    if (hitRect(x, y, BTN.x, BTN.y, BTN.w, BTN.h)) {
      sfx.tap();
      this.api.stateMachine.set(new MenuScene(this.api));
    }
  }

  render(ctx, t) {
    ctx.fillStyle = '#14141f';
    ctx.fillRect(0, 0, 750, 1334);

    // 得分
    text(ctx, '得分', 375, 160, 32, '#9aa0b5');
    text(ctx, String(this.result.score), 375, 250, 90, '#ffd166');

    // 过关数
    text(ctx, `一共通过 ${this.result.levels} 关`, 375, 360, 40, '#ffffff');
    text(ctx, `累计 ★×${this.result.stars}`, 375, 420, 30, '#9aa0b5');

    // 各类型统计（每行最多 3 个，自动换行）
    text(ctx, '小节统计', 375, 510, 30, '#6f7690');
    const entries = Object.entries(this.result.stats);
    if (entries.length === 0) {
      text(ctx, '还没通过任何小节', 375, 570, 28, '#6f7690');
    } else {
      const items = entries
        .sort((a, b) => b[1] - a[1])
        .map(([k, v]) => `${TYPE_NAMES[k] || k} ×${v}`);
      const perRow = 3;
      for (let i = 0; i < items.length; i += perRow) {
        const row = items.slice(i, i + perRow).join(' · ');
        text(ctx, row, 375, 570 + (i / perRow) * 52, 28, '#ffffff');
      }
    }

    // 标语
    text(ctx, '🏖️', 375, 740, 80, '#f4a261');
    text(ctx, '老板的夏休结束了', 375, 850, 52, '#ffffff');

    // 再来一局
    rect(ctx, BTN.x, BTN.y, BTN.w, BTN.h, '#ffd166', 24);
    text(ctx, '再来一局', 375, BTN.y + BTN.h / 2, 44, '#1a1a2e');
  }
}
