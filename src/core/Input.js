// 输入：统一 Pointer Events（鼠标 + 触摸），映射到逻辑坐标（跨平台，经 platform 转发）
import { platform } from '../platform.js';

export class Input {
  constructor(getViewport) {
    this.getViewport = getViewport;
    this.onPointerDown = null;
    this.onPointerMove = null;
    this.onPointerUp = null;
    this._bind();
  }

  _toLogical(cx, cy) {
    const vp = this.getViewport();
    const rect = platform.getCanvasRect();
    return {
      x: (cx - rect.left - vp.ox) / vp.scale,
      y: (cy - rect.top - vp.oy) / vp.scale,
    };
  }

  _bind() {
    const self = this;
    platform.onPointer('down', (cx, cy) => {
      const p = self._toLogical(cx, cy);
      if (self.onPointerDown) self.onPointerDown(p.x, p.y);
    });
    platform.onPointer('move', (cx, cy) => {
      const p = self._toLogical(cx, cy);
      if (self.onPointerMove) self.onPointerMove(p.x, p.y);
    });
    platform.onPointer('up', (cx, cy) => {
      const p = self._toLogical(cx, cy);
      if (self.onPointerUp) self.onPointerUp(p.x, p.y);
    });
  }
}
