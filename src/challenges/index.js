// 挑战工厂：根据配置创建对应的小节实例
import { TapChallenge } from './TapChallenge.js';
import { TargetSelectChallenge } from './TargetSelectChallenge.js';
import { TapNTimesChallenge } from './TapNTimesChallenge.js';
import { DragChallenge } from './DragChallenge.js';
import { BossPlanesChallenge } from './BossPlanesChallenge.js';
import { BossCatchChallenge } from './BossCatchChallenge.js';
import { BossShooterChallenge } from './BossShooterChallenge.js';
import { BossMotoChallenge } from './BossMotoChallenge.js';

export function createChallenge(cfg) {
  switch (cfg.type) {
    case 'select':
      return new TargetSelectChallenge(cfg);
    case 'tapN':
      return new TapNTimesChallenge(cfg);
    case 'drag':
      return new DragChallenge(cfg);
    case 'boss_planes':
      return new BossPlanesChallenge(cfg);
    case 'boss_catch':
      return new BossCatchChallenge(cfg);
    case 'boss_shooter':
      return new BossShooterChallenge(cfg);
    case 'boss_moto':
      return new BossMotoChallenge(cfg);
    case 'tap':
    default:
      return new TapChallenge(cfg);
  }
}
