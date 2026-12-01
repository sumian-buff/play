'use strict';

const BakeryGame = (() => {
  const R = typeof require === 'function' ? require('./rules') : Rules;
  const T = typeof require === 'function' ? require('./track') : Track;
  const F = typeof require === 'function' ? require('./factory') : Factory;
  const P = typeof require === 'function' ? require('./paint') : Paint;
  const V = typeof require === 'function' ? require('./view') : BakeryView;
  const M = typeof require === 'function' ? require('./menu') : BakeryMenu;
  const A = typeof require === 'function' ? require('./platform') : Platform;

  function create(platform, images, now = Date.now) {
    const timestamp = now(), previous = platform.load();
    const initial = previous && previous.version === 1 ? previous : R.fresh(timestamp, Math.floor(Math.random() * 10000));
    const s = R.open(initial, timestamp);
    const g = { s, images, belt: F.line(s.route), ghost: T.build(R.guide), time: 0,
      hits: [], drag: null, selected: null, erase: !!s.erasedRoute?.length, effects: [], machinePop: {},
      giftPop: 0, fountainLeft: 0, nextWave: 0, ratePop: 0, delta: 0, deltaLife: 0, celebrate: 0, notice: {text:'',time:0},
      overlay: s.offline > 0 ? {kind:'offline'} : null, rateDisplay: R.rate(s) * (s.boostLeft > 0 ? R.config.boost : 1) };
    const context = platform.canvas.getContext('2d');
    let layout, ratio, viewSize, active = true, lastFrame = null, saveIn = 1, checkDayIn = 0;
    let dirtySale = false, lastSound = -10, currentRate = g.rateDisplay;
    g.menu = () => M.menu(g);

    function note(text, time = 3) { g.notice = { text, time }; }
    function save() {
      g.s = { ...g.s, savedAt: now() };
      if (!platform.save(g.s)) note('本机存档不可用，退出后进度可能丢失', 8);
      saveIn = 3;
    }
    function sound(name, force = false) {
      if (!g.s.sound || (!force && g.time - lastSound < 0.11)) return;
      lastSound = g.time; platform.tone(name);
    }
    function resize() {
      viewSize = platform.size(); layout = A.layout(viewSize); ratio = Math.min(3, Math.max(1, viewSize.dpr));
      platform.canvas.width = Math.max(1, Math.round(viewSize.width * ratio));
      platform.canvas.height = Math.max(1, Math.round(viewSize.height * ratio)); cancel();
    }
    function local(p) { return { x: (p.x - layout.left) / layout.scale, y: (p.y - layout.top) / layout.scale }; }
    function draw() {
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.fillStyle = '#fff5df'; context.fillRect(0, 0, viewSize.width, viewSize.height);
      context.save(); context.translate(layout.left, layout.top); context.scale(layout.scale, layout.scale);
      V.awning(context, layout.top / layout.scale);
      context.beginPath(); context.rect(0, 0, 750, 1334); context.clip();
      V.draw(context, g); context.restore();
    }
    function popLabel(x, y, label, color, rise = 44) {
      g.effects = g.effects.filter(e => e.type !== 'label' || e.x !== x || e.y !== y);
      g.effects.push({ type:'label', x, y, label, color, w: Math.max(65, label.length * 19 + 15),
        vx:0, vy:-rise, life:0.75, age:0 });
    }
    function burst(major) {
      const point = T.screen(T.outlet), count = major ? 10 : 12;
      for (let i = 0; i < count; i++) {
        const spread = (i + Math.random()) / count;
        const height = (major ? 195 : 108) + Math.random() * 40;
        g.effects.push({type: i % 6 === 0 ? 'star' : 'coin', x:point.x, y:point.y - 30,
          vx: (spread - 0.68) * (major ? 335 : 220), vy: -3 * height,
          gravity: 2.6 * height, age:0, size: (major ? 15 : 12) + Math.random() * 6,
          color:'#ffdb58', life: (major ? 1 : 0.78) + Math.random() * 0.20 });
      }
    }
    function showProcess(cell, item, before) {
      const p = T.screen(T.point(cell)), topRow = cell < 5;
      g.machinePop[cell] = 0.34;
      const label = item.pieces !== before.pieces && item.kind !== 'melt' ? '切成 ' + item.pieces + ' 份' :
        item.toasted && before.kind === 'bread' && item.kind === 'bread' ? '焦香！' : V.names[item.kind];
      popLabel(p.x, p.y - (topRow ? 26 : 45), label, item.kind === 'melt' ? '#ecdcfa' : '#fff1ce', topRow ? 16 : 44);
      sound('pop');
    }
    function factoryEvent(kind, info) {
      if (kind === 'sale') {
        const p = T.screen(T.outlet); g.giftPop = 0.4;
        if (info.firstCake || (g.s.boostLeft > 0 && g.fountainLeft <= 0)) {
          g.fountainLeft = 1.5; g.nextWave = 0;
        } else if (g.fountainLeft <= 0) burst(false);
        popLabel(p.x - 81, p.y - 60, '+' + R.value(info.item), '#ffdf79');
        if (info.firstCake) { g.celebrate = 2.7; sound('cake', true); }
        else sound('coin');
        if (info.gift) note('收到奶油机！拖到烤箱后面试试', 5);
        dirtySale = true;
      }
    }
    function tick(dt) {
      if (!active || dt <= 0) return;
      g.time += dt; checkDayIn -= dt;
      if (checkDayIn <= 0) { g.s = R.calendar(g.s, now()); checkDayIn = 0.8; }
      if (!g.overlay) {
        g.s = F.advance(g.s, g.belt, dt, factoryEvent);
        F.updateQueue(g.s, g.belt, dt, showProcess);
      } else if (g.overlay.kind === 'ad') {
        g.overlay.left -= dt;
        if (g.overlay.left <= 0.00001) {
          const which = g.overlay.ad;
          g.s = R.adReward(g.s, which);
          g.overlay = which === 'skip' ? {kind:'shop', type:g.overlay.type} : null;
          note(which === 'boost' ? '全厂开足马力！' : '金币已到账'); sound('coin', true); save();
        }
      }
      if (g.fountainLeft > 0) {
        g.nextWave -= dt;
        if (g.nextWave <= 0) { burst(true); g.nextWave += 0.27; }
        g.fountainLeft = Math.max(0, g.fountainLeft - dt);
      }
      for (const e of g.effects) e.age += dt;
      g.effects = g.effects.filter(e => e.age < e.life).slice(-120);
      for (const k of Object.keys(g.machinePop)) {
        g.machinePop[k] = Math.max(0, g.machinePop[k] - dt);
        if (!g.machinePop[k]) delete g.machinePop[k];
      }
      for (const key of ['giftPop','ratePop','deltaLife','celebrate']) g[key] = Math.max(0, g[key] - dt);
      g.notice.time = Math.max(0, g.notice.time - dt);
      const target = R.rate(g.s) * (g.s.boostLeft > 0 ? R.config.boost : 1);
      if (target !== currentRate) {
        g.delta = target - currentRate; g.deltaLife = 2.5; g.ratePop = 0.65; currentRate = target;
      }
      g.rateDisplay += (currentRate - g.rateDisplay) * (1 - Math.exp(-dt * 12));
      if (Math.abs(g.rateDisplay - currentRate) < 0.035) g.rateDisplay = currentRate;
      saveIn -= dt;
      if (saveIn <= 0 || (dirtySale && (g.celebrate > 2.64 || g.s.boxes === 1))) save();
      dirtySale = false;
    }
    function frame(t) {
      if (active) {
        const stamp = Number.isFinite(t) ? t : now();
        const elapsed = lastFrame === null ? 0 : Math.max(0, (stamp - lastFrame) / 1000);
        lastFrame = stamp;
        // Cover occasional dropped frames while keeping input and particles stable after a long stall.
        let left = Math.min(0.5, elapsed);
        while (left > 0.000001) { const dt = Math.min(1 / 30, left); tick(dt); left -= dt; }
        draw();
      }
      platform.frame(frame);
    }
    function cancel() { g.drag = null; }
    function hit(p) { return g.hits.find(b => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h); }
    function resetBelt() {
      g.belt = F.line(g.s.route); g.erase = !!g.s.erasedRoute?.length; g.effects = [];
      g.giftPop = 0; g.fountainLeft = 0; g.celebrate = 0;
    }
    function placed(choice, cell) {
      const from = choice.from ?? null, type = choice.type;
      if (g.s.machines[cell]) { note('这格已有机器，换个空格'); return false; }
      let next = g.s;
      if (from === null && !next.stock[type]) {
        next = R.buy(next, type);
        if (next === g.s) { g.overlay = {kind:'shop', type}; return false; }
      }
      next = R.place(next, type, cell, from);
      if (next === g.s) return false;
      const gift = next.berryGift && !g.s.berryGift;
      g.s = next; g.selected = null; g.machinePop[cell] = 0.34; sound('pop', true);
      note(gift ? '草莓机送到了！重新画线绕过它' : '已放好' + R.config.machines[type].name, gift ? 5 : 1.1);
      save(); return true;
    }
    function down(raw) {
      if (!active) return;
      platform.unlock(); draw(); const p = local(raw), item = hit(p);
      if (item) {
        if (item.id.startsWith('rack/')) {
          const type = item.id.split('/')[1]; g.selected = null;
          g.drag = {mode:'rack', type, from:null, start:p, p}; return;
        }
        g.drag = {mode:'button', id:item.id}; return;
      }
      if (g.overlay) return;
      const n = T.cell(p), inlet = T.screen(T.hopper);
      if (g.selected && n >= 0 && !g.s.machines[n]) { placed(g.selected, n); return; }
      g.selected = null;
      if (n === 0 || Math.hypot(p.x - inlet.x, p.y - inlet.y) < 52) {
        g.drag = {mode:'route', path:[0], geom:T.build([0], false), p,
          start:p, tapMachine: n === 0 && !!g.s.machines[0] && g.s.shiftStarted};
        sound('tick'); return;
      }
      if (n >= 0 && g.s.machines[n]) g.drag = { mode:'machine', type:g.s.machines[n], from:n, start:p, p };
    }
    function move(raw) {
      const d = g.drag; if (!d || d.mode === 'button') return;
      const p = local(raw);
      if (d.mode === 'route') {
        let path = d.path;
        for (const cell of T.crossed(d.p, p)) path = R.stroke(path, cell);
        if (path !== d.path) { d.path = path; d.geom = T.build(path, path[path.length - 1] === 24); sound('tick'); }
      } else if (d.mode === 'rack' && Math.hypot(p.x - d.start.x, p.y - d.start.y) > 10) d.mode = 'machine';
      d.p = p;
    }
    function up(raw) {
      const d = g.drag; if (!d) return;
      move(raw); const p = local(raw), cell = T.cell(p); g.drag = null;
      if (d.mode === 'button') { if (hit(p)?.id === d.id) act(d.id); return; }
      if (d.mode === 'route') {
        const outlet = T.screen(T.outlet);
        if (R.valid(d.path) && (cell === 24 || Math.hypot(p.x - outlet.x, p.y - outlet.y) < 65)) {
          const next = R.setRoute(g.s, d.path);
          if (next !== g.s) { g.s = next; resetBelt(); save(); }
          g.erase = false; sound('pop', true); note('接通啦！面团出发', 1.6);
        } else if (d.tapMachine && Math.hypot(p.x - d.start.x, p.y - d.start.y) < 10) {
          g.selected = {type:g.s.machines[0],from:0};
        } else note('还差一段，从入口连到右下礼盒', 2.2);
        return;
      }
      if (d.mode === 'rack') {
        if (g.s.stock[d.type]) { g.selected = {type:d.type,from:null}; sound('tick'); }
        else g.overlay = {kind:'shop', type:d.type};
      } else if (d.from !== null && d.from !== undefined && p.y >= 1060 && p.y <= 1240) {
        g.s = R.shelve(g.s, d.from); g.selected = null; save(); note('已收回机器架');
      } else if (d.from === cell && Math.hypot(p.x - d.start.x, p.y - d.start.y) < 12) {
        g.selected = {type:d.type,from:d.from};
      } else if (cell >= 0) placed(d, cell);
    }
    function act(id) {
      g.selected = null; const m = g.overlay;
      if (id.startsWith('ad/')) {
        const ad = id.split('/')[1];
        if (!m || (ad === 'skip' && (m.kind !== 'shop' || !R.canSkip(g.s,m.type))) ||
            (ad === 'offline' && !g.s.offline) || (ad === 'boost' && m.kind !== 'boost')) return;
        g.s = {...g.s, ads:{...g.s.ads,[ad]:g.s.ads[ad]+1}};
        g.overlay = {kind:'ad',ad,left:R.config.adSeconds,type:m.type}; save(); return;
      }
      switch (id) {
        case 'settings': case 'records': case 'order': case 'shift': g.overlay = {kind:id}; break;
        case 'upgrade': g.overlay = {kind:'shop',type:'level'}; break;
        case 'close': g.overlay = null; break;
        case 'cancelAd': g.overlay = m.ad === 'offline' ? {kind:'offline'} : null; break;
        case 'boost':
          if (!g.s.route.length) note('先接通一条流水线，再来冲刺');
          else if (g.s.boostLeft > 0) note('蛋糕冲刺还剩 ' + Math.ceil(g.s.boostLeft) + ' 秒');
          else g.overlay = {kind:'boost'}; break;
        case 'erase':
          if (g.s.route.length) g.s = R.erase(g.s);
          else if (g.s.erasedRoute?.length) g.s = R.setRoute(g.s, g.s.erasedRoute);
          else { note('从左上入口起笔，沿原路回划就能擦'); break; }
          resetBelt(); g.notice.time = 0; save(); break;
        case 'collect': g.s = R.claimOffline(g.s); g.overlay = null; sound('coin', true); save(); break;
        case 'claimOrder': g.s = R.claimOrder(g.s); g.overlay = null; sound('cake', true); save(); break;
        case 'sound': g.s = {...g.s,sound:!g.s.sound}; save(); break;
        case 'buy': {
          const next = R.buy(g.s,m.type); if (next === g.s) break;
          g.s = next; g.overlay = null;
          if (m.type !== 'level') g.selected = {type:m.type,from:null};
          note(m.type === 'level' ? '入口提速啦！' : '买到了，点个空格摆下'); sound('coin',true); save(); break;
        }
        case 'newShift':
          g.s = {...R.newShift(g.s),shiftBoxes:g.s.boxes}; g.overlay = null; resetBelt(); save(); break;
      }
    }
    function hide() {
      if (!active) return;
      active = false; cancel(); save();
    }
    function show() {
      if (active) return;
      active = true; lastFrame = null; g.selected = null;
      g.s = R.open(g.s, now()); g.overlay = g.s.offline ? {kind:'offline'} : null;
      save(); resize(); draw();
    }
    resize(); save(); draw();
    platform.bind({down,move,up,cancel,hide,show,resize}); platform.frame(frame);
    return g;
  }
  async function start(platform) {
    try { return create(platform, await A.images(platform)); }
    catch (err) {
      const c = platform.canvas.getContext('2d'), size = platform.size();
      platform.canvas.width = size.width; platform.canvas.height = size.height;
      c.fillStyle = '#fff4de'; c.fillRect(0, 0, size.width, size.height);
      P.text(c, err.message || '工坊读取失败，请重新打开', size.width / 2, size.height / 2, 16, P.ink, 'center', 700, size.width - 20);
      throw err;
    }
  }
  return { start, create };
})();
if (typeof module !== 'undefined') module.exports = BakeryGame;

