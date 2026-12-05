(function () {
  'use strict';
  const data = typeof module === 'object' ? require('./data') : globalThis.GridData;
  const around = [[1,0],[0,1],[-1,0],[0,-1]];
  const cache = new Map();
  const capacities = new WeakMap();
  function rotate(rows) {
    return Array.from({length: rows[0].length}, (_, x) =>
      rows.map(row => row[x]).reverse().join(''));
  }
  function shape(type, turn = 0, art) {
    const name = art ? type : data.items[type][1], key = (art || '') + '/' + name + '/' + turn;
    if (cache.has(key)) return cache.get(key);
    let rows = art ? data.ferry.shapes[name] : data.shapes[name];
    for (let i = 0; i < turn; i++) rows = rotate(rows);
    const spans=[];
    rows.forEach((row,y)=>{
      const pattern=/#+/g;
      let run;
      while((run=pattern.exec(row))) spans.push([y,run.index,run[0].length]);
    });
    let cells,edges;
    const result = { rows, spans, area:spans.reduce((sum,span)=>sum+span[2],0), w:rows[0].length, h:rows.length,
      get cells() {
        if(!cells){
          cells=[];
          for(const [y,start,n] of spans)for(let x=start;x<start+n;x++)cells.push([x,y]);
        }
        return cells;
      },
      get edges() {
        if(!edges){
          edges=[];
          for(const [y,start,n] of spans)for(let x=start;x<start+n;x++)for(const [dx,dy] of around)
            if(!inside(rows,x+dx,y+dy))edges.push([x+dx,y+dy]);
        }
        return edges;
      }
    };
    cache.set(key, result);
    return result;
  }
  function create(level) {
    const state={level,pieces:level.bag.map((type,id)=>({type,id,art:level.art,turn:0,x:null,y:null})),zipped:false};
    if(level.example){
      const {id,x,y}=level.example;
      place(state,state.pieces[id],x,y);
    }
    return state;
  }
  function inside(rows, x, y) { return rows[y]?.[x] === '#'; }
  function covers(piece, x, y) {
    return piece.x !== null && inside(shape(piece.type,piece.turn,piece.art).rows, x-piece.x, y-piece.y);
  }
  function freeMap(state, ignore) {
    const rows = state.level.box.slice();
    for (const p of state.pieces) {
      if (p.id === ignore || p.x === null) continue;
      for (const [dy,dx,n] of shape(p.type,p.turn,p.art).spans) {
        const x=p.x+dx,y=p.y+dy,row=rows[y];
        rows[y]=row.slice(0,x)+'.'.repeat(n)+row.slice(x+n);
      }
    }
    return rows;
  }
  function fits(map, s, x, y) {
    if (!Number.isInteger(x) || !Number.isInteger(y) || x<0 || y<0 ||
        y+s.h>map.length || x+s.w>map[0].length) return false;
    return s.spans.every(([dy,dx,len])=>{
      const row=map[y+dy],start=x+dx, gap=row.indexOf('.',start);
      return gap<0 || gap>=start+len;
    });
  }
  function place(state, p, x, y, turn = p.turn) {
    if (state.zipped || p.mailed || !fits(freeMap(state,p.id),shape(p.type,turn,p.art),x,y)) return false;
    Object.assign(p,{x,y,turn});
    return true;
  }
  function turnPiece(state, p) {
    if (state.zipped || p.mailed) return false;
    const next = (p.turn+1)%4;
    if (p.x !== null) {
      const s=shape(p.type,p.turn,p.art);
      // Truncate half a cell symmetrically so four turns return to the very same pose.
      const shift=Math.trunc((s.w-s.h)/2);
      return place(state,p,p.x+shift,p.y-shift,next);
    }
    p.turn = next;
    return true;
  }
  // A precise release is authoritative. Otherwise touching a wall or another silhouette
  // can outweigh up to one cell of travel; the circular catch radius remains bounded.
  const snapRadius = 2.25;
  function snap(state, p, rawX, rawY) {
    const map = freeMap(state,p.id), s = shape(p.type,p.turn,p.art);
    if(s.w>map[0].length || s.h>map.length)return null;
    const radius=p.art ? 14 : snapRadius;
    const exactX=0+Math.round(rawX),exactY=0+Math.round(rawY);
    const precision=p.art ? 0.00001 : 0.25;
    if (Math.hypot(exactX-rawX,exactY-rawY)<=precision && fits(map,s,exactX,exactY)) return {x:exactX,y:exactY};
    let best = null;
    for (let y=Math.ceil(rawY-radius); y<=rawY+radius; y++) {
      for (let x=Math.ceil(rawX-radius); x<=rawX+radius; x++) {
        const distance = Math.hypot(x-rawX,y-rawY);
        const bonus=p.art?9:1;
        if (distance>radius || (best && distance-bonus>best.cost) || !fits(map,s,x,y)) continue;
        let contact=0;
        for (const [dx,dy] of s.edges) if (!inside(map,x+dx,y+dy)) contact++;
        let score=bonus*Math.min(1,contact/Math.max(s.w,s.h));
        if(p.art){
          const horizontal=!fits(map,s,x-1,y)||!fits(map,s,x+1,y);
          const vertical=!fits(map,s,x,y-1)||!fits(map,s,x,y+1);
          score=3.8*(Number(horizontal)+Number(vertical))+1.4*Math.min(1,contact/Math.min(s.w,s.h));
        }
        const cost=distance-score;
        if (!best || cost<best.cost || (cost===best.cost && distance<best.distance))
          best={x,y,cost,distance};
      }
    }
    return best && {x:best.x,y:best.y};
  }
  function recipe(source, target) {
    return data.recipes.find(r => (r.source===source && r.target===target) ||
      (r.mode==='mix' && r.source===target && r.target===source));
  }
  function merge(state, source, target) {
    if (state.zipped || source===target || source.mailed || target.mailed || !state.pieces.includes(source) || !state.pieces.includes(target)) return null;
    const r=recipe(source.type,target.type);
    if (!r) return null;
    if (r.mode!=='photo') state.pieces.splice(state.pieces.indexOf(source),1);
    target.type=r.product;
    if(target.art && r.mode==='photo')target.turn=0;
    if (target.x!==null && !fits(freeMap(state,target.id),shape(target.type,target.turn,target.art),target.x,target.y)) {
      target.x=null;
      target.y=null;
    }
    return r;
  }
  function planProduct(state,type) {
    const ready=state.pieces.find(p=>p.type===type && !p.mailed);
    if(ready)return {id:ready.id,steps:[]};
    for(const r of data.recipes){
      if(r.product!==type)continue;
      const source=planProduct(state,r.source),target=planProduct(state,r.target);
      if(source && target)return {id:target.id,steps:[...source.steps,...target.steps,[source.id,target.id]]};
    }
    return null;
  }
  function placeAnswer(state,[type,x,y,turn]) {
    const {level}=state,footprint=shape(type,turn,level.art);
    if(state.zipped || !fits(level.box,footprint,x,y))return null;
    const plan=planProduct(state,type);
    if(!plan)return null;
    // Check the entire recipe and placement before changing live pieces.
    const originals=new Map(state.pieces.map(p=>[p.id,p]));
    const draft={...state,pieces:state.pieces.map(p=>({...p}))},recipes=[];
    for(const [from,to] of plan.steps){
      const source=draft.pieces.find(p=>p.id===from),target=draft.pieces.find(p=>p.id===to);
      if(!source || !target)return null;
      const r=merge(draft,source,target);
      if(!r)return null;
      recipes.push(r);
    }
    const piece=draft.pieces.find(p=>p.id===plan.id);
    if(piece?.type!==type)return null;
    for(const other of draft.pieces){
      if(other!==piece && other.x!==null && !fits(freeMap({level,pieces:[other]}),footprint,x,y)){
        other.x=other.y=null;
      }
    }
    if(!place(draft,piece,x,y,turn))return null;
    const updated=draft.pieces.map(p=>Object.assign(originals.get(p.id),p));
    state.pieces.splice(0,state.pieces.length,...updated);
    return {piece:originals.get(piece.id),recipes};
  }
  function mail(state,p,send=true) {
    if (!state.level.postage || state.zipped || !state.pieces.includes(p) || Boolean(p.mailed)===send)return false;
    if(!send && !state.level.postage.canRecallBeforeZip)return false;
    Object.assign(p,{x:null,y:null,mailed:send});
    return true;
  }
  function progress(state) {
    const box=state.level.box;
    if(!capacities.has(box))capacities.set(box,box.reduce((n,row)=>n+row.replace(/\./g,'').length,0));
    const capacity=capacities.get(box);
    const packed=state.pieces.filter(p=>p.x!==null);
    const used=packed.reduce((n,p)=>n+shape(p.type,p.turn,p.art).area,0);
    const postage=state.level.postage;
    if(postage) {
      const mailed=state.pieces.filter(p=>p.mailed).length;
      const total=state.pieces.length-mailed,all=packed.length===total;
      const policy=state.level.stars;
      const stars=Math.max(policy.minimum,policy.allInside-mailed*policy.perParcel);
      return {capacity,used,packed:packed.length,total,mailed,all,reward:stars,stars:all?stars:0};
    }
    const all=packed.length===state.pieces.length;
    return {capacity, used, all, stars:all ? (used===capacity ? state.level.stars.completelyFilled : state.level.stars.allInside) : 0};
  }
  const api={create,rotate,shape,inside,covers,freeMap,fits,place,turnPiece,snap,snapRadius,recipe,merge,planProduct,placeAnswer,mail,progress};
  if (typeof module==='object') module.exports=api;
  else globalThis.GridRules=api;
})();
