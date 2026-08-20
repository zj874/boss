// 存档：平台存储封装（H5=localStorage，小游戏=wx.setStorageSync）
import { platform } from '../platform.js';

const KEY = 'boss-vacation-save-v1';

function defaults() {
  return { bestLevel: 0, totalStars: 0 };
}

export function loadSave() {
  try {
    const raw = platform.getStorage(KEY);
    return raw ? Object.assign(defaults(), JSON.parse(raw)) : defaults();
  } catch (e) {
    return defaults();
  }
}

export function save(data) {
  try {
    platform.setStorage(KEY, JSON.stringify(data));
  } catch (e) {
    /* 忽略：存储失败不影响游玩 */
  }
}
