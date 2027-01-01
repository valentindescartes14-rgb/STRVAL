// Couche graphique STRVAL : à charger APRÈS game.js. Ne touche à aucune règle.
function poly(g, pts, fill) {
  g.fillStyle = fill; g.beginPath();
  pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]));
  g.closePath(); g.fill();
}
function glow(x, y, r, a) {
  const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, `rgba(255,170,80,${a})`); gr.addColorStop(1, 'rgba(255,170,80,0)');
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = gr;
  ctx.fillRect(x - r, y - r, 2 * r, 2 * r); ctx.restore();
}
buildBackground = function () {
  bgCanvas = document.createElement('canvas');
  bgCanvas.width = CANVAS_W; bgCanvas.height = CANVAS_H;
  const g = bgCanvas.getContext('2d');
  g.fillStyle = '#20242a'; g.fillRect(0, 0, CANVAS_W, CANVAS_H);
  const c = (x, y) => { const p = project(x, y); return [p.sx, p.sy]; };
  const a = c(0, H), b = c(W, H), d = c(W, 0), down = p => [p[0], p[1] + 34];
  poly(g, [a, b, down(b), down(a)], '#2b2928');
  poly(g, [b, d, down(d), down(b)], '#3a3735');
  poly(g, [c(0, 0), d, b, a], '#8d949b');
  g.save(); g.clip();
  for (let i = 0; i < 2600; i++) {
    const p = c(Math.random() * W, Math.random() * H);
    g.fillStyle = ['rgba(220,226,232,.16)', 'rgba(60,58,58,.10)', 'rgba(110,100,90,.08)'][i % 3];
    g.beginPath(); g.ellipse(p[0], p[1], 3 + Math.random() * 14, 2 + Math.random() * 6, 0, 0, 7); g.fill();
  }
  g.strokeStyle = 'rgba(70,60,52,.22)'; g.lineWidth = 12; g.lineCap = 'round';
  for (const [x, y] of [[1440, 220], [240, 220], [1040, 1080], [1680, 640]]) {
    g.beginPath(); g.moveTo(...c(600, 600)); g.quadraticCurveTo(...c(x, 600), ...c(x, y)); g.stroke();
  }
  g.restore();
};
isoBox = function (cx, cy, hw, vv, h, color) {
  const L = [cx - hw, cy], B = [cx, cy + vv], R = [cx + hw, cy];
  const up = (p, n) => [p[0], p[1] - n];
  const wall = (p, q, shade) => {
    const pts = [p, q, up(q, h), up(p, h)];
    poly(ctx, pts, color); poly(ctx, pts, `rgba(12,9,7,${shade})`);
    ctx.strokeStyle = 'rgba(10,8,6,.55)'; ctx.lineWidth = 1;
    for (let t = 0.2; t < 1; t += 0.2) {
      const x = p[0] + (q[0] - p[0]) * t, y = p[1] + (q[1] - p[1]) * t;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - h); ctx.stroke();
    }
    for (const t of [0.3, 0.7]) {
      const x = p[0] + (q[0] - p[0]) * t, y = p[1] + (q[1] - p[1]) * t - h * 0.45;
      ctx.fillStyle = '#ffb45c'; ctx.fillRect(x - 2, y - 4, 4, 7); glow(x, y, 14, 0.35);
    }
  };
  wall(L, B, 0.55); wall(B, R, 0.3);
  const T = [cx, cy - vv - h], l = up(L, h), b = up(B, h), r = up(R, h), top = [cx, cy - h - 12];
  poly(ctx, [l, T, top], '#aeb4b9'); poly(ctx, [T, r, top], '#c3c8cd');
  poly(ctx, [l, b, top], '#45433d'); poly(ctx, [b, r, top], '#5a554c');
};
const unitBase = drawUnit, enemyBase = drawEnemy, renderBase = render;
function bigger(fn) {
  return function (e) {
    const p = project(e.x, e.y);
    ctx.save(); ctx.translate(p.sx, p.sy); ctx.scale(1.4, 1.4); ctx.translate(-p.sx, -p.sy);
    fn(e); ctx.restore();
  };
}
drawUnit = bigger(unitBase); drawEnemy = bigger(enemyBase);
render = function () {
  renderBase();
  ctx.fillStyle = 'rgba(14,20,34,.28)'; ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  for (const b of state.buildings) { const p = project(b.x, b.y); glow(p.sx, p.sy - 10, b.radius * 2.2, 0.22); }
  for (const u of state.units) { const p = project(u.x, u.y); glow(p.sx, p.sy - 16, 18, 0.18); }
  ctx.fillStyle = 'rgba(235,240,245,.55)';
  for (let i = 0; i < 90; i++) ctx.fillRect((i * 137 + state.time * 14) % CANVAS_W, (i * 89 + state.time * (22 + i % 5 * 6)) % CANVAS_H, 2, 2);
};
buildBackground();
