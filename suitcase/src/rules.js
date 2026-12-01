(function(root, make) {
  if(typeof module==='object') module.exports=make(require('./content'));
  else root.BagRules=make(root.BagContent);
})(this,function(C){
  'use strict';
  const shapes={};
  for(const [type,item] of Object.entries(C.items)){
    let cells=item.shape;
    shapes[type]=[];
    for(let i=0;i<4;i++){
      shapes[type].push({cells,w:1+Math.max(...cells.map(c=>c[0])),h:1+Math.max(...cells.map(c=>c[1]))});
      const rotated=cells.map(([x,y])=>[-y,x]);
      const left=Math.min(...rotated.map(c=>c[0])),top=Math.min(...rotated.map(c=>c[1]));
      cells=rotated.map(([x,y])=>[x-left,y-top]);
    }
  }
  function pocket(L,x,y){return L.pockets.some(([a,b,w,h])=>x>=a&&x<a+w&&y>=b&&y<b+h);}
  function cellsOf(it,p){return shapes[it.type][p.r].cells.map(([x,y])=>[x+p.x,y+p.y]);}
  function valid(L,placed,id,p){
    if(!p||![p.x,p.y,p.r].every(Number.isInteger)||p.r<0||p.r>3)return false;
    const item=L.pieces.find(it=>it.id===id);
    if(!item)return false;
    const cells=cellsOf(item,p);
    if(cells.some(([x,y])=>x<0||y<0||x>=L.w||y>=L.h||pocket(L,x,y)))return false;
    for(const other of L.pieces){
      if(other.id===id||!placed[other.id])continue;
      if(cellsOf(other,placed[other.id]).some(([a,b])=>cells.some(([x,y])=>a===x&&b===y)))return false;
    }
    return true;
  }
  function complete(L,placed){
    return L.pieces.every(it=>valid(L,placed,it.id,placed[it.id])) &&
      Object.entries(L.fixed).every(([id,p])=>placed[id]&&['x','y','r'].every(k=>p[k]===placed[id][k]));
  }
  function touches(a,b){return a.some(([x,y])=>b.some(([u,v])=>Math.abs(x-u)+Math.abs(y-v)===1));}
  function allowed(rule,a,b){
    switch(rule.id){
      case 'hush': return !b.quiet;
      case 'wrap': return !b.wrapped;
      case 'chill': return !b.cold;
      case 'wake': return !a.quiet&&!b.awake;
      case 'ring': return !a.quiet;
      case 'feast': return !a.eaten&&!b.awake&&!b.fat;
      case 'bump': return a.fat;
      case 'spritz': return a.cold||a.foamy;
      case 'snack': return b.fat;
      case 'pillow': return !b.awake;
      case 'smell': return !a.wrapped && b.type!=='sock' && b.type!=='durian';
      case 'coolfish': return !b.eaten;
      case 'lucky': return a.magic&&!a.spent;
      default: return true;
    }
  }
  function transform(id,a,b){
    switch(id){
      case 'hush': b.quiet=true; break;
      case 'wrap': b.wrapped=true; break;
      case 'wake': b.awake=true; break;
      case 'chill': b.cold=true; break;
      case 'feast': a.eaten=true; b.fat=true; b.cells=b.cells.concat(a.cells); break;
      case 'bump': case 'ring': b.foamy=true; break;
      case 'lucky': a.spent=true; break;
    }
  }
  function eventsFor(L,placed,mystery){
    const actors=L.pieces.filter(it=>placed[it.id]).map(it=>({...it,cells:cellsOf(it,placed[it.id]),magic:mystery?.id===it.id}))
      .sort((a,b)=>Number(a.id.slice(1))-Number(b.id.slice(1)));
    const events=[],used=new Set();
    let linked=new Set(),previous=[],combo=1;
    // An edge can fire once. Rebuild contacts after each event because the cat can occupy the fish's space.
    for(;;){
      let choice=null;
      for(const a of actors)for(const b of actors){
        if(a===b||a.eaten||b.eaten||!touches(a.cells,b.cells))continue;
        for(let index=0;index<C.reactions.length;index++){
          const rule=C.reactions[index];
          if((rule.a!=='*'&&a.type!==rule.a)||(rule.b!=='*'&&b.type!==rule.b)||!allowed(rule,a,b))continue;
          const key=[rule.id,a.id,b.id].join('/');
          if(used.has(key))continue;
          const near=previous.includes(a.id)||previous.includes(b.id);
          const inChain=linked.has(a.id)||linked.has(b.id);
          // Resolve protective and disruptive contacts first, then follow the active golden thread.
          const rank=rule.id==='lucky'?-21:index<3?index-20:(inChain?(near?0:1):2)*100+index;
          if(!choice||rank<choice.rank)choice={a,b,rule,key,rank,inChain};
        }
      }
      if(!choice)break;
      const {a,b,rule,key,inChain}=choice;
      used.add(key);
      if(!inChain||rule.points<0){linked=new Set();combo=1;}
      if(rule.points>0){combo++;linked.add(a.id);linked.add(b.id);}
      previous=rule.points>0?[a.id,b.id]:[];
      transform(rule.id,a,b);
      events.push({id:rule.id,from:a.id,to:b.id,combo,points:rule.points*combo,line:rule.line,name:rule.name,key});
    }
    return events;
  }
  function evaluate(L,placed,mystery){
    const events=eventsFor(L,placed,mystery);
    const score=Math.max(1,50*L.pieces.filter(it=>placed[it.id]).length + events.reduce((n,e)=>n+e.points,0));
    return {events,score,combo:Math.max(1,...events.map(e=>e.combo)),stars:1+Number(score>=L.targets[0])+Number(score>=L.targets[1])};
  }
  function preview(L,placed,id,p,mystery){
    if(!valid(L,placed,id,p))return null;
    const rest={...placed}; delete rest[id];
    const prior=new Set(eventsFor(L,rest,mystery).map(e=>e.key));
    return affected(eventsFor(L,{...rest,[id]:p},mystery),id,prior);
  }
  function affected(events,id,prior){
    return events.filter(e=>e.from===id||e.to===id||!prior.has(e.key));
  }
  return {shapes,pocket,cellsOf,valid,complete,evaluate,preview,affected};
});
