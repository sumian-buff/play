'use strict';

// The simulation uses cell units. Rendering and hit testing use the same transform.
const Track = (() => {
  const x = 105, y = 540, size = 108;
  const point = n => ({ x: n % 5 + 0.5, y: Math.floor(n / 5) + 0.5 });
  const screen = p => ({ x: x + p.x * size, y: y + p.y * size });
  const unit = p => ({ x: (p.x - x) / size, y: (p.y - y) / size });
  const inlet = { x: 0.5, y: -0.22 }, outlet = { x: 4.5, y: 5.13 };
  const hopper = { x: inlet.x, y: -0.22 }; // Its spout meets the start of the belt.
  function cell(p) {
    const q = unit(p), col = Math.floor(q.x), row = Math.floor(q.y);
    return col >= 0 && col < 5 && row >= 0 && row < 5 ? row * 5 + col : -1;
  }
  const mix = (a, b, f) => ({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f });
  // Traverse grid boundaries in the order the pointer crossed them, even on sparse touch events.
  function crossed(a, b) {
    const u = unit(a), v = unit(b), dx = v.x - u.x, dy = v.y - u.y;
    let col = Math.floor(u.x), row = Math.floor(u.y);
    const endX = Math.floor(v.x), endY = Math.floor(v.y), cells = [];
    const stepX = Math.sign(dx), stepY = Math.sign(dy);
    let tx = dx ? ((stepX > 0 ? col + 1 : col) - u.x) / dx : Infinity;
    let ty = dy ? ((stepY > 0 ? row + 1 : row) - u.y) / dy : Infinity;
    for (let i = 0; i < 64 && (col !== endX || row !== endY); i++) {
      if (row === endY || (col !== endX && tx <= ty)) { col += stepX; tx += 1 / Math.abs(dx); }
      else { row += stepY; ty += 1 / Math.abs(dy); }
      if (col >= 0 && col < 5 && row >= 0 && row < 5) cells.push(row * 5 + col);
    }
    return cells;
  }
  function build(route, complete = true) {
    const nodes = [inlet, ...route.map(point)];
    if (complete && route.length) nodes.push(outlet);
    const samples = [{ ...inlet, d: 0 }], marks = [];
    function append(p) {
      const last = samples[samples.length - 1], dist = Math.hypot(p.x - last.x, p.y - last.y);
      if (dist > 0.00001) samples.push({ ...p, d: last.d + dist });
      return samples[samples.length - 1].d;
    }
    for (let i = 1; i < nodes.length; i++) {
      const p = nodes[i], before = nodes[i - 1], after = nodes[i + 1];
      if (!after) {
        const distance = append(p);
        if (!complete) marks.push({ cell: route[i - 1], d: distance });
        continue;
      }
      const entry = mix(p, before, 0.20), exit = mix(p, after, 0.20);
      append(entry);
      for (let j = 1; j <= 6; j++) {
        const t = j / 6, distance = append(mix(mix(entry, p, t), mix(p, exit, t), t));
        if (j === 3) marks.push({ cell: route[i - 1], d: distance });
      }
    }
    return { samples, marks, length: samples[samples.length - 1].d };
  }
  function at(track, d) {
    const a = track.samples;
    let lo = 0, hi = a.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (a[mid].d <= d) lo = mid; else hi = mid;
    }
    const span = a[hi].d - a[lo].d;
    return mix(a[lo], a[hi], span ? Math.max(0, Math.min(1, (d - a[lo].d) / span)) : 0);
  }
  return { x, y, size, screen, unit, point, inlet, outlet, hopper, cell, crossed, build, at, mix };
})();
if (typeof module !== 'undefined') module.exports = Track;

