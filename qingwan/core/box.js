import { contourFaces, fits, footprint, freeMap } from './geometry.js';
                                                                                  
                                               

                                    
                        
                                             
                                                                                 
                     
 
const shells=new WeakMap            ();
export function shellRows(shell      )      {
  if (shell.rows) return shell.rows;
  const cached=shells.get(shell);
  if (cached) return cached;
  const {width,height,bands}=shell;
  const rows         =[];
  if (!bands) rows.push(...Array        (height).fill('#'.repeat(width)));
  else for (const [repeat,...runs] of bands) {
    if (!Number.isSafeInteger(repeat) || repeat<1 || rows.length+repeat>height || runs.length%2)
      throw Error('箱底重复行无效');
    let row='';
    for (let i=0;i<runs.length;i+=2) {
      const x=runs[i], length=runs[i+1];
      if (!Number.isSafeInteger(x) || !Number.isSafeInteger(length) || x<row.length || length<1 || x+length>width)
        throw Error('箱底格段无效');
      row+='.'.repeat(x-row.length)+'#'.repeat(length);
    }
    rows.push(...Array        (repeat).fill(row.padEnd(width,'.')));
  }
  if (rows.length!==height) throw Error('箱底高度不符');
  shells.set(shell,rows);
  return rows;
}
                                                                          
                                                                  

/** # means material on a fitting or sticker, and usable lining on the shell. */
export function boxMask(box     )       {
  return { rows: freeMap(box.shell.rows, box.fittings.map(part => ({
    x: part.x, y: part.y, shape: footprint(part.rows)
  }))) };
}

                                                                                                        
                                
                                                                     
                                                                                   
                                                           
 
                                                            
                                                   
                                                   

function relativeSeams(a       , b       , gap       ) {
  const offsets = new Map                                         ();
  for (const face of a) for (const peer of b) {
    if (face.nx!==-peer.nx || face.ny!==-peer.ny) continue;
    for (let space=0;space<=gap;space++) {
      const x=face.x-peer.x+space*face.nx, y=face.y-peer.y+space*face.ny;
      const key=x+','+y;
      const entry=offsets.get(key) ?? {x,y,faces:[]};
      entry.faces.push(face);
      offsets.set(key,entry);
    }
  }
  // Same-facing exposed unit edges cannot lie one normal step apart on a solid mask.
  for (const [key,entry] of offsets) if (entry.faces.length*2<=Math.max(a.length,b.length)) offsets.delete(key);
  return offsets;
}

