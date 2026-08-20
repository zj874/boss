// 全局数值表（平衡性集中管理，方便调参）
export const BALANCE = {
  maxLives: 3,
  penaltySec: 1.0, // 点错扣的时间（秒）（漏点不扣）
  perfectRatio: 0.5, // 反应时间 ≤ 窗口一半 => 完美
  scorePerfect: 10,
  scoreGood: 5,
  timeBonusPerSec: 10, // 过关时剩余时间的奖励（分/秒）
  bossScoreMultiplier: 2,

  // 关卡时间预算：7s -> 3s
  levelTime(level) {
    return Math.max(3.0, 7.0 - (level - 1) * 0.2);
  },
  // 小节反应窗口
  windowMs(level) {
    return Math.max(400, 1500 - (level - 1) * 60);
  },
  // 提示时长
  hintMs(level) {
    return level < 6 ? 1200 : 800;
  },
  // 普通关小节数（每关只玩一次，玩过即过关）
  subCount(level) {
    return 1;
  },
  // 目标大小
  targetSize(level) {
    return Math.max(60, 110 - (level - 1) * 2);
  },

  // Boss 关参数（独立设计，区别于普通小节）
  bossHintMs(level) {
    return level < 15 ? 1000 : 600;
  },
  bossWindowMs(level) {
    return Math.max(1200, 2400 - level * 30);
  },
  // Boss 关小节数（同样只玩一次）
  bossSubCount(level) {
    return 1;
  },
  bossTargets(level) {
    return Math.min(3 + Math.floor(level / 5), 8);
  },
  // 各 Boss 玩法的反应窗口
  bossPlanesWindow(level) {
    return Math.max(1500, 2600 - level * 15);
  },
  bossGridWindow(level) {
    return Math.max(1200, 2400 - level * 15);
  },
  bossSpotWindow(level) {
    return Math.max(1200, 2400 - level * 15);
  },
  bossCatchWindow(level) {
    return Math.max(1500, 3000 - level * 25);
  },
};
