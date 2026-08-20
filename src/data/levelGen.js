// 无限关卡生成器：输入关卡号 -> 输出一关的配置（每关只玩一种类型）
import { BALANCE } from './balance.js';
import { pick } from '../core/geom.js';
import { pickEvent, EVENT_LIBRARY } from './events.js';
import { platform } from '../platform.js';

// 事件预览：URL 参数 ?event=事件id 强制指定某关玩该事件（开发调试用；小游戏无 URL 返回 null）
function forcedEvent() {
  try {
    const id = platform.getUrlParam('event');
    if (!id) return null;
    for (const [mode, list] of Object.entries(EVENT_LIBRARY)) {
      const ev = list.find((e) => e.id === id);
      if (ev) return { event: ev, mode };
    }
  } catch (e) {
    /* 忽略 */
  }
  return null;
}

export function isBossLevel(level) {
  return level % 5 === 0;
}

const BOSS_TYPES = ['boss_planes', 'boss_catch', 'boss_shooter', 'boss_moto'];

// 所有 Boss 关都是无限倒计时目标制：失误扣生命，达成目标过关
const BOSS_CATCH_TIME = 120; // 仅作占位（HUD 显示 ∞，不真正计时）

// 类型池：从一开始就全部开放（不做渐进解锁）
function unlockedTypes(level) {
  return ['tap', 'select', 'tapN', 'drag'];
}

function makeSub(level, type, index, event) {
  const baseWindow = BALANCE.windowMs(level);
  const windowMs = Math.max(350, baseWindow - index * 120);
  const cfg = {
    type,
    hintMs: BALANCE.hintMs(level),
    windowMs,
    size: BALANCE.targetSize(level),
    showHint: index === 0, // 提示只在关卡开头展示一次
  };
  if (type === 'select') {
    cfg.targets = level < 10 ? 2 : level < 20 ? 3 : 4;
  } else if (type === 'tapN') {
    // 事件可指定次数（如朋友圈点赞只点一次），否则按关卡推进
    cfg.times = (event && event.times) || (level < 10 ? 5 : level < 20 ? 6 : 8);
  } else if (type === 'drag') {
    // 拖拽是持续操作：无反应窗口，避免拖到一半被窗口耗尽重置位置（总关卡时间仍有限制）
    cfg.windowMs = 3600000;
  } else if (BOSS_TYPES.includes(type)) {
    // Boss 关（?event= 预览也走这里）：无限倒计时，失误扣命，达成目标过关
    cfg.windowMs = 3600000;
    if (type === 'boss_planes') {
      cfg.targets = 13; // 打掉 13 个目标（混入的 Boss 头不能打）
    } else if (type === 'boss_catch') {
      cfg.targets = 13; // 接住 13 个红包过关
      cfg.spawnMs = Math.max(280, 500 - level * 5);
    } else if (type === 'boss_shooter') {
      cfg.targets = 130;
    } else if (type === 'boss_moto') {
      cfg.targets = 13; // 收集 13 次油过关
    }
  }
  return cfg;
}

function makeBossSub(level, type, index) {
  let targets = BALANCE.bossTargets(level);
  if (type === 'boss_planes') {
    targets = 13; // 打掉 13 个目标（混入的 Boss 头不能打）
  } else if (type === 'boss_catch') {
    targets = 13; // 接住 13 个红包过关
  } else if (type === 'boss_shooter') {
    targets = 130;
  } else if (type === 'boss_moto') {
    targets = 13; // 收集 13 次油过关
  }
  return {
    type,
    hintMs: BALANCE.bossHintMs(level),
    windowMs: 3600000, // 无限倒计时：失误扣命，达成目标过关
    targets,
    spawnMs: Math.max(280, 500 - level * 5),
    size: Math.max(60, BALANCE.targetSize(level) - 10),
    showHint: index === 0,
  };
}

// 去重状态：同一轮（每 5 关）前 4 关普通类型不重复；Boss 不跟上轮重复
let lastBossType = null;
let cycleUsed = [];

export function generateLevel(level) {
  const forced = forcedEvent();
  const isBoss = forced ? false : isBossLevel(level);
  const subs = [];
  let type = null;
  if (isBoss) {
    // Boss 不跟上轮重复（排除后仍至少 2 种可选）
    const pool = BOSS_TYPES.filter((t) => t !== lastBossType);
    type = pick(pool);
    lastBossType = type;
    const event = pickEvent(type); // 随机抽一个 Boss 事件
    // 打飞机/接红包耗时较长，只安排 1 小节
    const n =
      type === 'boss_planes' || type === 'boss_catch'
        ? 1
        : BALANCE.bossSubCount(level);
    for (let i = 0; i < n; i++) subs.push({ ...makeBossSub(level, type, i), event });
  } else if (forced) {
    // ?event= 预览：锁定类型，不参与去重记录
    type = forced.mode;
    const event = forced.event;
    const count = BALANCE.subCount(level);
    for (let i = 0; i < count; i++) subs.push({ ...makeSub(level, type, i, event), event });
  } else {
    // 新轮次（level%5===1，第 1/6/11...关）清空本轮已用
    if (level % 5 === 1) cycleUsed = [];
    const pool = unlockedTypes(level).filter((t) => !cycleUsed.includes(t));
    type = pick(pool);
    cycleUsed.push(type);
    const event = pickEvent(type); // 随机抽一个玩法事件
    const count = BALANCE.subCount(level);
    for (let i = 0; i < count; i++) subs.push({ ...makeSub(level, type, i, event), event });
  }
  // 所有 Boss 关都是目标制：无限倒计时，失误扣生命，达成目标过关
  const infinite = BOSS_TYPES.includes(type);
  const time = infinite ? BOSS_CATCH_TIME : BALANCE.levelTime(level);
  return { level, time, subs, isBoss, type, event: subs[0].event, infinite };
}

// Boss Rush 模式：按顺序生成单个 Boss 关配置（复用 Boss 参数，随机事件皮）
export function makeRushBoss(type, level = 1) {
  return { ...makeBossSub(level, type, 0), event: pickEvent(type) };
}
