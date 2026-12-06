/** A row mask has one origin, including transparent margins and interior holes. */
                                     
                                                                       
                                               
                            
             
            
            
               
                         
                                                
 
                                                          
                                                    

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

/** Pass the free space with the moving piece lifted out. */
export function turnInPlace(map      , mask      , pose      )              {
  const before = footprint(mask, pose.turn);
  const shift = Math.trunc((before.w - before.h) / 2);
  const next = { x: pose.x + shift, y: pose.y - shift, turn: (pose.turn + 1) % 4 };
  return fits(map, footprint(mask, next.turn), next.x, next.y) ? next : null;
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
