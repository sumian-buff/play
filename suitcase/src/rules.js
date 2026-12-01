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
    const slots=L.guide?.[item.type];
    if(slots&&!slots.some(([x,y,r])=>p.x===x&&p.y===y&&(r===undefined||p.r===r)))return false;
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
  const ruleByPair=new Map(),byId=Object.fromEntries(C.reactions.map(r=>[r.id,r]));
  const pair=(a,b)=>[a,b].sort().join('/');
  for(const r of C.reactions.filter(r=>r.points>0))ruleByPair.set(pair(r.a,r.b),r);
  const breakfast={id:'breakfast',points:100,name:'起床开饭',line:'闹铃一响，开罐头！'};
  function contact(a,b){
    for(const start of a.cells)for(const end of b.cells){
      if(Math.abs(start[0]-end[0])+Math.abs(start[1]-end[1])===1)return [start,end];
    }
    return null;
  }
  function evaluate(L,placed,options={}){
    const has=new Set(options.stickers||[]);
    const actors=L.pieces.filter(it=>placed[it.id]).map(it=>({...it,cells:cellsOf(it,placed[it.id])}));
    // Within a wave read the board top-to-bottom, left-to-right, independent of the reaction table and tray.
    const coord=it=>Math.min(...it.cells.map(([x,y])=>y*L.w+x));
    actors.sort((a,b)=>coord(a)-coord(b));
    const active=new Set(),used=new Set(),events=[],waves=[],guards=[],blocked=new Set();
    const chosen=(options.starts||[L.starter]).slice(0,has.has('twins')?2:1);
    if(L.station<3)chosen[0]=L.starter;
    const starts=[...new Set(chosen)].filter(id=>actors.some(it=>it.id===id));
    function edge(rule,a,b,points,combo,cells){
      return {id:rule.id,name:rule.name,line:rule.line,from:a.id,to:b.id,points,combo,cells,key:pair(a.id,b.id)};
    }
    for(const a of actors)for(const b of actors){
      const shield=(a.type==='sock'&&b.type==='durian')?'wrap':
        b.type==='clock'&&a.type==='ice'?'hush':b.type==='clock'&&a.type==='sock'?'muffle':null;
      if(!shield)continue;
      const cells=contact(a,b);if(!cells)continue;
      b.safe=true;guards.push(edge(byId[shield],a,b,0,0,cells));
    }
    const penalties=[];
    for(const a of actors){
      if(a.safe||!['clock','durian'].includes(a.type))continue;
      for(const b of actors){
        if(a===b)continue;
        const smell=a.type==='durian'&&!has.has('bag');
        const wake=a.type==='clock'&&b.type==='cat'&&!has.has('ear');
        if(!smell&&!wake)continue;
        const cells=contact(a,b);if(!cells)continue;
        const r=byId[smell?'smell':'wake'];
        blocked.add(b.id);penalties.push(edge(r,a,b,r.points,0,cells));
      }
    }
    function activate(it){active.add(it.id);if(it.type==='soda'&&has.has('party'))it.bubbly=true;}
    for(const a of actors)if(starts.includes(a.id))activate(a);
    const startup=active.size?50:0;
    let combo=active.size?1:0,meal=false;
    function eligible(a,b){
      const types=pair(a.type,b.type);
      const r=has.has('ear')&&types==='cat/clock'?breakfast:ruleByPair.get(types);
      if(!r)return null;
      const cat=a.type==='cat'?a:b,soda=a.type==='soda'?a:b;
      if(r.id==='feast'&&blocked.has(cat.id))return null;
      if(r.id==='bump'&&!cat.fat)return null;
      if(r.id==='spritz'&&!soda.bubbly)return null;
      return r;
    }
    // Freeze each frontier. New contacts and state-dependent edges open on the following beat.
    // Recheck older sources as a grown cat or a newly chilled bottle can now touch them.
    while(true){
      const proposals=[],scheduled=new Set();
      for(const a of actors){
        if(!active.has(a.id)||blocked.has(a.id)||a.eaten)continue;
        for(const b of actors){
          if(a===b||b.eaten)continue;
          const key=pair(a.id,b.id);
          if(used.has(key)||scheduled.has(key))continue;
          const r=eligible(a,b);if(!r)continue;
          const cells=contact(a,b);if(!cells)continue;
          proposals.push({a,b,r,cells});scheduled.add(key);
        }
      }
      const wave=[],branches=new Map();
      for(const {a,b,r,cells} of proposals){
        if(a.eaten||b.eaten)continue;
        const icy=a.type==='ice'||b.type==='ice';
        const base=r.points+(has.has('crystal')&&icy?80:0);
        combo+=1+Number(has.has('boost')&&combo>=5)+Number(has.has('fuse')&&icy);
        const factor=meal&&has.has('food')?1.5:1;
        const e=edge(r,a,b,Math.round(base*combo*factor),combo,cells);
        e.base=base;e.factor=factor;
        used.add(e.key);activate(b);
        if(['chill','ring','bump'].includes(r.id))(a.type==='soda'?a:b).bubbly=true;
        if(r.id==='feast'){
          const cat=a.type==='cat'?a:b,fish=cat===a?b:a;
          cat.fat=true;cat.cells=cat.cells.concat(fish.cells);fish.eaten=true;meal=true;
          e.cat=cat.id;e.fish=fish.id;activate(cat);
        }
        wave.push(e);branches.set(a.id,(branches.get(a.id)||0)+1);
        if(has.has('wrap')&&branches.get(a.id)===2)e.branchBonus=250;
      }
      if(!wave.length)break;
      waves.push(wave);events.push(...wave);
    }
    const bonus=has.has('candy')?combo*60:0;
    const score=Math.max(0,startup+bonus+[...penalties,...events].reduce((n,e)=>n+e.points+(e.branchBonus||0),0));
    return {score,combo,stars:L.targets.filter(n=>score>=n).length,starts,startup,bonus,guards,penalties,
      blocked:[...blocked],events,waves,discoveries:[...new Set([...guards,...penalties,...events].map(e=>e.id).filter(id=>byId[id]))]};
  }
  function timeline(result){
    const beats=[];
    if(result.guards.length)beats.push({kind:'guard',events:result.guards});
    if(result.penalties.length)beats.push({kind:'block',events:result.penalties});
    beats.push({kind:'start',events:[]});
    for(const events of result.waves)beats.push({kind:'wave',events});
    const lengths=beats.map((_,i)=>Math.max(180,650*Math.pow(.84,i)));
    const speed=Math.min(1,4170/lengths.reduce((n,v)=>n+v,0));
    let time=300;
    beats.forEach((beat,i)=>{beat.at=time;time+=lengths[i]*speed;beat.end=time;});
    return {beats,rushAt:time,stampAt:time+480,duration:time+1380};
  }
  // The first station has sewn-in outlines. A novice can release anywhere inside the case.
  function tutorialSnap(L,placed,it,x,y,r){
    const slots=L.guide?.[it.type]||[];
    const candidates=slots.map(([u,v,turn])=>({x:u,y:v,r:turn??r})).filter(p=>valid(L,placed,it.id,p));
    candidates.sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y));
    return candidates[0]||null;
  }
  function arrival(trip,result){
    const passed=result.stars>0,hearts=trip.hearts-Number(!passed);
    const phase=passed?(trip.index+1===trip.route.length?'postcard':'shop'):(hearts?'retry':'postcard');
    return {hearts,phase,total:trip.total+(passed?result.score:0),peak:Math.max(trip.peak,result.combo)};
  }
  return {shapes,pocket,cellsOf,valid,complete,evaluate,timeline,tutorialSnap,arrival};
});
