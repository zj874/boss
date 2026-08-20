// 事件库：每种玩法配多个搞笑事件，进关卡随机抽一个来玩
// 加新事件 = 往对应玩法数组里加一条配置（60~100 种持续扩充）

export const EVENT_LIBRARY = {
  // ===== 连点 tapN =====
  tapN: [
    {
      id: 'cat-butt',
      title: '拍拍橘猫屁股',
      desc: '让猫猫越来越兴奋！',
      progressLabel: '满意度',
      image: 'cat_butt',
      bigCat: true, // 大橘猫场景：屁股朝玩家，猫猫回头看表情
      faces: ['cat_neutral', 'cat_happy', 'cat_love'], // 猫猫表情：普通→开心→爱心眼
    },
    {
      id: 'poop',
      title: '拉个便便',
      desc: '使劲！再使劲！',
      progressLabel: '用力值',
      image: 'poop',
      scene: 'toilet', // 蹲马桶大场景：便便被马桶挡住，点人用力，表情憋→用力→爽
      faces: ['face_strain', 'face_exert', 'face_relief'],
    },
    {
      id: 'boss-live',
      title: '老板直播求赞',
      desc: '狂点右下角的大拇指！',
      progressLabel: '点赞数',
      scene: 'live', // 直播场景：老板在直播，点右下角大拇指点赞到一定次数过关
    },
  ],

  // ===== 双目标 select =====
  select: [
    {
      id: 'fake-boss',
      title: '假发里找真老板',
      desc: '点出真正的老板！',
      scene: 'lineup', // 排队场景：每人戴同一顶假发，找藏里面的真老板
      correctImage: 'face_angry',
      wrongImage: 'face_neutral',
    },
  ],

  // ===== 点按 tap =====
  tap: [
    {
      id: 'poke-colleague',
      title: '戳醒打呼的同事',
      desc: '悄悄戳醒他',
      scene: 'nap', // 趴桌午睡大场景：同事打呼冒Zzz，戳醒他
      image: 'sleep_face',
    },
    {
      id: 'close-popup',
      title: '灭掉弹窗广告',
      desc: '点掉它！',
      scene: 'popup', // 电脑桌面大场景：弹窗广告，点掉那个会躲的×
    },
    {
      id: 'swat-mosquito',
      title: '拍死蚊子',
      desc: '别让它跑了！',
      scene: 'mosquito', // 大脸蚊子满屏乱飞，点它拍死
      image: 'mosquito',
    },
    {
      id: 'like-boss',
      title: '给老板朋友圈点赞',
      desc: '点中老板的心！',
      scene: 'moments', // 朋友圈列表场景：点中老板的心（只点一次）
    },
    {
      id: 'baseball',
      title: '老板全垒打',
      desc: '球来了，挥棒！',
      scene: 'baseball', // 棒球：远处球投来，到击球区时点击挥棒击中
    },
  ],

  // ===== 拖拽 drag =====
  drag: [
    {
      id: 'coffee',
      title: '把咖啡拖回桌上',
      desc: '别洒了！',
      scene: 'desk', // 办公桌大场景：咖啡杯快从桌沿掉下去，拖回杯垫
      image: 'coffee',
    },
    {
      id: 'yarn',
      title: '帮猫拖毛线球',
      desc: '拖进窝里',
      scene: 'catnest', // 猫窝大场景：猫猫眼巴巴看着，把毛线球拖进窝
      image: 'yarn',
    },
    {
      id: 'captcha-check',
      title: '下班打卡验证码',
      desc: '把碎片拖进缺口！',
      scene: 'captcha', // 滑块验证码：拖碎片进抠空缺口，停住 1 秒且重合度 ≥90% 过关
    },
  ],

  // ===== 打飞机 boss_planes =====
  boss_planes: [
    {
      id: 'mosquitoes',
      title: '拍蚊子',
      desc: '拍掉飞过来的蚊子！',
      image: 'mosquito', // 飞机改成大蚊子
    },
  ],

  // ===== 天降道具 boss_catch =====
  boss_catch: [
    {
      id: 'redpacket',
      title: '接红包躲甩锅',
      desc: '接红包，躲开锅！',
      goodImage: 'redpacket', // 老板发红包：接住！
      badImage: 'pan', // 同事甩锅：平底锅，躲开！
    },
  ],

  // ===== 弹幕对射 boss_shooter =====
  boss_shooter: [
    {
      id: 'shroom-boss',
      title: '毒蘑菇大Boss',
      desc: '拖动柴犬躲毒蘑菇，自动开炮打掉 130 血！',
      bossImage: 'face_angry', // 大 Boss 头像
      bulletImage: 'mushroom', // 毒蘑菇子弹
    },
  ],

  // ===== 越肩摩托 boss_moto =====
  boss_moto: [
    {
      id: 'moto-commute',
      title: '老板飙车上班',
      desc: '躲开路上的猫狗，收集油箱！',
      image: 'fuel', // 油箱素材
    },
  ],
};

// 从某个玩法的事件库里随机抽一个（没有则返回 null）
export function pickEvent(mode) {
  const list = EVENT_LIBRARY[mode] || [];
  return list.length ? list[Math.floor(Math.random() * list.length)] : null;
}
