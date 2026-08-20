// 平台抽象层（浏览器 / H5 实现）
// 核心逻辑只依赖本模块的接口；微信小游戏版在 wechat/src/platform.js（接口一致，打包时替换）
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

export const platform = {
  isMiniGame: false,

  // 创建画布（返回已有画布 + 上下文）
  createCanvas() {
    return { canvas, ctx };
  },

  // 创建图片对象（img.src / img.onload）
  createImage() {
    return new Image();
  },

  // 画布在屏幕上的位置（用于触摸坐标 -> 逻辑坐标映射）
  getCanvasRect() {
    const r = canvas.getBoundingClientRect();
    return { left: r.left, top: r.top, width: r.width, height: r.height };
  },

  // 屏幕信息
  getSystemInfo() {
    return {
      width: window.innerWidth,
      height: window.innerHeight,
      pixelRatio: window.devicePixelRatio || 1,
    };
  },

  onResize(cb) {
    window.addEventListener('resize', cb);
  },

  // 输入：type = 'down' | 'move' | 'up'，回调 (clientX, clientY)
  onPointer(type, cb) {
    const evt = { down: 'pointerdown', move: 'pointermove', up: 'pointerup' }[type];
    canvas.addEventListener(evt, (e) => {
      e.preventDefault();
      cb(e.clientX, e.clientY);
    });
    if (type === 'up') {
      canvas.addEventListener('pointercancel', (e) => cb(e.clientX, e.clientY));
    }
  },

  // 存储（键值均为字符串）
  getStorage(key) {
    try {
      return localStorage.getItem(key);
    } catch (e) {
      return null;
    }
  },
  setStorage(key, val) {
    try {
      localStorage.setItem(key, val);
    } catch (e) {
      /* 忽略 */
    }
  },

  // 音频：返回 WebAudio 兼容的 context（不可用时返回 null，音效静默）
  createAudioContext() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      return AC ? new AC() : null;
    } catch (e) {
      return null;
    }
  },
  resumeAudio(ctx) {
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => { });
  },

  // 触觉反馈
  vibrate(pattern) {
    try {
      if (navigator.vibrate) navigator.vibrate(pattern);
    } catch (e) {
      /* 忽略 */
    }
  },

  requestAnimationFrame(cb) {
    return requestAnimationFrame(cb);
  },
  cancelAnimationFrame(id) {
    cancelAnimationFrame(id);
  },

  // 素材路径：H5 用 SVG；小游戏改为 PNG
  assetUrl(src) {
    return src;
  },

  // URL 参数（小游戏没有，返回 null）
  getUrlParam(key) {
    try {
      return new URLSearchParams(window.location.search).get(key);
    } catch (e) {
      return null;
    }
  },

  onShow(cb) {
    /* H5 无需处理 */
  },
  onHide(cb) {
    /* H5 无需处理 */
  },
};
