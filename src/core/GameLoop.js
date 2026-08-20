// 主循环：requestAnimationFrame + deltaTime（经 platform 跨平台）
import { platform } from '../platform.js';

export class GameLoop {
  constructor(update, render) {
    this.update = update;
    this.render = render;
    this.running = false;
    this.last = 0;
    this.elapsed = 0;
    this._tick = this._tick.bind(this);
  }

  start() {
    this.running = true;
    this.last = performance.now();
    this.elapsed = 0;
    platform.requestAnimationFrame(this._tick);
  }

  stop() {
    this.running = false;
  }

  _tick(now) {
    if (!this.running) return;
    let dt = (now - this.last) / 1000;
    this.last = now;
    if (dt > 0.1) dt = 0.1; // 切后台回来时防跳帧
    this.elapsed += dt;
    this.update(dt);
    this.render(this.elapsed);
    platform.requestAnimationFrame(this._tick);
  }
}
