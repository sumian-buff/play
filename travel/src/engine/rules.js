(function(root,make){
  if(typeof module==='object')module.exports=make(require('../../data/cities'));
  else root.TravelRules=make(root.TravelData);
})(this,function(C){
  'use strict';
  const shapes={};
  for(const [type,item] of Object.entries(C.items)){
    let cells=item.shape;
    shapes[type]=[];
    for(let i=0;i<4;i++){
      shapes[type].push(cells);
      const rotated=cells.map(([x,y])=>[-y,x]);
      const left=Math.min(...rotated.map(c=>c[0])),top=Math.min(...rotated.map(c=>c[1]));
      cells=rotated.map(([x,y])=>[x-left,y-top]);
    }
  }
  function pocket(L,x,y){return L.pockets.some(([a,b,w,h])=>x>=a&&x<a+w&&y>=b&&y<b+h);}
  function cellsOf(it,p){return shapes[it.type][p.r].map(([x,y])=>[x+p.x,y+p.y]);}
  function contact(a,b){
    for(const u of a)for(const v of b)if(Math.abs(u[0]-v[0])+Math.abs(u[1]-v[1])===1)return [u,v];
    return null;
  }
  function valid(L,placed,id,p,soup){
    const it=L.pieces.find(it=>it.id===id);
    if(!it||!p||![p.x,p.y,p.r].every(Number.isInteger)||p.r<0||p.r>3)return false;
    const cells=cellsOf(it,p);
    if(cells.some(([x,y])=>x<0||y<0||x>=L.w||y>=L.h||pocket(L,x,y)))return false;
    for(const other of L.pieces){
      if(other.id===id||!placed[other.id])continue;
      const space=cellsOf(other,placed[other.id]);
      if(space.some(([x,y])=>cells.some(([a,b])=>a===x&&b===y)))return false;
      if(soup==='red'&&[it.type,other.type].sort().join('/')==='noodles/tea'&&contact(cells,space))return false;
    }
    return true;
  }
  function complete(L,placed,soup){
    return L.pieces.every(it=>valid(L,placed,it.id,placed[it.id],soup))&&
      Object.entries(L.fixed).every(([id,p])=>['x','y','r'].every(k=>placed[id][k]===p[k]));
  }
  const key=(a,b)=>a<b?a+'/'+b:b+'/'+a;
  const pairs=new Map(C.pairs.map(r=>[key(r.a,r.b),r]));
  const elegant=['umbrella','pipa','tea'];
  function link(L,a,b){
    const near=contact(a.cells,b.cells);
    if(near)return {cells:near};
    if(!L.windows||!elegant.includes(a.type)||!elegant.includes(b.type))return null;
    for(const u of a.cells)for(const v of b.cells){
      if((u[0]===v[0]||u[1]===v[1])&&Math.abs(u[0]-v[0])+Math.abs(u[1]-v[1])===2&&
        L.windows.some(([x,y])=>2*x===u[0]+v[0]&&2*y===u[1]+v[1]))return {cells:[u,v],window:true};
    }
    return null;
  }
  function evaluate(L,placed,{soup,start=L.starter}={}){
    const actors=L.pieces.filter(it=>placed[it.id]).map(it=>({...it,cells:cellsOf(it,placed[it.id])}));
    const order=it=>Math.min(...it.cells.map(([x,y])=>y*L.w+x));
    actors.sort((a,b)=>order(a)-order(b));
    const active=new Set([L.freeStart?start:L.starter]), used=new Set(), blocked=new Set(), safe=new Set();
    const guards=[], penalties=[], waves=[], events=[];
    function event(a,b,name,points,combo,how){return {from:a.id,to:b.id,name,points,combo,...how};}
    for(const a of actors)for(const b of actors){
      const rule=pairs.get(key(a.type,b.type));
      if(rule?.effect!=='guard'||b.type!==rule.b)continue;
      const cells=contact(a.cells,b.cells);
      if(cells){safe.add(b.id);guards.push(event(a,b,rule.name,0,0,{cells}));}
    }
    for(const a of actors){
      const bad=C.hazards.find(h=>h.from===a.type);
      if(!bad||safe.has(a.id))continue;
      for(const b of actors){
        if(a===b||!(bad.to.includes('*')||bad.to.includes(b.type)))continue;
        const cells=contact(a.cells,b.cells);
        if(cells){blocked.add(b.id);penalties.push(event(a,b,bad.name,bad.points,0,{cells}));}
      }
    }
    let combo=1, firstBonus=true, score=50+penalties.reduce((n,e)=>n+e.points,0);
    // Freeze one wave before applying growth. A fish can be eaten only once.
    while(true){
      const frontier=[], scheduled=new Set();
      for(const a of actors){
        if(!active.has(a.id)||blocked.has(a.id)||a.eaten)continue;
        for(const b of actors){
          if(a===b||b.eaten||blocked.has(b.id))continue;
          const id=key(a.id,b.id), rule=pairs.get(key(a.type,b.type));
          if(!rule||used.has(id)||scheduled.has(id))continue;
          if(rule.effect==='safeCrab'&&!safe.has(a.type==='crab'?a.id:b.id))continue;
          const how=link(L,a,b);
          if(how){frontier.push({a,b,rule,id,how});scheduled.add(id);}
        }
      }
      const wave=[];
      for(const {a,b,rule,id,how} of frontier){
        if(a.eaten||b.eaten)continue;
        used.add(id); active.add(b.id);
        const types=[a.type,b.type];
        const sunny=[a,b].some(it=>it.cells.some(([x,y])=>L.sun.some(([u,v])=>u===x&&v===y)));
        let base=rule.base+(sunny?40:0);
        const special=L.city==='qingwan'?'ice':'tea';
        combo++;
        if(firstBonus&&types.includes(special)){combo++;firstBonus=false;}
        if(soup==='red'&&types.includes('noodles')&&types.some(t=>['pork','friedfish'].includes(t)))base*=1.5;
        if(soup==='white'&&types.includes('noodles')&&types.some(t=>['shrimp','roe'].includes(t)))combo++;
        const e=event(a,b,rule.name,Math.round(base*combo),combo,how);
        if(rule.effect==='grow'){
          const cat=a.type==='cat'?a:b,fish=cat===a?b:a;
          cat.cells.push(...fish.cells);fish.eaten=true;active.add(cat.id);
          e.growth={cat:cat.id,fish:fish.id};
        }
        score+=e.points;wave.push(e);
      }
      if(!wave.length)break;
      waves.push(wave);events.push(...wave);
    }
    return {score:Math.max(0,score),combo,guards,penalties,waves,events};
  }
  return {shapes,pocket,cellsOf,contact,valid,complete,evaluate,link};
});
