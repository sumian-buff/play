/** A row mask has one origin, including transparent margins and interior holes. */
                                     
                                                                       
                                               
                            
             
            
            
               
                         
                                                
 
                                                          
                                                    

/** Grid vertices around a marked part of the *unrotated* mask, material on the right. */
                                          
                                                            
export function contourFaces(rows      , path          , turn        )         {
  if (!Array.isArray(path) || path.length < 2 || path.some(p =>
    !Array.isArray(p) || p.length !== 2 || !p.every(Number.isSafeInteger))) throw Error('嵌合边需要整数顶点');
  const faces         = [], seen = new Set        ();
  for (let i=1;i<path.length;i++) {
    const [x,y]=path[i-1], [endX,endY]=path[i];
    const dx=Math.sign(endX-x), dy=Math.sign(endY-y);
    if (Math.abs(dx)+Math.abs(dy)!==1) throw Error('嵌合边需要沿格线连续行进');
    for (let j=0;j<Math.abs(endX-x)+Math.abs(endY-y);j++) {
      let px=x+(j+.5)*dx, py=y+(j+.5)*dy, nx=dy, ny=-dx;
      const key=px+','+py;
      if (seen.has(key) || !inside(rows,Math.floor(px-nx/2),Math.floor(py-ny/2)) ||
          inside(rows,Math.floor(px+nx/2),Math.floor(py+ny/2))) throw Error('嵌合边须沿真实外露轮廓，实心格在右侧');
      seen.add(key);
      for (let r=0;r<turn;r++) {
        [px,py]=[(r%2 ? rows[0].length : rows.length)-py,px];
        [nx,ny]=[-ny,nx];
      }
      faces.push({x:px,y:py,nx,ny});
    }
  }
  return faces;
}

export function checkRows(rows      ) {
  if (!Array.isArray(rows) || !rows.length || !rows[0]?.length ||
      !rows.every(row => typeof row === 'string' && row.length === rows[0].length && /^[.#]+$/.test(row))) {
    throw new Error('轮廓需要等宽的 . 和 # 行');
  }
}

export function inside(rows      , x        , y        ) {
  return rows[y]?.[x] === '#';
}

export function rotate(rows      )           {
  return Array.from({ length: rows[0].length }, (_, x) => rows.map(row => row[x]).reverse().join(''));
}

export function footprint(mask      , turn = 0)            {
  checkRows(mask);
  if (!Number.isInteger(turn)) throw new Error('朝向必须是整数');
  let rows = mask.slice();
  for (let i = 0; i < ((turn % 4) + 4) % 4; i++) rows = rotate(rows);
  const spans         = [];
  let area = 0;
  rows.forEach((row, y) => {
    for (const run of row.matchAll(/#+/g)) {
      spans.push([y, run.index , run[0].length]);
      area += run[0].length;
    }
  });
  let edges                                ;
  return {
    rows, spans, area, w: rows[0].length, h: rows.length,
    get edges() {
      if (!edges) {
        edges = [];
        for (const [y, x, length] of spans) {
          edges.push([x - 1, y], [x + length, y]);
          for (let i = x; i < x + length; i++) {
            if (!inside(rows, i, y - 1)) edges.push([i, y - 1]);
            if (!inside(rows, i, y + 1)) edges.push([i, y + 1]);
          }
        }
      }
      return edges;
    }
  };
}

export function fits(map      , shape           , x        , y        ) {
  if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 ||
      x + shape.w > map[0].length || y + shape.h > map.length) return false;
  return shape.spans.every(([dy, dx, length]) => {
    const start = x + dx;
    const gap = map[y + dy].indexOf('.', start);
    return gap < 0 || gap >= start + length;
  });
}

export function nearestFit(map      , shape           , point       , radius        )               {
  const { x, y } = point;
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(radius) || radius < 0) return null;
  const limit = radius ** 2;
  const distance = (left        , top        ) => (left - x) ** 2 + (top - y) ** 2;
  const rounded = { x: Math.round(x) || 0, y: Math.round(y) || 0 };
  if (distance(rounded.x, rounded.y) <= limit && fits(map, shape, rounded.x, rounded.y)) return rounded;
  const endX = Math.min(map[0].length - shape.w, Math.floor(x + radius));
  const endY = Math.min(map.length - shape.h, Math.floor(y + radius));
  const candidates                                   = [];
  for (let top = Math.max(0, Math.ceil(y - radius)); top <= endY; top++) {
    for (let left = Math.max(0, Math.ceil(x - radius)); left <= endX; left++) {
      const d = distance(left, top);
      if (d <= limit) candidates.push({ x: left, y: top, distance: d });
    }
  }
  candidates.sort((a, b) => a.distance - b.distance);
  for (const {x, y} of candidates) if (fits(map, shape, x, y)) return {x, y};
  return null;
}

export function conflicts(map      , shape           , {x, y}       )         {
  const blocked         = [];
  for (const [dy, start, length] of shape.spans) {
    const end = start + length;
    let run = start;
    while (run < end) {
      if (inside(map, x + run, y + dy)) { run++; continue; }
      let next = run + 1;
      while (next < end && !inside(map, x + next, y + dy)) next++;
      blocked.push([dy, run, next - run]);
      run = next;
    }
  }
  // The imported PNG frame must also stay within the box bounds, including its clear margin.
  if (!blocked.length && !fits(map, shape, x, y)) {
    for (let dy = 0; dy < shape.h; dy++) {
      if (y + dy < 0 || y + dy >= map.length) blocked.push([dy, 0, shape.w]);
      else {
        if (x < 0) blocked.push([dy, 0, Math.min(-x, shape.w)]);
        const right = Math.max(0, map[0].length - x);
        if (right < shape.w) blocked.push([dy, right, shape.w - right]);
      }
    }
  }
  return blocked;
}

/** Subtract only occupied spans; overlapping fittings at the rim are harmless. */
export function freeMap(shell      , occupied                   )           {
  checkRows(shell);
  const rows = shell.slice();
  for (const { shape, x, y } of occupied) {
    if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 ||
        y + shape.h > rows.length || x + shape.w > rows[0].length) throw Error('占地超出箱形边界');
    for (const [dy, dx, length] of shape.spans) {
      const row = rows[y + dy], left = x + dx;
      rows[y + dy] = row.slice(0, left) + '.'.repeat(length) + row.slice(left + length);
    }
  }
  return rows;
}

