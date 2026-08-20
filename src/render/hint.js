// 玩法提示横幅：每小节提示阶段顶部弹出「图标动画 + 短文字」
import { text, circle, roundedRectPath } from './draw.js';

function easeOutBack(x) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

export function hintBanner(ctx, cx, cy, label, icon, t, color = '#ffd166') {
  const pop = easeOutBack(Math.min(1, t * 5));
  // 长标题自动加宽；文字居中放在图标右侧区域，避免与图标重叠
  const textSize = label.length >= 8 ? 34 : 40;
  const w = Math.max(360, label.length * textSize + 150);
  const h = 88;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(pop, pop);
  ctx.beginPath();
  roundedRectPath(ctx, -w / 2, -h / 2, w, h, h / 2);
  ctx.fillStyle = color;
  ctx.fill();
  if (icon) icon(ctx, -w / 2 + 52, 0, 34, t);
  text(ctx, label, 40, 2, textSize, '#1a1a2e', 'center', true);
  ctx.restore();
}

// 点击：手指 + 涟漪
export function iconTap(ctx, x, y, s, t) {
  const bounce = Math.sin(t * 12) * s * 0.12;
  const y0 = y + bounce;
  const ringT = (t * 5) % 1;
  ctx.beginPath();
  ctx.arc(x, y0 + s * 0.45, s * 0.1 + ringT * s * 0.95, 0, Math.PI * 2);
  ctx.strokeStyle = `rgba(255,255,255,${0.75 * (1 - ringT)})`;
  ctx.lineWidth = 5;
  ctx.stroke();
  // 手指（指尖 + 指身）
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x, y0 - s * 0.45, s * 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  roundedRectPath(ctx, x - s * 0.24, y0 - s * 0.45, s * 0.48, s * 1.0, s * 0.22);
  ctx.fill();
  // 指甲高光
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.beginPath();
  ctx.arc(x, y0 - s * 0.52, s * 0.1, 0, Math.PI * 2);
  ctx.fill();
}

// 选择：准星
export function iconSelect(ctx, x, y, s, t) {
  const pulse = 1 + 0.1 * Math.sin(t * 10);
  ctx.strokeStyle = '#1a1a2e';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(x, y, s * 0.8 * pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#1a1a2e';
  ctx.beginPath();
  ctx.arc(x, y, s * 0.3, 0, Math.PI * 2);
  ctx.fill();
}

// Go/No-Go：绿✓ 红✗
export function iconNoGo(ctx, x, y, s, t) {
  circle(ctx, x - s * 0.55, y, s * 0.3, '#06d6a0');
  text(ctx, '✓', x - s * 0.55, y, s * 0.6, '#0a2a1a');
  circle(ctx, x + s * 0.55, y, s * 0.3, '#ef476f');
  text(ctx, '✗', x + s * 0.55, y, s * 0.6, '#2a0a0a');
}

// Boss：手机响铃
export function iconBoss(ctx, x, y, s, t) {
  const wig = Math.sin(t * 14) * 0.06;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(wig);
  ctx.fillStyle = '#1a1a2e';
  ctx.beginPath();
  roundedRectPath(ctx, -s * 0.42, -s * 0.85, s * 0.84, s * 1.5, s * 0.2);
  ctx.fill();
  ctx.fillStyle = '#f4a261';
  ctx.beginPath();
  roundedRectPath(ctx, -s * 0.28, -s * 0.55, s * 0.56, s * 0.9, s * 0.08);
  ctx.fill();
  ctx.restore();
  const ringT = (t * 3) % 1;
  ctx.strokeStyle = `rgba(255,255,255,${0.8 * (1 - ringT)})`;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(x, y, s * (0.9 + ringT * 0.8), 0.6 * Math.PI, 1.4 * Math.PI);
  ctx.stroke();
}

// 连点：闪电
export function iconTapN(ctx, x, y, s, t) {
  ctx.fillStyle = '#1a1a2e';
  ctx.beginPath();
  ctx.moveTo(x + s * 0.1, y - s);
  ctx.lineTo(x - s * 0.55, y + s * 0.1);
  ctx.lineTo(x - s * 0.05, y + s * 0.1);
  ctx.lineTo(x - s * 0.25, y + s);
  ctx.lineTo(x + s * 0.55, y - s * 0.15);
  ctx.lineTo(x + s * 0.05, y - s * 0.15);
  ctx.closePath();
  ctx.fill();
}

// 拖拽：圆点拖动 + 箭头
export function iconDrag(ctx, x, y, s, t) {
  const off = Math.sin(t * 8) * s * 0.3;
  circle(ctx, x - off, y, s * 0.28, '#1a1a2e');
  ctx.strokeStyle = '#1a1a2e';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x + s * 0.1, y);
  ctx.lineTo(x + s * 0.9, y);
  ctx.stroke();
  ctx.fillStyle = '#1a1a2e';
  ctx.beginPath();
  ctx.moveTo(x + s * 0.9, y);
  ctx.lineTo(x + s * 0.6, y - s * 0.3);
  ctx.lineTo(x + s * 0.6, y + s * 0.3);
  ctx.closePath();
  ctx.fill();
}

// 打飞机：小飞机
export function iconPlane(ctx, x, y, s, t) {
  ctx.fillStyle = '#1a1a2e';
  ctx.beginPath();
  ctx.moveTo(x + s, y);
  ctx.lineTo(x - s * 0.5, y - s * 0.5);
  ctx.lineTo(x - s * 0.2, y);
  ctx.lineTo(x - s * 0.5, y + s * 0.5);
  ctx.closePath();
  ctx.fill();
}

// 天降道具：掉落物接进筐
export function iconCatch(ctx, x, y, s, t) {
  const drop = ((t * 2) % 1) * s * 0.8;
  circle(ctx, x, y - s * 0.8 + drop, s * 0.2, '#06d6a0');
  ctx.strokeStyle = '#1a1a2e';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x - s * 0.5, y + s * 0.3);
  ctx.lineTo(x - s * 0.5, y + s * 0.7);
  ctx.lineTo(x + s * 0.5, y + s * 0.7);
  ctx.lineTo(x + s * 0.5, y + s * 0.3);
  ctx.stroke();
}
