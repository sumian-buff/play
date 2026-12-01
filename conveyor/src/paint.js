'use strict';

const Paint = (() => {
  const ink = '#50322e', paper = '#fff9e9';
  function shape(c, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function box(c, x, y, w, h, r, fill, stroke, lw = 2) {
    shape(c, x, y, w, h, r); if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
  }
  function raised(c, x, y, w, h, r, fill, edge = '#95664e', depth = 5) {
    box(c, x, y + depth, w, h, r, edge);
    box(c, x, y, w, h, r, fill, edge, 2.5);
  }
  function text(c, str, x, y, size, color = ink, align = 'left', weight = 700, max) {
    c.font = weight + ' ' + size + 'px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
    c.textAlign = align; c.textBaseline = 'middle'; c.fillStyle = color;
    if (max) c.fillText(String(str), x, y, max); else c.fillText(String(str), x, y);
  }
  function line(c, coords, color, width) {
    if (!coords.length) return;
    c.beginPath(); c.moveTo(coords[0].x, coords[0].y);
    for (let i = 1; i < coords.length; i++) c.lineTo(coords[i].x, coords[i].y);
    c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke();
  }
  function dot(c, x, y, r, color) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = color; c.fill(); }
  function star(c, x, y, r, color) {
    c.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4, len = i % 2 ? r * 0.32 : r;
      const px = x + Math.cos(a) * len, py = y + Math.sin(a) * len;
      if (i) c.lineTo(px, py); else c.moveTo(px, py);
    }
    c.closePath(); c.fillStyle = color; c.fill();
  }
  function coin(c, x, y, r) {
    dot(c, x, y, r + 1.7, '#fff9df'); dot(c, x, y, r, '#704027');
    dot(c, x, y + r * 0.04, r * 0.88, '#d68529'); dot(c, x, y - r * 0.13, r * 0.81, '#ffdc60');
    dot(c, x, y - r * 0.13, r * 0.59, '#f6ae2d'); star(c, x, y - r * 0.15, r * 0.48, '#fff7ba');
  }
  function icon(c, kind, x, y, scale = 1, color = ink) {
    c.save(); c.translate(x, y); c.scale(scale, scale);
    if (kind === 'gear') {
      for (let i = 0; i < 8; i++) { c.rotate(Math.PI / 4); box(c, -3.7, -15, 7.4, 12, 2, color); }
      dot(c, 0, 0, 12, color); dot(c, 0, 0, 5.5, paper);
    } else if (kind === 'bolt') {
      c.beginPath(); c.moveTo(1, -15); c.lineTo(-11, 3); c.lineTo(-2, 3);
      c.lineTo(-5, 15); c.lineTo(12, -5); c.lineTo(3, -5); c.closePath(); c.fillStyle = color; c.fill();
    } else if (kind === 'erase') {
      c.rotate(-0.56); box(c, -14, -8, 28, 16, 3, '#ffacca', color, 2.5); box(c, 2, -7, 10, 14, 2, '#fff4de');
    } else if (kind === 'finger') {
      c.rotate(-0.28); dot(c, 0, -14, 17, '#ffffff66');
      box(c, -6, -19, 12, 30, 6, '#fff9ee', ink, 2.8);
      box(c, -7, 1, 29, 25, 10, '#fff9ee', ink, 2.8);
      line(c, [{x: -6, y: 7}, {x: -12, y: 3}, {x: -16, y: 5}, {x: -6, y: 20}], '#fff9ee', 5);
    }
    c.restore();
  }
  function sprite(c, images, name, x, y, size, squash = 1) {
    const image = images[name]; if (!image) return;
    c.drawImage(image, x - size * squash / 2, y - size / squash / 2, size * squash, size / squash);
  }
  function number(n) {
    if (n >= 1000000) return (n / 10000).toFixed(1) + '万';
    return String(Math.floor(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }
  function speed(n) { return n < 100 ? n.toFixed(1) : String(Math.round(n)); }
  return { ink, paper, box, shape, raised, text, line, dot, star, coin, icon, sprite, number, speed };
})();
if (typeof module !== 'undefined') module.exports = Paint;

