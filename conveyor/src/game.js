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
    const initial = R.restore(previous,timestamp,Math.floor(Math.random()*10000));
    const {production,...progress}=initial;
    const s = R.open(progress,timestamp);
    const g = {s,images,now,belt:F.resume(s.route,production),ghost:T.build(R.guide),guides:[R.guide,R.creamRoute,R.coldRoute].map(path=>T.build(path)),time:0,hits:[],drag:null,
      selected:null,erase:false,effects:[],machinePop:{},notice:{text:'',time:0},overlay:null,shopPop:[0,0,0],guestParade:0};
    const context=platform.canvas.getContext('2d');
    let layout,ratio,viewSize,active=true,lastFrame=null,saveIn=1,checkDayIn=0,lastSound=-10;
    g.menu=()=>M.menu(g);
    function note(text,time=3) {g.notice={text,time};}
    function save() {
      g.s={...g.s,savedAt:now()};
      if (!platform.save({...g.s,production:F.checkpoint(g.belt)})) note('本机存档不可用，退出后进度可能丢失',8);
      saveIn=3;
    }
    function present() {
      if (g.overlay) return;
      if (g.s.offline>0) g.overlay={kind:'offline'};
      else if (g.s.report) g.overlay={kind:'report'};
      else if (R.cityReady(g.s) && !g.s.citySeen) {
        g.overlay={kind:'city'};g.s={...g.s,citySeen:true};save();
      }
    }
    function sound(name,force=false,pitch=1) {
      if (g.s.sound && (force || g.time-lastSound>=0.11)) {lastSound=g.time;platform.tone(name,pitch);}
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
    function burst(x,y,major) {
      const count=major ? 14 : 5;
      for (let i=0;i<count;i++) {
        g.effects.push({type:'coin',x,y,vx:(Math.random()-0.5)*(major?200:95),vy:-95-Math.random()*70,
          gravity:145,age:0,size:6+Math.random()*7,life:0.65+Math.random()*0.3});
      }
    }
    function factoryEvent(kind,info) {
      if (kind==='process') {
        const {cell,item,before}=info,p=T.screen(T.point(cell));
        g.machinePop[cell]=0.34;
        const msg=item.gold!==before.gold?'黄金砖 ×2':item.packed!==before.packed?'多装一份':
          g.s.machines[cell]==='berry' && !before.cream?'太滑站不住！':
          item.cream>before.cream?item.cream+' 层奶油':item.pieces>before.pieces?item.pieces+' 份':R.names[item.kind];
        if (!g.s.fair || Math.random()<0.45) popLabel(p.x,p.y-23,msg,'#fff2cf',20);
      } else {
        const p=T.screen(T.outlet),x=V.shopX(info.lead);
        g.effects.push({type:'delivery',art:R.art[info.item.kind],x:p.x,y:p.y,tx:x,ty:278,lead:info.lead,
          amount:info.amount,lights:info.lights,age:0,life:0.72});
        sound('coin',false,info.fair ? 1+(10-info.fair.left)*0.065 : 1);
      }
    }
    function tick(dt) {
      if (!active || dt<=0) return;
      g.time+=dt;checkDayIn-=dt;
      if (checkDayIn<=0) {g.s=R.calendar(g.s,now());checkDayIn=1;}
      const modal=g.overlay?.kind;
      const pause=['settings','records','shift','ad','offline','report','city','book','recipe','second'].includes(modal);
      if (!pause || (g.s.fair && !['offline','ad'].includes(modal))) {
        const was=g.s.fair,boxes=g.s.boxes;
        g.s=F.advance(g.s,g.belt,dt,factoryEvent);
        if (was && !g.s.fair) {
          g.drag=null;g.selected=null;g.overlay={kind:'report'};sound('cake',true);save();
        } else if (!boxes && g.s.boxes) save();
      }
      if (modal==='ad' && g.overlay?.kind==='ad') {
        g.overlay.left-=dt;
        if (g.overlay.left<=1e-8) {
          const ad=g.overlay.ad;g.s=R.adReward(g.s,ad,now());g.overlay=null;
          if (ad==='guest') g.guestParade=6;
          note('奖励已到账');sound('coin',true);save();
        }
      }
      for (const e of g.effects.slice()) {
        e.age+=dt;
        if (e.type==='delivery' && e.age>=e.life) {
          if (g.s.fair) {
            g.s.shops.forEach((tier,i)=>{if(tier)burst(V.shopX(i),191,true);});
          } else burst(e.tx,e.ty-25,false);
          popLabel(e.tx,233,'+'+P.number(e.amount),'#ffe291',32);
          g.effects.push({type:'spark',x:e.tx,y:e.ty,tx:V.lampX(Math.max(0,e.lights-1)),ty:124,life:0.36,age:0});
        }
      }
      g.effects=g.effects.filter(e=>e.age<e.life).slice(-240);
      for (const k of Object.keys(g.machinePop)) g.machinePop[k]=Math.max(0,g.machinePop[k]-dt);
      g.shopPop=g.shopPop.map(t=>Math.max(0,t-dt));g.guestParade=Math.max(0,g.guestParade-dt);
      g.notice.time=Math.max(0,g.notice.time-dt);saveIn-=dt;if(saveIn<=0)save();present();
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
    function placed(choice,cell) {
      const from=choice.from ?? null,type=choice.type;
      if (g.s.machines[cell]) {note('这格已有机器，换个空格');return false;}
      let next=g.s;
      if (from===null && !next.stock[type].length) next=R.buy(next,type);
      const result=R.place(next,type,cell,from);
      if (result===next) {if (from===null) g.overlay={kind:'shop',type};return false;}
      g.s=result;g.selected=null;g.machinePop[cell]=0.34;sound('pop',true);note('已摆好'+R.config.machines[type].name,1);save();return true;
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
          if (next !== g.s) { g.belt=F.reroute(g.belt,g.s,next.route);g.s=next;save(); }
          g.erase = false; sound('pop', true); note('接通啦！面团出发', 1.6);
        } else if (d.tapMachine && Math.hypot(p.x - d.start.x, p.y - d.start.y) < 10) {
          g.overlay={kind:'machine',cell:0};
        } else note('还差一段，从入口连到右下礼盒', 2.2);
        return;
      }
      if (d.mode === 'rack') {
        if (g.s.stock[d.type].length) { g.selected = {type:d.type,from:null}; sound('tick'); }
        else g.overlay = {kind:'shop', type:d.type};
      } else if (d.from !== null && d.from !== undefined && p.y >= 1133 && p.y <= 1250) {
        g.s = R.shelve(g.s, d.from); g.selected = null; save(); note('已收回机器架');
      } else if (d.from === cell && Math.hypot(p.x - d.start.x, p.y - d.start.y) < 12) {
        g.overlay={kind:'machine',cell};
      } else if (cell >= 0) placed(d, cell);
    }
    function act(id) {
      const m=g.overlay;g.selected=null;
      if (id.startsWith('ad/')) {
        const ad=id.split('/')[1],parent={fair:'report',offline:'offline',guest:'guest'}[ad];
        if (m?.kind!==parent || !R.canAd(g.s,ad,now())) return;
        g.s={...g.s,ads:{...g.s.ads,[ad]:g.s.ads[ad]+1}};
        g.overlay={kind:'ad',ad,left:R.config.adSeconds,parent};save();return;
      }
      if (id.startsWith('store/')) {g.overlay={kind:'store',i:Number(id.slice(6))};return;}
      if (id.startsWith('recipe/')) {g.overlay={kind:'recipe',i:Number(id.slice(7))};return;}
      switch(id) {
        case 'settings':case 'records':case 'shift':case 'book':case 'second':case 'guest':g.overlay={kind:id};break;
        case 'city': if (g.s.citySeen) g.overlay={kind:'city'};break;
        case 'upgrade':g.overlay={kind:'shop',type:'level'};break;
        case 'close':g.overlay=null;break;
        case 'cancelAd':g.overlay={kind:m.parent};break;
        case 'erase':g.erase=!g.erase;note(g.erase?'从入口画新路，接好才换线':'继续用原路线');break;
        case 'collect':g.s=R.claimOffline(g.s);g.overlay=null;sound('coin',true);break;
        case 'takeFair':g.s={...g.s,report:null};g.overlay=null;break;
        case 'fair': {
          const next=R.startFair(g.s);
          if (next===g.s) {note(!g.s.route.length?'先画线开工':'每批出货都在攒灯笼，亮满十盏就能开');break;}
          g.s=next;sound('cake',true);break;
        }
        case 'sound':g.s={...g.s,sound:!g.s.sound};break;
        case 'build': {
          const next=R.buildShop(g.s,m.i);if(next===g.s)break;
          g.s=next;g.shopPop[m.i]=1.5;g.overlay=null;
          note(next.shops[m.i]===1 ? R.shops[m.i].name+'开张啦！' : '新店面落成！',2);sound('cake',true);break;
        }
        case 'buy': {
          const next=R.buy(g.s,m.type);if(next===g.s)break;
          g.s=next;g.overlay=null;if(m.type!=='level')g.selected={type:m.type,from:null};
          sound('coin',true);break;
        }
        case 'improve': {
          const next=R.upgrade(g.s,m.cell);if(next===g.s)break;
          g.s=next;const lv=next.levels[m.cell];g.machinePop[m.cell]=0.34;
          if ([5,10,15].includes(lv)) {const p=T.screen(T.point(m.cell));burst(p.x,p.y,true);note('突破 Lv.'+lv+'！加工系数 ×'+(1+lv/5));sound('cake',true);}
          g.overlay=null;break;
        }
        case 'move':g.selected={type:g.s.machines[m.cell],from:m.cell};g.overlay=null;break;
        case 'shelve':g.s=R.shelve(g.s,m.cell);g.overlay=null;break;
        case 'newShift':g.s={...g.s,shiftStarted:false,shiftBoxes:g.s.boxes};g.erase=true;g.overlay=null;break;
      }
      present();save();
    }
    function hide() {
      if (!active) return;
      active = false; cancel(); save();
    }
    function show() {
      if (active) return;
      active = true; lastFrame = null; g.selected = null;
      g.belt.recent=[];g.s=R.open(g.s,now());g.overlay=null;present();
      save(); resize(); draw();
    }
    present();resize(); save(); draw();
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
