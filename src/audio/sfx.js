// 程序化音效系统（Web Audio API，零素材文件）
// 所有音效用振荡器实时合成：短促、轻量、不占资源
// 平台抽象：音频上下文经 platform.createAudioContext 创建（H5=AudioContext，
// 小游戏=wx.createWebAudioContext，不可用时返回 null 音效静默）
import { platform } from '../platform.js';

let ctx = null;
let master = null;
let muted = false;

// 首次用户交互时调用（浏览器自动播放策略）；后续调用负责恢复挂起的 ctx
export function initAudio() {
  if (ctx) {
    platform.resumeAudio(ctx);
    return ctx;
  }
  ctx = platform.createAudioContext();
  if (ctx) {
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
  }
  return ctx;
}

export function setMuted(m) {
  muted = m;
  if (master) master.gain.value = m ? 0 : 0.5;
}
export function isMuted() {
  return muted;
}

// 单个音：振荡器 + 音量包络（attack 快，指数衰减）
function tone(freq, dur, type = 'sine', vol = 0.3, slide = 0, delay = 0) {
  if (!ctx || muted || !master) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(Math.max(30, freq), t0);
  if (slide) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  }
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g);
  g.connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.03);
}

// 序列琶音（上行/下行）
function seq(freqs, dur, type, vol, gap) {
  freqs.forEach((f, i) => tone(f, dur, type, vol, 0, i * gap));
}

export const sfx = {
  tap() {
    tone(660, 0.07, 'triangle', 0.22, 100);
  },
  count() {
    // 连点每一下：轻快随机音高
    tone(480 + Math.random() * 90, 0.055, 'square', 0.11, 90);
  },
  perfect() {
    tone(880, 0.1, 'triangle', 0.3);
    tone(1320, 0.16, 'triangle', 0.28, 0, 0.07);
  },
  good() {
    tone(720, 0.1, 'triangle', 0.26, 180);
  },
  wrong() {
    tone(220, 0.2, 'sawtooth', 0.3, -90);
    tone(150, 0.22, 'square', 0.18, 0, 0.04);
  },
  miss() {
    tone(200, 0.22, 'sawtooth', 0.28, -70);
  },
  levelClear() {
    seq([523, 659, 784, 1047], 0.16, 'triangle', 0.3, 0.085);
  },
  bossClear() {
    seq([523, 659, 784, 1047, 1319], 0.14, 'triangle', 0.32, 0.075);
  },
  levelFail() {
    seq([392, 330, 262, 196], 0.2, 'sawtooth', 0.26, 0.11);
  },
  stamp() {
    // 盖章：闷响两下
    tone(170, 0.05, 'square', 0.5, -40);
    tone(110, 0.14, 'square', 0.4, -20, 0.05);
  },
  pop() {
    // 弹窗关闭
    tone(520, 0.06, 'square', 0.2, 220);
    tone(760, 0.08, 'square', 0.16, 0, 0.04);
  },
  splat() {
    // 拍蚊子
    tone(320, 0.12, 'sawtooth', 0.3, -160);
  },
  drop() {
    // 拖放成功
    tone(480, 0.08, 'triangle', 0.24, 220);
    tone(760, 0.12, 'sine', 0.18, 0, 0.06);
  },
  drag() {
    // 拖拽跟手轻音（很轻很短）
    tone(280, 0.03, 'sine', 0.05, 40);
  },
  coin() {
    // 接住红包
    tone(988, 0.07, 'square', 0.2);
    tone(1319, 0.12, 'square', 0.2, 0, 0.06);
  },
  heart() {
    tone(660, 0.09, 'triangle', 0.28);
    tone(880, 0.14, 'triangle', 0.28, 0, 0.08);
  },
  start() {
    tone(440, 0.09, 'triangle', 0.26);
    tone(660, 0.14, 'triangle', 0.26, 0, 0.08);
  },
};

// 触觉反馈（H5=navigator.vibrate；小游戏=wx.vibrateShort，经 platform 转发）
export function vibrate(pattern) {
  platform.vibrate(pattern);
}
