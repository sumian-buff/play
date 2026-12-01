'use strict';

const BakeryView = (() => {
  const R = typeof require === 'function' ? require('./rules') : Rules;
  const T = typeof require === 'function' ? require('./track') : Track;
  const P = typeof require === 'function' ? require('./paint') : Paint;
  const { box, raised, text, line, dot, star, coin, icon, sprite, number, speed, ink, paper } = P;
  const M=typeof require==='function' ? require('./menu') : BakeryMenu;
  const colors = { cut: '#dfefc7', oven: '#ffe3a4', cream: '#ffdae0', berry: '#d3eddb', freezer:'#d5eaf4' };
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
  const shopX=i=>140+i*235, lampX=i=>112+i*58;
  function product(c,images,item,x,y,size) {
    if (item.cream>1 && !item.failed && !item.frozen) {
      for(let i=1;i<item.cream;i++) sprite(c,images,'frosted',x,y-(i-1)*size*0.20,size);
      y-=(item.cream-1)*size*0.20;
    }
    sprite(c,images,R.art[item.kind],x,y,size);
  }
  function header(c,g) {
    const s=g.s;
    text(c,'圆滚滚流水线',31,54,35,ink,'left',900);
    coin(c,347,52,15);text(c,number(s.coins),374,54,30,ink,'left',850,118);
    text(c,speed(R.rate(s)*(s.fair?4*s.fair.mult:1))+' 金/秒',609,55,23,'#586a4e','right',750,119);
    raised(c,646,28,70,52,18,paper);icon(c,'gear',681,54,0.96);hot(g,'settings',640,22,82,67);
    const x=19,y=91,w=712,h=314;
    raised(c,x,y,w,h,25,'#fff0cb','#95664e',5);
    c.save();P.shape(c,x+3,y+3,w-6,h-6,23);c.clip();
    if(g.images.street)c.drawImage(g.images.street,x,y+35,w,w*284/850);
    if (s.fair) box(c,x,y,w,h,0,'#ffb94c33');
    line(c,[{x:31,y:110},{x:190,y:129},{x:373,y:135},{x:550,y:129},{x:718,y:109}], '#815345',3);
    for(let i=0;i<10;i++) {
      const yy=119+10*Math.sin(i*Math.PI/9);
      c.save();c.globalAlpha=i<R.lights(s)||s.fair?1:0.35;
      if(i<R.lights(s)||s.fair)dot(c,lampX(i),yy,19,'#fff398ab');
      sprite(c,g.images,'lantern',lampX(i),yy,41);c.restore();
    }
    if(R.aura(s)) {
      box(c,280,148,190,28,12,'#ffe291');text(c,'网红打卡街 ×1.5',375,162,19,ink,'center');
    }
    const guestAvailable=s.route.length && !s.fair && (R.nearStore(s) || g.now()<s.guestReady);
    if (guestAvailable) hot(g,'guest',614,143,104,55);
    if (s.citySeen) hot(g,'city',658,211,63,92);
    const current=R.batch(s);
    const signature=R.quote(s,current).lead;
    for(let i=0;i<3;i++) {
      const cx=shopX(i),tier=s.shops[i],cost=R.shopCost(s,i),afford=s.coins>=cost;
      if(tier) {
        const pop=Math.sin(g.shopPop[i]*10)*g.shopPop[i]*3;
        const size=[0,143,169,187][tier]+pop;
        sprite(c,g.images,'shop'+i+'-'+tier,cx,299-size/2,size);
        if (i>0 && i===signature) {
          box(c,cx+30,266,72,25,11,'#fff3a7','#b88946',1.5);
          text(c,i===1?'奶油 ×2.5':'冰品 ×3',cx+66,279,15,ink,'center');
        }
        const count=s.fair?9:Math.min(7,tier+1+Math.floor(R.lights(s)/4)+(g.guestParade>0?3:0));
        for(let n=count-1;n>=0;n--) {
          const phase=g.time*(s.fair?5:2.6)+n;
          sprite(c,g.images,['bear','rabbit','penguin'][(i+n%R.countShops(s))%R.countShops(s)],cx-66+n*16,
            307+(n%2)*3+Math.sin(phase)*2,42);
        }
        if(g.shopPop[i]>0) for(let n=0;n<6;n++) star(c,cx+Math.cos(n)*85,250+Math.sin(n)*48,7,'#fff4a2');
      } else {
        box(c,cx-60,222,120,62,13,'#ffe9bde8','#bb9165',2);
        text(c,i===1 || s.shops[1]?'＋':'◇',cx,251,39,'#9b7751','center');
      }
      box(c,cx-105,333,210,57,13,afford?'#fff0b6':'#fff6deeF','#ad825e',2);
      text(c,R.shops[i].name,cx,350,22,ink,'center',850);
      const openable=i===0 || s.shops[i-1]>0;
      const caption=tier===3?'旗舰店':!openable?'先开草莓奶油屋':(tier?'升档 ':'开店 ')+number(cost)+' 金';
      text(c,caption,cx,375,18,afford?'#a04b28':'#745647','center',700);
      hot(g,'store/'+i,cx-109,174,218,222);
    }
    if(g.guestParade>0) {
      const x=-40+830*(1-g.guestParade/6);
      sprite(c,g.images,'bear',x,298+3*Math.sin(g.time*8),80);
    }
    if (guestAvailable) {
      const yy=163+2*Math.sin(g.time*3);
      line(c,[{x:672,y:yy+14},{x:664,y:yy+37}],'#936451',2);
      box(c,616,yy-16,101,35,17,'#f8b4a5','#aa6f55',2);
      text(c,g.now()<s.guestReady?Math.ceil((s.guestReady-g.now())/1000)+' 秒':'大食客',666,yy+2,20,ink,'center');
    }
    if (s.citySeen) {
      box(c,664,239,55,49,9,'#ffdf8c','#977150',2);text(c,'车站',692,264,18,ink,'center');star(c,708,235,7,'#fff9c6');
    }
    if(s.fair) {
      const opening=Math.min(1,10-s.fair.left);
      if(opening<1)for(let i=0;i<30;i++) {
        const side=i%2,dx=(70+i*11)*opening,py=310-(240+i*4)*opening+165*opening*opening;
        c.save();c.translate(side?727-dx:23+dx,py);c.rotate(opening*8+i);
        box(c,-4,-9,8,18,2,['#ed7997','#ffe27a','#75c6b1'][i%3]);c.restore();
      }
      for(let i=0;i<28;i++){const xx=i*47%750, yy=151+(g.time*(46+i)+i*33)%185;
        c.save();c.translate(xx,yy);c.rotate(g.time+i);box(c,-3,-6,6,12,1,['#ec6b76','#ffdf54','#65bdb2'][i%3]);c.restore();}
      for(let i=0;i<25;i++)dot(c,30+i*29,103+8*Math.sin(i/8),4+Math.sin(i+g.time*9),'#fff692');
    }
    c.restore();
  }
  function board(c,s) {
    const edge = T.size * 5;
    raised(c, T.x - 21, T.y - 20, edge + 42, edge + 40, 30, '#edc28f', '#aa7354', 7);
    box(c, T.x - 9, T.y - 9, edge + 18, edge + 18, 20, '#d6a77f');
    for (let n = 0; n < 25; n++) {
      const xx = T.x + n % 5 * T.size, yy = T.y + Math.floor(n / 5) * T.size;
      box(c, xx + 1, yy + 1, T.size - 2, T.size - 2, 11, n % 2 ? '#f8e2bf' : '#fff0d5');
      box(c, xx + 5, yy + 4, T.size - 10, 3, 1, '#fffae894');
      const label=n===12 && s.shops[1]?'金 ×2':n===4 && s.shops[2]?'双喜 +1':'';
      if (label) {
        box(c,xx+3,yy+3,T.size-6,T.size-6,12,n===12?'#ffce56':'#f5b9b3',n===12?'#c18429':'#ae6558',3);
        text(c,label,xx+T.size/2,yy+T.size-14,17,ink,'center');
      }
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
    line(c, coords, preview ? '#d4f7df' : mode==='fair' ? '#ffd34d' : '#ffacc0', 58);
    line(c, coords, preview ? '#82bfa4' : mode==='fair' ? '#e79c39' : '#cb8585', 43);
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
  function floor(c, g) {
    const s = g.s, drag = g.drag, images = g.images;
    board(c,s);
    if (s.route.length) {
      c.save(); if (g.erase || drag?.mode==='route') c.globalAlpha=0.38;
      track(c, g.belt.track, s.fair ? 'fair' : 'live', g.belt.travel); c.restore();
    }
    if ((!s.route.length || g.erase) && !(drag && drag.mode === 'route')) track(c, g.guides[R.countShops(s)-1], 'ghost', 0);
    if (drag && drag.mode === 'route') {
      track(c, drag.geom, 'preview', g.time * 1.4);
      const end = T.screen(T.point(drag.path[drag.path.length - 1]));
      if (T.cell(drag.p) === drag.path[drag.path.length - 1]) line(c, [end, drag.p], '#73b9a4', 15);
      dot(c, end.x, end.y, 12, '#fffde7'); dot(c, end.x, end.y, 6, '#428b75');
    }
    for (const [key, type] of Object.entries(s.machines)) {
      const n = Number(key), pos = T.screen(T.point(n)), pulse = g.machinePop[n] || 0;
      const moving = drag && drag.mode === 'machine' && drag.from === n;
      c.save(); if (moving) c.globalAlpha = 0.35;
      const lv=s.levels[n];
      if (lv>=5) {
        const tone=lv>=10?'#f7be37':'#c1d6ea';
        box(c,pos.x-46,pos.y-46,92,83,24,'#fff6dc88',tone,5);
        star(c,pos.x+35,pos.y-31+3*Math.sin(g.time*4),10,tone);
        if (lv>=15) for(let i=0;i<3;i++) {
          const phase=g.time*2+i*2.1;
          star(c,pos.x+45*Math.cos(phase),pos.y-8+40*Math.sin(phase),6,'#fff29a');
        }
      }
      sprite(c, images, type, pos.x, pos.y - 12 - Math.sin(pulse * Math.PI / 0.34) * 6, 103, 1 + 0.10 * Math.sin(pulse * Math.PI / 0.34));
      if(lv>=10) {
        const crownY=pos.y-43-Math.sin(g.time*3)*2;
        line(c,[{x:pos.x-13,y:crownY-7},{x:pos.x-9,y:crownY+5},{x:pos.x+9,y:crownY+5},{x:pos.x+13,y:crownY-7},{x:pos.x+5,y:crownY-3},{x:pos.x,y:crownY-12},{x:pos.x-5,y:crownY-3},{x:pos.x-13,y:crownY-7}],'#784729',5);
        text(c,'♛',pos.x,crownY-2,30,'#ffdc67','center');
      }
      if (lv>1) {box(c,pos.x+10,pos.y+21,38,23,9,lv>=10?'#ffdb70':'#f5ece0');text(c,'L'+lv,pos.x+29,pos.y+33,16,ink,'center');}
      c.restore();
    }
    if (drag && drag.mode === 'machine' && T.cell(drag.p) >= 0) {
      const n = T.cell(drag.p), p = T.screen(T.point(n));
      box(c, p.x - 56, p.y - 56, 112, 112, 17, s.machines[n] ? '#fa9f9445' : '#83cfac66', s.machines[n] ? '#cc7970' : '#509476', 4);
    }
    for(const run of g.belt.previous)for(const p of run.parcels){
      const pos=T.screen(T.at(run.track,p.d));product(c,images,p.item,pos.x,pos.y,49);
    }
    for (const p of g.belt.parcels) {
      const pos = T.screen(T.at(g.belt.track, p.d));
      const step = Math.sin(p.d * 9), hop = Math.sin(Math.PI * p.pop / 0.36);
      const item=p.item,count=item.pieces,cols=count<=4?2:3;
      for(let i=count-1;i>=0;i--) {
        const ox=count===1?0:(i%cols-(Math.min(count,cols)-1)/2)*25;
        const oy=count<=2?0:(Math.floor(i/cols)-(Math.ceil(count/cols)-1)/2)*17;
        const size=(count===1?64:43)*(1+hop*0.15);
        product(c,images,item,pos.x+ox,pos.y+oy+step*1.5-hop*5,size);
      }
    }
    const start = T.screen(T.hopper), end = T.screen(T.outlet);
    sprite(c, images, 'hopper', start.x, start.y, 78);
    if (!s.route.length && !drag) {
      box(c, start.x - 142, start.y - 16, 104, 32, 15, '#fff8eb', '#c89568');
      text(c, '面团入口', start.x - 90, start.y, 18, ink, 'center');
    }
    sprite(c,images,'gift',end.x,end.y-4,77);
    if (!s.route.length && !drag && !g.overlay) {
      const fraction = ((g.time + 0.25) % 4) / 3;
      const p = T.screen(T.at(g.ghost, Math.min(1, fraction) * g.ghost.length));
      icon(c, 'finger', p.x + 7, p.y + 15, 1.35);
    }
  }
  function controls(c,g) {
    const s=g.s,drag=g.drag;
    let hint=M.goal(s);
    if(g.notice.time>0)hint=g.notice.text;
    if(g.erase)hint='从入口画新线，接到出口时换线，旧线继续出货';
    if(g.selected)hint='点一个空格摆下'+R.config.machines[g.selected.type].name;
    if(drag?.mode==='route') {
      const p=R.batch(s,drag.path);hint=R.names[p.kind]+' ×'+p.pieces+' 份　接到礼盒后约 '+speed(R.quote(s,p).amount/R.interval(s.level))+' 金/秒';
    } else if(drag?.mode==='machine')hint=R.config.machines[drag.type].tip;
    box(c,23,421,704,54,17,'#f8e5c6','#d7b08a',2);star(c,47,448,9,'#bb7250');text(c,hint,67,449,24,ink,'left',750,642);
    button(c,g,'book','甜品图鉴',229,478,146,39,'#f7dfc1');
    button(c,g,'second','＋ 加开 2 号灶台（完整版解锁）',384,478,331,39,'#e4ddd2');
    text(c,'机器架 · 拖到格子摆放',32,1106,23,ink);
    button(c,g,'erase',g.erase?'取消重画':'擦线重画',324,1089,170,38,'#ffeccc');
    R.kinds.forEach((k,i)=>{
      const xx=24+i*141,qty=s.stock[k].length,ok=R.unlocked(s,k),cost=R.price(s,k);
      const fill=!ok?'#eae1d5':colors[k];
      raised(c,xx,1141,135,100,16,fill,qty || g.selected?.type===k?'#4d8964':'#bc9877',3);
      c.save();if(!ok)c.globalAlpha=0.45;sprite(c,g.images,k,xx+39,1176,63);c.restore();
      text(c,R.config.machines[k].name,xx+99,1176,20,ink,'center',800,64);
      text(c,qty?'可摆 ×'+qty:!ok?'第 '+(R.config.machines[k].shop+1)+' 店解锁':number(cost)+' 金',
        xx+68,1215,20,ok?'#724b36':'#77695d','center',750,120);hot(g,'rack/'+k,xx,1138,135,109);
    });
    button(c,g,'upgrade',s.level>=R.config.maxLevel?'入口已满速':'入口提速 · '+number(R.price(s,'level'))+' 金',24,1260,268,56,'#ffe0a0');
    const full=R.lights(s)===10;
    const fairLabel=s.fair?'庙会 '+Math.ceil(s.fair.left)+' 秒 · 4 倍速 / 售价 ×'+s.fair.mult:
      full?'开庙会！　售价 ×'+R.fairPrice(s):'攒灯笼 '+R.lights(s)+'/10　·　开庙会';
    button(c,g,'fair',fairLabel,308,1256,418,62,full||s.fair?'#ffb456':'#eadbc9');
    if(full&&!s.fair)sprite(c,g.images,'lantern',335,1278+Math.sin(g.time*4)*4,38);
    if(drag?.mode==='machine')sprite(c,g.images,drag.type,drag.p.x,drag.p.y-25,100);
  }
  function effects(c,g) {
    for(const e of g.effects) {
      const t=e.age/e.life;c.save();
      if(e.type==='delivery'||e.type==='spark') {
        const x=e.x+(e.tx-e.x)*t+Math.sin(t*Math.PI)*38,y=e.y+(e.ty-e.y)*t-35*Math.sin(Math.PI*t);
        if(e.type==='delivery')sprite(c,g.images,e.art,x,y,46-10*t);
        else star(c,x,y,11,'#f49fb6');
      } else {
        c.globalAlpha=Math.min(1,(1-t)*3);
        const x=e.x+e.vx*t,y=e.y+e.vy*t+(e.gravity||0)*t*t;
        if(e.type==='coin')coin(c,x,y,e.size);
        else {box(c,x-e.w/2,y-13,e.w,27,12,e.color,'#bc9573',1);text(c,e.label,x,y,17,ink,'center');}
      }
      c.restore();
    }
  }
  function modal(c,g) {
    const m=g.menu();if(!m)return;g.hits.length=0;
    box(c,0,0,750,1334,0,'#3927219c');
    const extra=m.scene?358:m.gallery?572:0,height=150+m.rows.length*54+m.actions.length*72+extra;
    const y=(1334-height)/2,x=44,w=662;
    raised(c,x,y,w,height,28,'#fff6e7','#916548',8);
    box(c,x+12,y+12,w-24,79,18,m.color||'#f6dfb8');
    sprite(c,g.images,m.scene?'lantern':m.art,x+64,y+51,78);
    text(c,m.title,x+114,y+52,36,ink,'left',850,w-149);
    let cy=y+119;
    if(m.scene){c.drawImage(g.images.coast,x+28,cy-10,w-56,(w-56)*360/640);cy+=extra;}
    if(m.gallery) {
      R.book.forEach(([id,name,hint,art],i)=>{
        const xx=x+18+i%3*209,yy=cy+Math.floor(i/3)*140,known=R.discovered(g.s,id);
        box(c,xx,yy,203,132,14,known?'#ffebcf':'#e9e0d1','#cfb69b',1);
        if(known)sprite(c,g.images,art,xx+101,yy+39,72);
        else c.drawImage(g.images.shadows,i%4*96,Math.floor(i/4)*96,96,96,xx+68,yy+6,66,66);
        text(c,known?name:'？',xx+101,yy+85,21,ink,'center',800);
        text(c,hint,xx+101,yy+112,17,'#705b4b','center',600,192);
        hot(g,'recipe/'+i,xx,yy,203,132);
      });cy+=extra;
    }
    for(const row of m.rows){
      if(Array.isArray(row)){text(c,row[0],x+28,cy,22,'#765745','left',650,315);text(c,row[1],x+w-28,cy,24,ink,'right',800,290);}
      else text(c,row,x+w/2,cy,24,ink,'center',650,w-50);
      line(c,[{x:x+26,y:cy+25},{x:x+w-26,y:cy+25}],'#eddcc7',1);cy+=54;
    }
    for(const [id,label,fill] of m.actions){button(c,g,id,label,x+32,cy-3,w-64,56,fill);cy+=72;}
  }
  function draw(c,g) {
    g.hits.length=0;c.save();
    if(g.s.fair && (g.s.fair.left>9.4 || Math.sin(g.time*7)>0.94))c.translate(Math.sin(g.time*72)*2,Math.cos(g.time*61)*1.5);
    header(c,g);floor(c,g);controls(c,g);effects(c,g);c.restore();
    if(g.overlay)modal(c,g);
  }
  return {draw,awning,shopX,lampX};
})();
if(typeof module!=='undefined')module.exports=BakeryView;