function compileInterlocks(rules      , spec      ) {
  const fixed         =(spec.fittings ?? []).map(f=>({id:f.id,type:f.id,fixed:true,pose:{x:f.x,y:f.y,turn:0}}));
  function mask(end        ) {
    const rows=end.type!==undefined ? rules.items[end.type]?.rows : spec.fittings?.find(f=>f.id===end.fitting)?.rows;
    if (!rows) throw Error('嵌合对象缺轮廓 '+(end.type ?? end.fitting));
    return rows;
  }
  const ids=new Set        ();
  const patterns=(spec.interlocks ?? []).flatMap(pair=>{
    if (!pair.id || ids.has(pair.id) || !pair.turns.length || (pair.a.fitting && pair.b.fitting) ||
        ![0,1].includes(pair.gap ?? 1)) throw Error('嵌合对定义无效 '+pair.id);
    ids.add(pair.id);
    return pair.turns.map(([at,bt])=>{
      if (![at,bt].every(t=>Number.isInteger(t) && t>=0 && t<4) ||
          (pair.a.fitting && at!==0) || (pair.b.fitting && bt!==0)) throw Error('嵌合朝向无效 '+pair.id);
      const offsets=relativeSeams(contourFaces(mask(pair.a),pair.a.edge,at),
        contourFaces(mask(pair.b),pair.b.edge,bt),pair.gap ?? 1);
      if (!offsets.size) throw Error('指定朝向无法贴合过半 '+pair.id);
      return {pair,at,bt,offsets};
    });
  });
  function is(p       ,end        ) { return p.fixed ? p.id===end.fitting : p.type===end.type; }
  function joints(pieces                   ,movingId        )         {
    if (!patterns.length) return [];
    const members         =[...pieces,...fixed].filter(p=>p.pose);
    const result        =[];
    for (const {pair,at,bt,offsets} of patterns) for (const a of members) {
      if (!is(a,pair.a) || a.pose .turn!==at) continue;
      for (const b of members) {
        if (a===b || !is(b,pair.b) || b.pose .turn!==bt) continue;
        if (movingId!==undefined && (a.fixed || a.id!==movingId) && (b.fixed || b.id!==movingId)) continue;
        const hit=offsets.get((b.pose .x-a.pose .x)+','+(b.pose .y-a.pose .y));
        if (hit) result.push({key:JSON.stringify([pair.id,a.id,b.id]),
          faces:hit.faces.map(f=>({...f,x:f.x+a.pose .x,y:f.y+a.pose .y}))});
      }
    }
    return result;
  }
  function hint(pieces                   ) {
    const members         =[...pieces,...fixed];
    const matched=new Set(joints(pieces).map(j=>j.key));
    for (const {pair} of patterns) for (const a of members) for (const b of members) {
      if (a!==b && is(a,pair.a) && is(b,pair.b) && !matched.has(JSON.stringify([pair.id,a.id,b.id])))
        return {pieces:[a,b].filter(p=>!p.fixed).map(p=>p.id),
          fittings:[a,b].filter(p=>p.fixed).map(p=>p.id)};
    }
    return null;
  }
  function snapToJoint(pieces                   ,moving        ,turn       ,map     ,shape          ,raw      ,radius       ) {
    if (!patterns.length) return null;
    const others=pieces.filter(p=>p.id!==moving.id && p.pose).concat(fixed);
    let best           =null, distance=Infinity;
    for (const {pair,at,bt,offsets} of patterns) for (const reverse of [false,true]) {
      if (!is(moving,reverse?pair.b:pair.a) || turn!==(reverse?bt:at)) continue;
      for (const peer of others) {
        if (!is(peer,reverse?pair.a:pair.b) || peer.pose .turn!==(reverse?at:bt)) continue;
        for (const offset of offsets.values()) {
          const sign=reverse?1:-1;
          const x=peer.pose .x+sign*offset.x, y=peer.pose .y+sign*offset.y;
          const d=Math.hypot(x-raw.x,y-raw.y);
          if (d<=radius && d<distance && fits(map,shape,x,y)) { best={x,y}; distance=d; }
        }
      }
    }
    return best;
  }
  // B's forbidden origins relative to A, for the solver's no-joint search.
  // With A at the shell origin, use each fitting's actual board coordinates.
  function jointOffsets(a            ,at       ,b       ,bt       ) {
    const found=new Map              ();
    for (const pattern of patterns) for (const reverse of [false,true]) {
      const first=reverse ? pattern.pair.b : pattern.pair.a, second=reverse ? pattern.pair.a : pattern.pair.b;
      if (second.type!==b || bt!==(reverse?pattern.at:pattern.bt) || at!==(reverse?pattern.bt:pattern.at)) continue;
      const fixture=a===null && fixed.find(f=>f.id===first.fitting);
      if (a===null ? !fixture : first.type!==a) continue;
      const origin=fixture ? fixture.pose  : {x:0,y:0}, sign=reverse?-1:1;
      for (const o of pattern.offsets.values()) {
        const x=origin.x+sign*o.x, y=origin.y+sign*o.y;
        found.set(x+','+y,{x,y});
      }
    }
    return [...found.values()];
  }
  return {joints,snapToJoint,hint,jointOffsets};
}
const cache=new WeakMap                                                                                    
                                                ();
export function interlocks(rules      ,level       ) {
  const spec=rules.levels[level];
  const cached=cache.get(spec);
  if (cached && cached.pairs===spec.interlocks && cached.fittings===spec.fittings && cached.items===rules.items)
    return cached.matcher;
  const matcher=compileInterlocks(rules,spec);
  cache.set(spec,{pairs:spec.interlocks,fittings:spec.fittings,items:rules.items,matcher});
  return matcher;
}
