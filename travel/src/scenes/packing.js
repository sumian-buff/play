(function(root,make){
  if(typeof module==='object')module.exports=make(require('../../data/cities'),require('../engine/rules'),require('../../data/stars'),require('../ui/packing-input'),require('../ui/case-art'),require('../ui/reaction-show'));
  else root.TravelPacking=make(root.TravelData,root.TravelRules,root.TravelStars,root.TravelGesture,root.TravelCaseArt,root.TravelShow);
})(this,function(C,R,S,P,CaseArt,Show){
  'use strict';
  function consequence(L,b,e,kind){
    const result=Show.appearance(e,L.pieces)?.label;
    if(kind==='guard')return result+' · 邻居接力照常';
    if(kind==='block')return result?result+' · 扣分断链':e.name==='蟹钳扎手'?C.crabHint:'嫌弃冒泡，邻居的接力中断';
    if(e.growth)return '胖橘吃下鱼干，占住鱼干那格，再碰新邻居';
    if(e.window)return '茶、伞、琵琶隔着花窗也能接力';
    const from=L.pieces.find(it=>it.id===e.from).type,to=L.pieces.find(it=>it.id===e.to).type;
    if(e.name==='雨打花窗，持螯赏秋')return '收伞坐在花窗边，听雨声，剥一只醉蟹';
    const topping=from==='noodles'?to:to==='noodles'?from:null;
    const boost=C.orders[b.soup]?.boost[topping];
    if(boost?.multiplier)return result+' · 基础分 ×'+boost.multiplier;
    if(boost?.combo)return result+' · 连锁额外 +'+boost.combo;
    return result||C.items[from].name+'　→　'+C.items[to].name;
  }
  function charge(d,r,targets,now,pulseAt){
    const {text,line,box,green,gold}=d;
    const age=Math.min(1,Math.max(0,(now-pulseAt)/340)),pop=Math.sin(Math.PI*age)*(1-age);
    text('预计得分  '+r.score,51,152-pop*5,30+5*pop,green,'left',true);
    text('⚡ 预计连爆 ×'+r.combo,697,152-pop*5,29+5*pop,green,'right',true);
    const x=54,y=185,w=640,max=targets[2],fill=w*Math.min(1,r.score/max);
    box(x,y,w,18,'#ddc9a7',9);
    if(fill>1){
      box(x,y-pop*2,fill,18+4*pop,'#6cab79',Math.min(9,fill/2));
      if(pop>.05)d.circle(x+fill-3,y+9,3+pop*5,'#f7e3a2');
    }
    targets.forEach((v,i)=>{
      const at=x+w*v/max;line(at,y-4,at,y+21,'#91754e',2);
      text('★'.repeat(i+1)+' '+v,at,y+40,20,r.score>=v?gold:'#78644e',i===2?'right':'center',true);
    });
  }
  function observation(d,L,b,ui){
    const {it,x:tapX,y:tapY}=ui.observe,rows=P.relations(L,b,it);
    const story=C.items[it.type].story;
    const w=588,h=71+rows.length*43+52+(story?37:0),x=Math.max(25,Math.min(725-w,tapX-w/2));
    const y=Math.max(241,Math.min(905-h,tapY-18-h));
    d.box(x,y+4,w,h,'#b99b75',19);d.box(x,y,w,h,'#fff9e9',19,'#ac8c63');d.hit('bubble',x,y,w,h);
    d.text('观察 · '+C.items[it.type].name,x+20,y+32,30,d.ink,'left',true);
    d.text('×',x+w-32,y+32,37,d.ink,'center');d.hit('unobserve',x+w-65,y,65,65);
    rows.forEach(({partner,good,line,here},i)=>{
      const py=y+72+i*43;
      d.box(x+12,py-18,w-24,38,i%2?'#f7edd9':'#f4e6cd',8);
      d.text(good?'＋':'−',x+31,py,25,good?d.green:d.red,'center',true);
      if(partner!=='*')d.sprite(L.pieces.find(piece=>piece.type===partner)?.art||partner,x+50,py-18,39,37);
      d.text(partner==='*'?'除黄酒外的邻居':C.items[partner].name+(here?'':' · 他站'),x+96,py,22,here?d.ink:'#887b66','left',false,155);
      d.text(line,x+267,py,21,good?d.green:d.red,'left',true,w-281);
    });
    if(story)d.text(story,x+20,y+h-67,20,d.green,'left',false,w-40);
    d.text(L.fixed[it.id]?'已缝在箱内':'点一下转向，拖动可装箱',x+w-20,y+h-27,20,'#826b53','right');
  }
  function create(d,images){
    const art=CaseArt.create(d,images);
    function drawResult(b,show,now){art.resultBox(C.levelFor(b.id,b.soup),b,show,now);}
    function draw(s,ui,now){
      const b=s.box,L=C.levelFor(b.id,b.soup),g=P.grid(L),su=!!s.trip,show=ui.show,drag=ui.drag;
      const r=drag?.preview||ui.prediction,targets=S.rows[b.soup?b.id+'-'+b.soup:b.id].targets;
      if(su){d.box(8,13,734,1305,'#f6e3c9',21);for(let i=0;i<6;i++)d.leaf(28+(i*139+Math.sin(now/1600+i)*18)%700,66+((now/70+i*159)%1170),.67,now/2300+i);}
      d.text((su?'苏州 · 秋日红枫':'晴湾市 · 本城漫游')+(b.soup?'　/　'+C.orders[b.soup].label:''),50,49,24,d.green,'left',true);
      d.text(L.name,48,99,37,d.ink,'left',true,468);
      if(!show)d.button('pause','歇一会',566,26,138,49,'paper');
      d.text(su?'今日余下 '+Math.ceil(s.trip.remaining/60000)+' 分钟':Object.keys(b.placed).length+' / '+L.pieces.length+' 件',695,102,23,'#80684e','right');
      if(show){if(show.combo)art.comboCounter(show);}
      else charge(d,r,targets,now,ui.pulseAt);
      const guide=show?null:P.guide(L,b);
      if(!show)for(let y=0;y<L.h;y++)for(let x=0;x<L.w;x++){
        if(!R.pocket(L,x,y))d.hit('cell',g.x+x*g.cell,g.y+y*g.cell,g.cell,g.cell,{x,y});
      }
      art.board(L,b,ui,r,now,guide);
      if(show){
        if(show.time>=show.rushAt){art.finale(show);return;}
        const beat=show.beats[show.index],e=beat?.e;
        const name=e&&show.phase>=.35?(e.window?'穿过花窗 · ':'')+e.name:beat?.kind==='start'?'⚡ 起点点亮':'搭扣合上了…';
        d.text(name,375,977,43,d.ink,'center',true,651);
        if(e&&show.phase>=.35)d.text(consequence(L,b,e,beat.kind),375,1036,25,d.green,'center',false,660);
        d.text('轻点屏幕，快进到总分',375,1207,23,'#80684e','center');return;
      }
      const selected=L.pieces.find(it=>it.id===ui.selected);
      d.box(46,921,658,105,'#faefda',19,'#d5bf9e');
      for(const it of P.tray(L)){
        const {x,y,w}=P.trayPoint(L,it.id),placed=b.placed[it.id],angle=placed?.r??ui.turns[it.id]??0;
        if(drag?.it!==it){
          const tilt=(parseInt(it.id,16)%2?1:-1)*.065;
          art.sticker(it.art||it.type,x,y-8,w*.88,74,angle*Math.PI/2+tilt,1,placed ? .52 : 1);
        }
        d.text(C.items[it.type].name,x,1005,18,placed?'#8f826e':d.ink,'center',ui.selected===it.id,w-3);
        d.hit('tray',x-w/2,924,w,96,it.id);
      }
      d.button('inspect','？ 看邻居',46,1043,197,62,selected?'paper':'off');
      d.button('remove','拿出来',264,1043,197,62,selected&&b.placed[selected.id]&&!L.fixed[selected.id]?'paper':'off');
      d.button('starter','ϟ 设为起点',482,1043,220,62,L.freeStart&&b.placed[ui.selected]?'paper':'off');
      let words=guide?.line||(L.id==='q1'?'点亮的才会接着传。合盖看看汽水怎样碰到鱼干。':L.hint);
      if(drag){
        if(drag.conflict)words=C.redTeaHint;
        else if(!drag.ok)words=drag.candidate?'这里装不下，试试挪动或旋转':'把行李拖进箱子，看看能接上谁。';
        else{
          const touches=e=>e.from===drag.it.id||e.to===drag.it.id;
          const bad=r.penalties.find(touches),good=r.events.find(touches),guard=r.guards.find(touches);
          words=bad?'接力中断 · '+bad.name+' '+bad.points+' 分':guard?'先防护 · '+guard.name:good?'接通 · '+good.name+'　+'+good.points+' 分':'放在这里，尚未接通起点。';
        }
      }
      d.text(L.freeStart?'轻点转向 · 长按选好物件，再点「设为起点」':'轻点转向 · 长按或点「？」看邻居',375,1118,18,'#80684e','center');
      d.text(words,375,1143,24,drag?.conflict||drag?.preview?.penalties.length?d.red:d.green,'center',true,660);
      const ready=R.complete(L,b.placed,b.soup);
      d.button('close',ready?'合盖连爆':'合盖 · 还差 '+(L.pieces.length-Object.keys(b.placed).length)+' 件',47,1167,656,81,ready?'green':'off');
      if(!drag&&!ui.observe&&guide){
        const from=P.trayPoint(L,guide.it.id),end=P.position(L,guide.it,guide.p);
        const k=Math.max(0,Math.min(1,((now%2500)-250)/1500)),ease=k*k*(3-2*k);
        art.hand(from.x+(end.x-from.x)*ease,from.y+(end.y-from.y)*ease+15);
      }
      if(ui.observe)observation(d,L,b,ui);
    }
    return {draw,drawResult};
  }
  return {create,grid:P.grid,tray:P.tray};
});
