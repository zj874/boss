// 简单场景状态机
export class StateMachine {
  constructor() {
    this.current = null;
  }

  set(scene) {
    if (this.current && this.current.exit) this.current.exit();
    this.current = scene;
    if (this.current && this.current.enter) this.current.enter();
  }

  update(dt) {
    if (this.current && this.current.update) this.current.update(dt);
  }

  render(ctx, t) {
    if (this.current && this.current.render) this.current.render(ctx, t);
  }

  pointerDown(x, y) {
    if (this.current && this.current.pointerDown) this.current.pointerDown(x, y);
  }

  pointerMove(x, y) {
    if (this.current && this.current.pointerMove) this.current.pointerMove(x, y);
  }

  pointerUp(x, y) {
    if (this.current && this.current.pointerUp) this.current.pointerUp(x, y);
  }
}