export function turnedPose(before           , pose      )       {
  const shift = Math.trunc((before.w - before.h) / 2);
  return { x: pose.x + shift, y: pose.y - shift, turn: (pose.turn + 1) % 4 };
}

/** Pass the free space with the moving piece lifted out. */
export function turnInPlace(map      , mask      , pose      , radius = 0)              {
  const next = turnedPose(footprint(mask, pose.turn), pose);
  const dest = nearestFit(map, footprint(mask, next.turn), next, radius);
  return dest && { ...dest, turn: next.turn };
}

                              
                 
                    
                    
                    
 
export const stickerSnap                        = {
  radius: 14, precision: 0.00001, axisBonus: 3.8, edgeBonus: 1.4
};
export const smallShapeSnap                        = {
  radius: 2.25, precision: 0.25, axisBonus: 0, edgeBonus: 1
};

export function snap(map      , shape           , rawX        , rawY        ,
                     settings                        = stickerSnap)               {
  const { radius, precision, axisBonus, edgeBonus } = settings;
  if (!Number.isFinite(rawX) || !Number.isFinite(rawY) || !Number.isFinite(radius) || radius < 0) return null;
  const x0 = Math.round(rawX) || 0, y0 = Math.round(rawY) || 0;
  if (Math.hypot(x0 - rawX, y0 - rawY) <= Math.min(radius, precision) && fits(map, shape, x0, y0)) {
    return { x: x0, y: y0 };
  }
  const maxScore = 2 * axisBonus + edgeBonus;
  const endX = Math.min(map[0].length - shape.w, Math.floor(rawX + radius));
  const endY = Math.min(map.length - shape.h, Math.floor(rawY + radius));
  let best               = null, bestCost = Infinity, bestDistance = Infinity;
  for (let y = Math.max(0, Math.ceil(rawY - radius)); y <= endY; y++) {
    for (let x = Math.max(0, Math.ceil(rawX - radius)); x <= endX; x++) {
      const distance = Math.hypot(x - rawX, y - rawY);
      if (distance > radius || distance - maxScore > bestCost || !fits(map, shape, x, y)) continue;
      let contact = 0;
      for (const [dx, dy] of shape.edges) if (!inside(map, x + dx, y + dy)) contact++;
      let score = edgeBonus * Math.min(1, contact / Math.max(shape.w, shape.h));
      if (axisBonus) {
        const horizontal = !fits(map, shape, x - 1, y) || !fits(map, shape, x + 1, y);
        const vertical = !fits(map, shape, x, y - 1) || !fits(map, shape, x, y + 1);
        score = axisBonus * (Number(horizontal) + Number(vertical)) +
                edgeBonus * Math.min(1, contact / Math.min(shape.w, shape.h));
      }
      const cost = distance - score;
      if (cost < bestCost || (cost === bestCost && distance < bestDistance)) {
        best = { x, y };
        bestCost = cost;
        bestDistance = distance;
      }
    }
  }
  return best;
}
