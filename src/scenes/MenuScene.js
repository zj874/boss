// 主菜单场景
import { hitRect } from '../core/geom.js';
import { rect, text, circle, neonText } from '../render/draw.js';
import { drawAnimal } from '../render/animal.js';
import { loadSave } from '../core/Storage.js';
import { sfx } from '../audio/sfx.js';
import { GameScene } from './GameScene.js';

const BTN = { x: 175, y: 860, w: 400, h: 120 };

// 可爱动物 logo：投影 + 倾斜 + 头像徽章
function drawLogo(ctx, x, y, type, fill, tilt) {
  circle(ctx, x + 5, y + 8, 56, 'rgba(0,0,0,0.28)'); // 投影
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  drawAnimal(ctx, 0, 0, 56, type, fill);
  ctx.restore();
}

export class MenuScene {
  constructor(api) {
    this.api = api;
    this.save = loadSave();
  }

  pointerDown(x, y) {
    if (hitRect(x, y, BTN.x, BTN.y, BTN.w, BTN.h)) {
      sfx.tap();
      sfx.start();
      this.api.stateMachine.set(new GameScene(this.api));
    }
  }

  render(ctx, t) {
    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(0, 0, 750, 1334);

    // 装饰：三个可爱动物 logo（橘猫/柴犬/哈士奇，浮动动画 + 倾斜）
    const float = Math.sin(t * 2) * 6;
    drawLogo(ctx, 120, 260 + float, 'cat', '#ffd166', -0.12);
    drawLogo(ctx, 375, 300 + float, 'dog', '#06d6a0', 0);
    drawLogo(ctx, 630, 260 + float, 'husky', '#ef476f', 0.12);

    neonText(ctx, '老板的夏休开始了', 375, 500, 64, t);

    // 玩法示例（可爱动物）
    // 玩法介绍（游戏规则）
    text(ctx, '🎮 游戏规则', 375, 620, 28, '#f4a261');
    text(ctx, '无限关卡 · 每 5 关一个 Boss 关', 375, 668, 26, '#cfd4e8');
    text(ctx, '点错扣 1 秒 · Boss 失误扣生命', 375, 706, 26, '#cfd4e8');
    text(ctx, '玩法：点按 · 连点 · 拖拽 · 选对', 375, 750, 24, '#9aa0b5');
    text(ctx, 'Boss：打蚊子 · 接红包', 375, 788, 24, '#9aa0b5');
    text(ctx, '弹幕对射', 375, 824, 24, '#9aa0b5');

    // 开始按钮
    rect(ctx, BTN.x, BTN.y, BTN.w, BTN.h, '#ffd166', 24);
    text(ctx, '开始游戏', 375, BTN.y + BTN.h / 2, 44, '#1a1a2e');

    // 历史最佳
    text(
      ctx,
      this.save.bestLevel > 0 ? `历史最佳：第 ${this.save.bestLevel} 关` : '第 1 次游玩，祝你好运',
      375,
      1040,
      30,
      '#6f7690'
    );
  }
}
