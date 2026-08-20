// 几何图形绘制（全部矢量，极简几何风）
export function rect(ctx, x, y, w, h, fill, r = 0) {
  ctx.beginPath();
  if (r > 0) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  } else {
    ctx.rect(x, y, w, h);
  }
  ctx.fillStyle = fill;
  ctx.fill();
}

export function roundedRectPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export function circle(ctx, x, y, r, fill, stroke) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 6;
    ctx.stroke();
  }
}

export function text(ctx, str, x, y, size, color, align = 'center', bold = true) {
  ctx.font = `${bold ? 'bold ' : ''}${size}px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

// 霓虹动态变色文字：色相随时间循环 + 多层光晕 + 亮芯
export function neonText(ctx, str, x, y, size, t, speed = 50) {
  const hue = (t * speed) % 360;
  ctx.save();
  ctx.font = `bold ${size}px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // 外层光晕（多层累加）
  for (let i = 3; i >= 1; i--) {
    ctx.shadowColor = `hsl(${hue}, 100%, 60%)`;
    ctx.shadowBlur = i * 12;
    ctx.fillStyle = `hsla(${hue}, 100%, 70%, ${0.35 + i * 0.1})`;
    ctx.fillText(str, x, y);
  }
  // 霓虹管描边
  ctx.shadowBlur = 8;
  ctx.lineWidth = 3;
  ctx.strokeStyle = `hsl(${hue}, 100%, 78%)`;
  ctx.strokeText(str, x, y);
  // 亮芯
  ctx.shadowBlur = 5;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(str, x, y);
  ctx.restore();
}

export function triangle(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.lineTo(x + r * 0.87, y + r * 0.5);
  ctx.lineTo(x - r * 0.87, y + r * 0.5);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

export function square(ctx, x, y, r, fill, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  ctx.rect(-r, -r, r * 2, r * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
}

export function diamond(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.lineTo(x + r, y);
  ctx.lineTo(x, y + r);
  ctx.lineTo(x - r, y);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

export function star(ctx, x, y, r, fill) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const ang = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const rad = i % 2 === 0 ? r : r * 0.45;
    const px = x + Math.cos(ang) * rad;
    const py = y + Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

export function heart(ctx, x, y, size, fill) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 80, size / 80);
  ctx.beginPath();
  ctx.moveTo(0, 22);
  ctx.bezierCurveTo(-42, -6, -22, -44, 0, -18);
  ctx.bezierCurveTo(22, -44, 42, -6, 0, 22);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
}

export function arrow(ctx, x, y, size, dir, fill) {
  // dir: 0=上, 1=右, 2=下, 3=左
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((dir * Math.PI) / 2);
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.lineTo(size * 0.8, size * 0.5);
  ctx.lineTo(-size * 0.8, size * 0.5);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
}

export function drawPlane(ctx, x, y, s, t) {
  const bob = Math.sin(t * 6) * s * 0.06;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.fillStyle = '#ef476f';
  ctx.beginPath();
  ctx.ellipse(0, 0, s * 0.55, s * 0.24, 0, 0, Math.PI * 2);
  ctx.fill();
  // 机翼
  ctx.beginPath();
  ctx.moveTo(-s * 0.18, -s * 0.05);
  ctx.lineTo(-s * 0.45, -s * 0.38);
  ctx.lineTo(-s * 0.05, -s * 0.2);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-s * 0.18, s * 0.05);
  ctx.lineTo(-s * 0.45, s * 0.38);
  ctx.lineTo(-s * 0.05, s * 0.2);
  ctx.closePath();
  ctx.fill();
  // 尾翼
  ctx.beginPath();
  ctx.moveTo(s * 0.3, 0);
  ctx.lineTo(s * 0.55, -s * 0.22);
  ctx.lineTo(s * 0.55, s * 0.22);
  ctx.closePath();
  ctx.fill();
  // 驾驶舱
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(-s * 0.05, 0, s * 0.13, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function bomb(ctx, x, y, r) {
  circle(ctx, x, y, r, '#2a2a44');
  circle(ctx, x, y, r * 0.45, '#3a3a5c');
  ctx.strokeStyle = '#3a3a5c';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x + r * 0.5, y - r * 1.4, x + r * 0.8, y - r * 1.15);
  ctx.stroke();
  circle(ctx, x + r * 0.8, y - r * 1.15, r * 0.18, '#ffd166');
}
