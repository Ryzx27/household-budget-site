// Hearth charts: plain canvas, drawn by hand. No library, no network.
// Both functions are safe to call again after a resize — they redraw from scratch.

function fitCanvas(canvas) {
  const ratio = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  const width = Math.max(1, Math.round(rect.width));
  const height = Math.max(1, Math.round(rect.height));
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  return { ctx, width, height };
}

// A donut of spending by category. slices: [{label, value, color}].
export function drawDonut(canvas, slices, centerLabel) {
  const { ctx, width, height } = fitCanvas(canvas);
  const total = slices.reduce((s, x) => s + x.value, 0);
  const cx = width / 2;
  const cy = height / 2;
  const radius = Math.min(width, height) / 2 - 8;
  const inner = radius * 0.62;
  ctx.clearRect(0, 0, width, height);
  if (total <= 0) {
    ctx.fillStyle = '#6b7a70';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('No spending yet', cx, cy);
    return;
  }
  let angle = -Math.PI / 2;
  for (const slice of slices) {
    if (slice.value <= 0) continue;
    const sweep = (slice.value / total) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, radius, angle, angle + sweep);
    ctx.closePath();
    ctx.fillStyle = slice.color;
    ctx.fill();
    angle += sweep;
  }
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  ctx.arc(cx, cy, inner, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#22312a';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(centerLabel, cx, cy + 1);
  ctx.fillStyle = '#6b7a70';
  ctx.font = '12px sans-serif';
  ctx.fillText('this month', cx, cy + 19);
}

// Vertical bars of monthly totals. bars: [{label, value}].
export function drawBars(canvas, bars) {
  const { ctx, width, height } = fitCanvas(canvas);
  const pad = { top: 14, right: 8, bottom: 24, left: 46 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;
  const max = Math.max(...bars.map((b) => b.value), 1);
  ctx.clearRect(0, 0, width, height);
  ctx.font = '12px sans-serif';
  ctx.fillStyle = '#6b7a70';
  ctx.textAlign = 'right';
  for (let i = 0; i <= 4; i++) {
    const v = (max * i) / 4;
    const y = pad.top + plotH - (plotH * i) / 4;
    ctx.fillText('$' + Math.round(v).toLocaleString('en-US'), pad.left - 6, y + 4);
    ctx.strokeStyle = '#e6ddcd';
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(width - pad.right, y);
    ctx.stroke();
  }
  const slot = plotW / bars.length;
  const barW = Math.min(56, slot * 0.55);
  bars.forEach((bar, i) => {
    const h = (bar.value / max) * plotH;
    const x = pad.left + slot * i + (slot - barW) / 2;
    const y = pad.top + plotH - h;
    ctx.fillStyle = i === bars.length - 1 ? '#1f4d3a' : '#c96f3f';
    ctx.beginPath();
    ctx.roundRect(x, y, barW, h, 5);
    ctx.fill();
    ctx.fillStyle = '#22312a';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('$' + Math.round(bar.value).toLocaleString('en-US'), x + barW / 2, y - 5);
    ctx.fillStyle = '#6b7a70';
    ctx.font = '12px sans-serif';
    ctx.fillText(bar.label, x + barW / 2, height - 8);
  });
}
