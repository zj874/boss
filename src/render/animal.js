// 可爱动物头像（图片素材）：加载 + 圆形头像徽章绘制
// 想换成真实照片：直接替换 h5/assets/animals/ 下的图片文件即可
// 小游戏版素材为 PNG（platform.assetUrl 负责路径转换）
import { circle } from './draw.js';
import { platform } from '../platform.js';

const IMG = {
  cat: 'assets/animals/cat.svg', // 橘猫
  dog: 'assets/animals/dog.svg', // 柴犬
  husky: 'assets/animals/husky.svg', // 哈士奇
  rabbit: 'assets/animals/rabbit.svg',
  bear: 'assets/animals/bear.svg',
  pig: 'assets/animals/pig.svg',
  frog: 'assets/animals/frog.svg',
  // 人类表情
  face_neutral: 'assets/animals/face_neutral.svg',
  face_strain: 'assets/animals/face_strain.svg',
  face_exert: 'assets/animals/face_exert.svg',
  face_relief: 'assets/animals/face_relief.svg',
  face_happy: 'assets/animals/face_happy.svg',
  face_love: 'assets/animals/face_love.svg',
  face_angry: 'assets/animals/face_angry.svg',
  // 事件素材
  cat_butt: 'assets/animals/cat-butt.svg',
  poop: 'assets/animals/poop.svg',
  poop_scene: 'assets/animals/poop_scene.svg', // 蹲马桶场景（人+马桶）
  wig: 'assets/animals/wig.svg', // 黑色卷发假发
  sleep_face: 'assets/animals/sleep_face.svg', // 趴桌打呼的同事（闭眼睡觉）
  mosquito: 'assets/animals/mosquito.svg', // 大脸蚊子
  takeout: 'assets/animals/takeout.svg', // 绿色外卖盒
  parcel: 'assets/animals/parcel.svg', // 红色快递盒
  head_back: 'assets/animals/head_back.svg', // 后脑勺（老板背影）
  coffee: 'assets/animals/coffee.svg', // 咖啡杯
  yarn: 'assets/animals/yarn.svg', // 毛线球
  cat_sleep: 'assets/animals/cat_sleep.svg', // 闭眼的橘猫
  redpacket: 'assets/animals/redpacket.svg', // 红包
  pan: 'assets/animals/pan.svg', // 平底锅
  mushroom: 'assets/animals/mushroom.svg', // 毒蘑菇（Boss 子弹）
  fuel: 'assets/animals/fuel.svg', // 油箱（越肩摩托 Boss 收集）
  // 橘猫表情（满意度专用）
  cat_neutral: 'assets/animals/cat_neutral.svg',
  cat_happy: 'assets/animals/cat_happy.svg',
  cat_love: 'assets/animals/cat_love.svg',
};

// 默认随机池只含小动物（表情/事件素材按事件配置使用）
const ANIMAL_KEYS = ['cat', 'dog', 'husky', 'rabbit', 'bear', 'pig', 'frog'];

const cache = {};

// 预加载头像（main.js 启动时调用）
export function preloadAnimals() {
  for (const [key, src] of Object.entries(IMG)) {
    const img = platform.createImage();
    img.onload = () => {
      img.ready = true;
    };
    img.src = platform.assetUrl(src);
    cache[key] = img;
  }
}

export function randomAnimal() {
  return ANIMAL_KEYS[Math.floor(Math.random() * ANIMAL_KEYS.length)];
}

// 绘制圆形头像徽章：语义色背景圆 + 动物头像 + 白边
// flaw: 'flip' 水平翻转（找茬用）
// dim: true 压暗（干扰项用）
export function drawAnimal(ctx, x, y, r, type, fill, flaw, dim) {
  const img = cache[type];
  circle(ctx, x, y, r, fill || '#ffd166');
  if (img && img.ready) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r * 0.92, 0, Math.PI * 2);
    ctx.clip();
    if (flaw === 'flip') {
      ctx.translate(x, y);
      ctx.scale(-1, 1);
      ctx.drawImage(img, -r, -r, r * 2, r * 2);
    } else {
      ctx.drawImage(img, x - r, y - r, r * 2, r * 2);
    }
    ctx.restore();
  }
  if (dim) {
    circle(ctx, x, y, r * 0.92, 'rgba(0,0,0,0.4)');
  }
  circle(ctx, x, y, r, null, 'rgba(255,255,255,0.85)');
}

// 只画头像图片本身（无徽章底/白边），用于大场景（如大橘猫）
export function drawAnimalImage(ctx, x, y, r, type) {
  const img = cache[type];
  if (img && img.ready) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(img, x - r, y - r, r * 2, r * 2);
    ctx.restore();
  }
}
