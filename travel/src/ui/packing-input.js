(function(root,make){
  if(typeof module==='object')module.exports=make(require('../../data/cities'),require('../engine/rules'));
  else root.TravelGesture=make(root.TravelData,root.TravelRules);
})(this,function(C,R){
  'use strict';
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  const shapes=Object.fromEntries(Object.entries(R.shapes).map(([type,turns])=>[type,turns.map(cells=>({
    cells,w:1+Math.max(...cells.map(c=>c[0])),h:1+Math.max(...cells.map(c=>c[1]))
  }))]));
  function grid(L){
    const cell=576/L.w;
    return {x:87,y:569-cell*L.h/2,cell,w:576,h:cell*L.h};
  }
  function position(L,it,p){
    const g=grid(L),sh=shapes[it.type][p.r];
    return {x:g.x+(p.x+sh.w/2)*g.cell,y:g.y+(p.y+sh.h/2)*g.cell};
  }
  function forecast(L,b,placed){
    const r=R.evaluate(L,placed,b);
    if(!placed[b.start]){r.score=0;r.combo=0;}
    return r;
  }
  function grab(L,b,it,r,x,y,onBoard){
    const rest={...b.placed};delete rest[it.id];
    const center=onBoard?position(L,it,b.placed[it.id]):{x,y:y-12};
    return {it,r,dx:center.x-x,dy:center.y-y,rest,base:forecast(L,b,rest),key:null};
  }
  // Same grab offset and nearest-cell magnetic radius as the suitcase demo.
  function hover(L,b,d,x,y){
    const g=grid(L),sh=shapes[d.it.type][d.r];
    d.x=x+d.dx;d.y=y+d.dy;
    let p=null;
    if(x>=g.x-13&&x<=g.x+g.w+13&&y>=g.y-13&&y<=g.y+g.h+13){
      p={x:clamp(Math.round((d.x-g.x)/g.cell-sh.w/2),0,L.w-sh.w),
        y:clamp(Math.round((d.y-g.y)/g.cell-sh.h/2),0,L.h-sh.h),r:d.r};
      if(!R.valid(L,d.rest,d.it.id,p,b.soup)){
        let best=p,dist=g.cell*.74;
        for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
          const q={x:p.x+dx,y:p.y+dy,r:p.r};
          if(!R.valid(L,d.rest,d.it.id,q,b.soup))continue;
          const at=position(L,d.it,q),away=Math.hypot(at.x-d.x,at.y-d.y);
          if(away<dist){best=q;dist=away;}
        }
        p=best;
      }
    }
    const key=p?[p.x,p.y,p.r].join('/'):'outside';
    if(d.key===key)return false;
    d.key=key;d.candidate=p;d.ok=!!p&&R.valid(L,d.rest,d.it.id,p,b.soup);
    d.preview=d.ok?forecast(L,b,{...d.rest,[d.it.id]:p}):d.base;
    d.conflict=null;
    if(!d.ok&&p&&b.soup==='red'&&R.valid(L,d.rest,d.it.id,p)){
      const other=L.pieces.find(it=>d.rest[it.id]&&['tea','noodles'].includes(it.type)&&it.type!==d.it.type);
      const cells=other&&R.contact(R.cellsOf(d.it,p),R.cellsOf(other,d.rest[other.id]));
      if(cells)d.conflict={cells,points:-1};
    }
    return true;
  }
  function tray(L){return L.pieces.filter(it=>!L.fixed[it.id]);}
  function trayPoint(L,id){
    const list=tray(L),step=Math.min(121,650/list.length),i=list.findIndex(it=>it.id===id);
    return {x:47+i*step+(step-7)/2,y:967,w:step-7};
  }
  // Short, optional demonstrations on the real boards. Nothing here constrains a legal move.
  const lessons={
    q1:[['ice',2,0,'把冰块拖到虚线框，挨着汽水就能传。']],
    q2:[['ice',0,0,'先点亮汽水，没亮的邻居不会接着传。'],['fish',1,2,'把鱼干接到汽水下面，让接力传到这里。'],
      ['cat',2,1,'把胖橘拖到鱼干旁，它会吃掉鱼干、占住那一格。'],['sock',0,2,'袜子贴鱼干，胖橘变大以后才能碰到袜子。']],
    q3:[['soda',2,0,'把汽水放到榴莲旁，看红叉在哪里断链。'],['milk',0,1,'奶茶或冰块贴榴莲，红叉就会消失。']],
    q4:[['sock',2,0,'闹钟会吵醒胖橘。用毛绒袜或掌机挨着它消音。']]
  };
  function guide(L,b){
    for(const [type,x,y,line] of lessons[L.id]||[]){
      const it=L.pieces.find(it=>it.type===type),p={x,y,r:0};
      if(!b.placed[it.id]&&R.valid(L,b.placed,it.id,p,b.soup))return {it,p,line};
    }
    return null;
  }
  function relations(L,b,it){
    const present=new Set(L.pieces.map(piece=>piece.type)),rows=[];
    const cityTypes=new Set(C.levels.filter(level=>level.city===L.city).flatMap(level=>level.pieces.map(piece=>piece.type)));
    for(const rule of C.pairs){
      if(rule.a!==it.type&&rule.b!==it.type)continue;
      const partner=it.type===rule.a?rule.b:rule.a;
      if(!cityTypes.has(partner))continue;
      const noodle=[rule.a,rule.b].includes('noodles');
      if(noodle&&b.soup==='red'&&[rule.a,rule.b].includes('tea')){
        rows.push({partner,good:false,line:'红汤面碗与茶杯不能相邻'});continue;
      }
      let note=rule.effect==='guard'?' · 先防护':rule.effect==='safeCrab'?' · 要先醉蟹':'';
      if(noodle&&rule.b==='tea')note=' · 白汤';
      if(L.windows&&[rule.a,rule.b].every(t=>['tea','pipa','umbrella'].includes(t)))note=' · 可穿窗';
      if(noodle&&b.soup==='white'&&['shrimp','roe'].includes(rule.b))note=' · 连爆 +1';
      if(noodle&&b.soup==='red'&&['pork','friedfish'].includes(rule.b))note=' · 基础分 ×1.5';
      rows.push({partner,good:true,line:rule.name+note});
    }
    for(const h of C.hazards){
      if(!cityTypes.has(h.from))continue;
      if(C.pairs.some(rule=>rule.effect==='guard'&&rule.a===it.type&&rule.b===h.from))continue;
      const targets=it.type===h.from?h.to:h.to.includes('*')||h.to.includes(it.type)?[h.from]:[];
      for(const partner of targets)if(partner==='*'||cityTypes.has(partner))rows.push({partner,good:false,line:h.name+' '+h.points+' · 未防护时'});
    }
    for(const row of rows)row.here=present.has(row.partner)||row.partner==='*';
    return rows.sort((a,b)=>Number(b.here)-Number(a.here));
  }
  return {grid,position,shapes,forecast,grab,hover,tray,trayPoint,guide,relations};
});
