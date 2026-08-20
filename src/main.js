// 入口：初始化画布、输入、状态机、主循环（平台无关，经 platform 访问底层 API）
import { GameLoop } from './core/GameLoop.js';
import { StateMachine } from './core/StateMachine.js';
import { Input } from './core/Input.js';
import { MenuScene } from './scenes/MenuScene.js';
import { preloadAnimals } from './render/animal.js';
import { initAudio } from './audio/sfx.js';
import { platform } from './platform.js';

const W = 750; // 逻辑设计稿宽度
const H = 1334; // 逻辑设计稿高度

const { canvas, ctx } = platform.createCanvas();

const viewport = { scale: 1, ox: 0, oy: 0, dpr: 1 };

// 小游戏专属诊断日志（H5 不输出），用于定位模拟器黑屏/无反应问题
function diag(...args) {
  if (platform.isMiniGame) console.log('[game]', ...args);
}

diag('boot');

function resize() {
  const info = platform.getSystemInfo();
  const dpr = info.pixelRatio || 1;
  const w = info.width;
  const h = info.height;
  canvas.width = Math.floor(w * dpr);
  canvas.height = Math.floor(h * dpr);
  diag('resize', w, h, dpr, '->', canvas.width, canvas.height);
  if (canvas.style) {
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
  }
  const scale = Math.min(w / W, h / H);
  viewport.dpr = dpr;
  viewport.scale = scale;
  viewport.ox = (w - W * scale) / 2;
  viewport.oy = (h - H * scale) / 2;
}

platform.onResize(resize);
resize();

preloadAnimals(); // 预加载动物头像素材

const state = new StateMachine();
state.set(new MenuScene({ stateMachine: state }));

const input = new Input(() => viewport);
input.onPointerDown = (x, y) => {
  initAudio(); // 浏览器自动播放策略：首次用户交互时解锁音频
  diag('logic', Math.round(x), Math.round(y), 'vp scale/ox/oy', viewport.scale.toFixed(3), viewport.ox.toFixed(1), viewport.oy.toFixed(1));
  state.pointerDown(x, y);
};
input.onPointerMove = (x, y) => state.pointerMove(x, y);
input.onPointerUp = (x, y) => state.pointerUp(x, y);

let _firstFrame = true;
const loop = new GameLoop(
  (dt) => state.update(dt),
  (t) => {
    if (_firstFrame) {
      _firstFrame = false;
      diag('first frame', t, 'canvas', canvas.width, canvas.height);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    // 设备像素 -> CSS 像素 -> 逻辑坐标(750x1334) 的完整变换
    ctx.setTransform(
      viewport.dpr * viewport.scale,
      0,
      0,
      viewport.dpr * viewport.scale,
      viewport.dpr * viewport.ox,
      viewport.dpr * viewport.oy
    );
    state.render(ctx, t);
  }
);
diag('loop.start');
loop.start();
