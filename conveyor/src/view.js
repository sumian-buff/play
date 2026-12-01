'use strict';

const BakeryView = (() => {
  const R = typeof require === 'function' ? require('./rules') : Rules;
  const T = typeof require === 'function' ? require('./track') : Track;
  const P = typeof require === 'function' ? require('./paint') : Paint;
  const { box, raised, text, line, dot, star, coin, icon, sprite, number, speed, ink, paper } = P;
  const colors = { cut: '#dfefc7', oven: '#ffe3a4', cream: '#ffdae0', berry: '#d3eddb' };
  const names = { dough: '小面团', bread: '金面包', frosted: '奶油包', cake: '草莓蛋糕', melt: '奶油塌了' };
  function hot(g, id, x, y, w, h) { g.hits.push({ id, x, y, w, h }); }
  function button(c, g, id, label, x, y, w, h, fill = '#ffce72') {
    raised(c, x, y, w, h, 17, fill); text(c, label, x + w / 2, y + h / 2, 24, ink, 'center', 800, w - 20);
    hot(g, id, x, y, w, h);
  }
  function awning(c, bleed) {
    const top = -bleed - 16;
    for (let i = 0; i < 15; i++) {
      const x = i * 50;
      box(c, x, top + 3, 50, 21 - top, 11, '#dfb48e');
      box(c, x, top, 50, 21 - top, 11, i % 2 ? '#fff4dc' : '#ffb5bc');
    }
  }
  function header(c, g) {
    const s = g.s, displayedRate = g.rateDisplay;
    sprite(c, g.images, 'cake', 81, 75, 100);
    text(c, '圆滚滚流水线', 142, 76, 45, ink, 'left', 900);
    const day = Math.max(1, R.dayIndex(s.daily.key) - R.dayIndex(s.firstDay) + 1);
    box(c, 475, 53, 143, 45, 22, '#f4e4ca');
    text(c, '营业第 ' + day + ' 天', 546, 76, 21, '#785541', 'center');
    raised(c, 644, 44, 65, 59, 22, paper, '#ad8064', 4); icon(c, 'gear', 677, 73, 1.13);
    hot(g, 'settings', 636, 37, 82, 75);
    raised(c, 37, 119, 676, 94, 23, '#fff8e7', ink, 4);
    box(c, 47, 128, 375, 76, 16, '#ffedc5');
    box(c, 432, 128, 271, 76, 16, '#f9e7cf');
    text(c, '每秒收益', 66, 146, 20, '#775139');
    coin(c, 83, 181, 16);
    const pul = 1 + Math.sin(Math.PI * Math.min(1, g.ratePop / 0.65)) * 0.15;
    c.save(); c.translate(112, 180); c.scale(pul, pul);
    text(c, speed(displayedRate), 0, 0, 44, ink, 'left', 900, 185); c.restore();
    if (s.boostLeft > 0) {
      box(c, 311, 162, 90, 33, 14, '#bfe2bb'); text(c, '×5 速', 356, 179, 18, '#355748', 'center');
    } else if (g.deltaLife > 0) {
      text(c, (g.delta > 0 ? '+' : '') + speed(g.delta), 313, 180, 23, g.delta > 0 ? '#396e47' : '#964a3a', 'left', 750, 96);
    }
    text(c, '我的金币', 454, 146, 20, '#775139'); coin(c, 469, 181, 16);
    text(c, number(s.coins), 499, 181, 37, ink, 'left', 850, 185);
    const d = s.daily;
    raised(c, 43, 230, 664, 44, 16, '#e0f0d6', '#91a378', 3);
    star(c, 69, 252, 10, '#649673'); text(c, '今日订单', 91, 252, 21, '#456747');
    text(c, d.name, 228, 252, 21);
    text(c, d.claimed ? '已交单' : d.count >= d.target ? '领奖励' : d.count + ' / ' + d.target, 643, 252, 21, '#456747', 'right');
    text(c, '›', 678, 250, 31, '#547957', 'center'); hot(g, 'order', 39, 223, 674, 58);
  }
  function board(c) {
    const edge = T.size * 5;
    raised(c, T.x - 21, T.y - 20, edge + 42, edge + 40, 30, '#edc28f', '#aa7354', 7);
    box(c, T.x - 9, T.y - 9, edge + 18, edge + 18, 20, '#d6a77f');
    for (let n = 0; n < 25; n++) {
      const xx = T.x + n % 5 * T.size, yy = T.y + Math.floor(n / 5) * T.size;
      box(c, xx + 1, yy + 1, T.size - 2, T.size - 2, 11, n % 2 ? '#f8e2bf' : '#fff0d5');
      box(c, xx + 5, yy + 4, T.size - 10, 3, 1, '#fffae894');
      dot(c, xx + T.size / 2, yy + T.size / 2, 3, '#d8b99a');
    }
    for (const x of [T.x - 9, T.x + edge + 9]) for (const y of [T.y - 7, T.y + edge + 7]) dot(c, x, y, 3.5, '#a97d60');
  }
  function track(c, geom, mode, travel) {
    const coords = geom.samples.map(T.screen);
    if (mode === 'ghost') {
      c.setLineDash([8, 13]); line(c, coords, '#c89f79', 5); c.setLineDash([]); return;
    }
    const preview = mode === 'preview';
    line(c, coords, preview ? '#559984' : '#4a2c2a', 66);
    line(c, coords, preview ? '#d4f7df' : '#f6bd69', 58);
    line(c, coords, preview ? '#82bfa4' : '#a3877c', 43);
    if (!preview) {
      for (const {d} of geom.marks) {
        const a = T.screen(T.at(geom, d)), b = T.screen(T.at(geom, d + 0.02));
        const angle = Math.atan2(b.y - a.y, b.x - a.x);
        const x = a.x - Math.sin(angle) * 26, y = a.y + Math.cos(angle) * 26;
        dot(c, x, y, 6.8, '#815036'); dot(c, x, y - 0.8, 4.9, '#ffcc53'); dot(c, x - 1.2, y - 2.3, 2.2, '#fff2ac');
      }
    }
    for (let d = (travel % 0.38); d < geom.length; d += 0.38) {
      const a = T.screen(T.at(geom, d)), b = T.screen(T.at(geom, d + 0.015));
      const angle = Math.atan2(b.y - a.y, b.x - a.x);
      c.save(); c.translate(a.x, a.y); c.rotate(angle);
      line(c, [{x:-4,y:-10},{x:3,y:0},{x:-4,y:10}], preview ? '#e9ffea' : '#fff1d6', 3.5); c.restore();
    }
  }
  function giftRays(c, end, g) {
    const major = g.fountainLeft > 0, height = major ? 202 : 109;
    c.save(); c.translate(end.x, end.y - 26);
    c.globalAlpha = major ? Math.min(1, g.fountainLeft * 5) * (0.85 + 0.15 * Math.sin(g.time * 11)) : g.giftPop / 0.4;
    const glow = c.createLinearGradient(0, 0, 0, -height);
    glow.addColorStop(0, '#fff8bd'); glow.addColorStop(0.46, '#ffe377c2'); glow.addColorStop(1, '#ffe87c00');
    c.fillStyle = glow;
    for (let i = 0; i < 7; i++) {
      const angle = (i - 3.5) * 0.23, reach = height * (i % 2 ? 1 : 0.85);
      c.beginPath(); c.moveTo(0, 0);
      c.lineTo(Math.sin(angle - 0.045) * reach, -Math.cos(angle - 0.045) * reach);
      c.lineTo(Math.sin(angle + 0.045) * reach, -Math.cos(angle + 0.045) * reach);
      c.closePath(); c.fill();
    }
    c.restore();
  }
  function cakeRush(c, g) {
    const track = g.belt.track, age = 2.7 - g.celebrate;
    const start = track.marks.reduce((d, m) => g.s.machines[m.cell] === 'berry' ? Math.max(d, m.d) : d, track.length - 2.5);
    const length = track.length - start;
    const count = Math.min(4, Math.ceil(length / 0.55));
    for (let i = 0; i < count; i++) {
      const progress = age / 0.96 - i * 0.55 / length;
      if (progress <= 0 || progress >= 1) continue;
      const d = track.length - length * (1 - progress), pos = T.screen(T.at(track, d));
      const size = Math.min(1, progress * 9, (1 - progress) * 12) * 63;
      sprite(c, g.images, 'cake', pos.x, pos.y, size);
    }
  }
  function floor(c, g) {
    const s = g.s, drag = g.drag, images = g.images;
    board(c);
    if (s.route.length && !g.erase) {
      c.save(); if (drag && drag.mode === 'route') c.globalAlpha = 0.28;
      track(c, g.belt.track, 'live', g.belt.displayTravel); c.restore();
    }
    if (!s.route.length && !(drag && drag.mode === 'route')) track(c, g.ghost, 'ghost', 0);
    if (drag && drag.mode === 'route') {
      track(c, drag.geom, 'preview', g.time * 1.4);
      const end = T.screen(T.point(drag.path[drag.path.length - 1]));
      if (T.cell(drag.p) === drag.path[drag.path.length - 1]) line(c, [end, drag.p], '#73b9a4', 15);
      dot(c, end.x, end.y, 12, '#fffde7'); dot(c, end.x, end.y, 6, '#428b75');
    }
    for (const [key, type] of Object.entries(s.machines)) {
      const n = Number(key), pos = T.screen(T.point(n)), pulse = g.machinePop[n] || 0;
      const active = s.route.includes(n), moving = drag && drag.mode === 'machine' && drag.from === n;
      c.save(); if (moving) c.globalAlpha = 0.35;
      if (!active && type === 'berry' && !s.firstCake) {
        c.setLineDash([5, 6]); box(c, pos.x - 50, pos.y - 49, 100, 98, 22, '#fffaf094', '#d68b7e', 2.5); c.setLineDash([]);
      }
      sprite(c, images, type, pos.x, pos.y - 12 - Math.sin(pulse * Math.PI / 0.34) * 6, 103, 1 + 0.10 * Math.sin(pulse * Math.PI / 0.34));
      c.restore();
    }
    if (drag && drag.mode === 'machine' && T.cell(drag.p) >= 0) {
      const n = T.cell(drag.p), p = T.screen(T.point(n));
      box(c, p.x - 56, p.y - 56, 112, 112, 17, s.machines[n] ? '#fa9f9445' : '#83cfac66', s.machines[n] ? '#cc7970' : '#509476', 4);
    }
    for (const p of g.belt.queue) {
      const pos = T.screen(T.at(g.belt.track, p.d));
      const step = Math.sin(p.d * 9), hop = Math.sin(Math.PI * p.pop / 0.36);
      const count = p.item.pieces;
      for (let i = count - 1; i >= 0; i--) {
        const ox = count === 1 ? 0 : ((i % 2) - 0.5) * 31;
        const oy = count > 2 ? ((i >> 1) - 0.5) * 21 : 0;
        sprite(c, images, p.item.kind, pos.x + ox, pos.y + 4 + step * 1.4 + oy - hop * 10, (count === 1 ? 67 : 46) * (1 + hop * 0.22));
      }
    }
    const start = T.screen(T.hopper), end = T.screen(T.outlet);
    sprite(c, images, 'hopper', start.x, start.y, 78);
    if (!s.route.length && !drag) {
      box(c, start.x + 46, start.y - 16, 104, 32, 15, '#fff8eb', '#c89568');
      text(c, '面团入口', start.x + 98, start.y, 18, ink, 'center');
    }
    if (g.giftPop > 0 || g.fountainLeft > 0) giftRays(c, end, g);
    if (g.celebrate > 0) cakeRush(c, g);
    const bounce = Math.sin(g.giftPop / 0.4 * Math.PI);
    sprite(c, images, 'gift', end.x, end.y - 9 - bounce * 5, 95, 1 + bounce * 0.12);
    if (!s.route.length && !drag && !g.overlay) {
      const fraction = ((g.time + 0.25) % 4) / 3;
      const p = T.screen(T.at(g.ghost, Math.min(1, fraction) * g.ghost.length));
      icon(c, 'finger', p.x + 7, p.y + 15, 1.35);
    }
  }
  function controls(c, g) {
    const s = g.s, drag = g.drag;
    let hint = '从面团入口出发，一笔画到礼盒';
    if (s.route.length) hint = !s.creamGift ? '开炉啦！等第一份面包进礼盒' :
      !s.berryGift ? '把赠送的奶油机拖到烤箱后面' :
      !s.firstCake ? '从入口重画，挤完奶油再绕过草莓机' : '再加一台切刀，试试一炉出几份';
    if (g.erase) hint = '重新从入口画，松手接到礼盒就开工';
    if (drag && drag.mode === 'route') {
      const p = R.batch(drag.path, s.machines);
      hint = names[p.kind] + ' ×' + p.pieces + '    常速 ' + speed(R.value(p) / R.interval(s.level)) + ' 金币/秒';
    } else if (drag && drag.mode === 'machine') {
      const n = T.cell(drag.p);
      hint = R.config.machines[drag.type].tip;
      if (s.route.length && n >= 0 && !s.machines[n]) {
        const testLayout = { ...s.machines };
        if (drag.from != null) delete testLayout[drag.from];
        testLayout[n] = drag.type;
        hint = '放在这里   ' + speed(R.rate(s)) + ' → ' + speed(R.rate(s, s.route, testLayout)) + ' 金币/秒';
      }
    }
    else if (g.selected) hint = '点一个空格，放下' + R.config.machines[g.selected.type].name;
    else if (g.notice.time > 0) hint = g.notice.text;
    text(c, hint, 49, 1025, 22, '#745143', 'left', 750, 510);
    box(c, 37, 1061, 676, 177, 25, '#f5dec2', '#c0916d', 2.5);
    text(c, '机器架', 59, 1086, 25, ink, 'left', 850);
    const canPlace = R.kinds.some(type => s.stock[type] > 0 || s.coins >= R.price(s, type));
    text(c, canPlace ? '拖到格子上' : '点卡查看价格', 160, 1087, 17, '#7b594b');
    box(c, 525, 1066, 171, 38, 15, '#fff8e7', '#b89172');
    icon(c, 'erase', 547, 1086, 0.76);
    text(c, g.erase ? '取消重画' : '擦线重画', 620, 1086, 19, ink, 'center'); hot(g, 'erase', 515, 1058, 192, 52);
    R.kinds.forEach((type, i) => {
      const x = 49 + i * 165, stock = s.stock[type], cost = R.price(s, type);
      const affordable = s.coins >= cost, muted = !stock && !affordable;
      const selected = g.selected?.type === type && g.selected.from === null;
      raised(c, x, 1111, 156, 116, 17, stock ? '#edf8e3' : muted ? '#f2e8d9' : '#fff8eb',
        stock ? '#50866a' : muted ? '#c4ab91' : '#b88855', 3);
      box(c, x + 7, 1117, 142, 65, 12, muted ? '#e6d7c5' : colors[type]);
      c.save();
      if (muted) c.globalAlpha = 0.58;
      const lift = stock ? 1.8 * Math.sin(g.time * 4) : 0;
      sprite(c, g.images, type, x + 78, 1146 - lift, 78);
      c.restore();
      if (selected) box(c, x + 4, 1115, 148, 108, 14, null, '#4a8860', 2);
      if (stock > 0) {
        box(c, x + 112, 1113, 37, 27, 12, '#428a72');
        text(c, '×' + stock, x + 130, 1127, 16, '#fff', 'center', 800, 33);
      }
      text(c, R.config.machines[type].name, x + 78, 1192, 20, muted ? '#796757' : ink, 'center');
      const priceLabel = (affordable ? '可买 · ' : '需 ') + number(cost) + ' 金';
      text(c, stock ? '可摆放' : priceLabel, x + 78, 1214, 17, stock ? '#346a52' : muted ? '#766455' : '#825019', 'center', 750, 142);
      hot(g, 'rack/' + type, x, 1108, 157, 125);
    });
    button(c, g, 'upgrade', s.level >= R.config.maxLevel ? '入口已满级' : '入口提速  ·  ' + number(R.price(s, 'level')) + ' 金', 38, 1257, 329, 58, '#ffe0a0');
    button(c, g, 'boost', s.boostLeft > 0 ? '全厂加速中  ' + Math.ceil(s.boostLeft) + ' 秒' : '全厂 5 倍速  ▸', 383, 1257, 329, 58, '#b9dfbe');
    if (drag && drag.mode === 'machine') sprite(c, g.images, drag.type, drag.p.x, drag.p.y - 25, 111);
  }
  function effects(c, g) {
    for (const e of g.effects) {
      if (e.type === 'label') continue;
      const t = e.age / e.life;
      c.save(); c.globalAlpha = Math.max(0, Math.min(1, (1 - t) * 3));
      const x = e.x + e.vx * t, y = e.y + e.vy * t + (e.gravity || 0) * t * t;
      if (e.type === 'coin') {
        c.translate(x, y); c.rotate(-0.35 + t * 0.7); c.scale(0.76 + 0.20 * Math.cos(7 * t), 1);
        coin(c, 0, 0, e.size * (1 - 0.16 * t));
      } else {
        star(c, x, y, e.size, '#fffaf0'); star(c, x, y, e.size * 0.75, e.color);
      }
      c.restore();
    }
    for (const e of g.effects) {
      if (e.type !== 'label') continue;
      const t = e.age / e.life, y = e.y + e.vy * t;
      c.save(); c.globalAlpha = Math.min(1, (1 - t) * 3);
      box(c, e.x - e.w / 2, y - 17, e.w, 32, 13, e.color, '#976f53', 1.5);
      text(c, e.label, e.x, y, 19, ink, 'center', 850);
      c.restore();
    }
    if (g.celebrate > 0) {
      const age = 2.7 - g.celebrate;
      const scale = 1 - 0.15 * Math.exp(-age * 8) * Math.cos(age * 18);
      c.save(); c.translate(431, 316); c.scale(scale, scale);
      raised(c, -215, -27, 430, 54, 24, '#ffe3a2', '#9f6141', 4);
      box(c, -206, -20, 412, 39, 18, null, '#fff3cc', 2);
      star(c, -179, 0, 12, '#c5772e'); star(c, 179, 0, 12, '#c5772e');
      text(c, '第一盒草莓蛋糕出炉！', 0, 0, 29, ink, 'center', 850);
      c.restore();
    }
  }
  function modal(c, g) {
    const m = g.menu(); if (!m) return;
    g.hits.length = 0;
    box(c, 0, 0, 750, 1334, 0, '#39272196');
    const height = 163 + m.rows.length * 54 + m.actions.length * 69;
    const y = Math.round((1334 - height) / 2), x = 71, w = 608;
    raised(c, x, y, w, height, 31, '#fff6e7', '#916548', 9);
    box(c, x + 12, y + 11, w - 24, 83, 20, m.color || '#f9d9b3');
    sprite(c, g.images, m.art || 'cake', x + 65, y + 52, 86);
    text(c, m.title, x + 122, y + 53, 36, ink, 'left', 850, w - 153);
    let cy = y + 129;
    for (const row of m.rows) {
      if (Array.isArray(row)) {
        text(c, row[0], x + 36, cy, 22, '#745647'); text(c, row[1], x + w - 34, cy, 24, ink, 'right', 800, 330);
      } else text(c, row, x + w / 2, cy, 23, '#68483d', 'center', 650, w - 52);
      line(c, [{x:x+30,y:cy+25},{x:x+w-30,y:cy+25}], '#efdec8', 1.5); cy += 54;
    }
    for (const action of m.actions) {
      button(c, g, action[0], action[1], x + 33, cy - 4, w - 66, 54, action[2] || '#ffce82'); cy += 69;
    }
  }
  function draw(c, g) {
    g.hits.length = 0;
    header(c, g); floor(c, g); controls(c, g); effects(c, g); if (g.overlay) modal(c, g);
  }
  return { draw, names, awning };
})();
if (typeof module !== 'undefined') module.exports = BakeryView;

