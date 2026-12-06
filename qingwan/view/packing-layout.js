import { footprint, inside } from '../core/geometry.js';
                                                                  
                                                    
                                                               

                                                            
export const lift = 34;
export const clamp = (n        , lo        , hi        ) => Math.max(lo, Math.min(hi, n));
export function contains(r      , p       ) {
  return p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h;
}
export function orientation(p       ) { return p.pose?.turn ?? p.bagTurn ?? 0; }
const shapes = new WeakMap                              ();
export function shape(rows      , turn        ) {
  let turns = shapes.get(rows);
  if (!turns) { turns = new Map(); shapes.set(rows, turns); }
  let result = turns.get(turn);
  if (!result) { result = footprint(rows, turn); turns.set(turn, result); }
  return result;
}
const grips = new WeakMap                  ();
export function grip(s           ) {
  const cached = grips.get(s);
  if (cached) return cached;
  let best = { x: 0, y: 0 }, distance = Infinity;
  for (const [y, start, n] of s.spans) {
    const x = clamp(Math.floor((s.w - 1) / 2), start, start + n - 1);
    const d = Math.hypot(x + .5 - s.w / 2, (y + .5 - Math.max(.5, s.h - 1)) * 1.6);
    if (d < distance) { best = { x: x + .5, y: y + .5 }; distance = d; }
  }
  grips.set(s, best);
  return best;
}

export function packingLayout(content                , game      , height        , scroll        ) {
  const bagHeight = clamp(height * .28, 184, 244);
  const bag = { x: 11, y: height - 62 - bagHeight, w: 368, h: bagHeight };
  const rows = content.rules.levels[game.level].box;
  const cell = Math.min(340 / rows[0].length, (bag.y - 63 - (height < 720 ? 124 : 158)) / rows.length);
  const w = rows[0].length * cell, h = rows.length * cell;
  const board = { x: (390 - w) / 2, y: bag.y - 53 - h, w, h, cell };
  const frame = { x: board.x - 15, y: board.y - 13, w: w + 30, h: h + 26 };
  const inner = { x: bag.x + 13, y: bag.y + 27, w: bag.w - 26, h: bag.h - 52 };
  const bagCell = cell * .4;
  let width = 0;
  const tiles = game.pieces.filter(p => p.place === 'bag').map(p => {
    const s = shape(content.masks[p.type], 0);
    const tile = { id: p.id, x: inner.x + width, y: inner.y, w: Math.max(80, Math.max(s.w, s.h) * bagCell + 12), h: inner.h };
    width += tile.w;
    return tile;
  });
  const maxScroll = Math.max(0, width - inner.w);
  const bagScroll = clamp(scroll, 0, maxScroll);
  for (const tile of tiles) tile.x += Math.max(0, inner.w - width) / 2 - bagScroll;
  const parcels = game.pieces.filter(p => p.place === 'post').map((p, i) => ({
    id: p.id, x: inner.x + i % 3 * 113, y: inner.y + Math.floor(i / 3) * 33, w: 110, h: 32
  }));
  const zip = { x: 11, y: height - 56, w: 368, h: 51 };
  const albumHeight = 134 + content.city.sections.length*88;
  const album = {x:15,y:(height-albumHeight)/2,w:360,h:albumHeight};
  const closeAlbum = {x:album.x+album.w-53,y:album.y+9,w:44,h:44};
  const file={x:album.x+19,y:album.y+70,w:album.w-38,h:42};
  const sectionRows = content.city.sections.map((section,index) => {
    const y = album.y+126+index*88, step = (album.w-28)/section.levels.length;
    const slots = section.levels.map((id,i) => ({id,x:album.x+14+i*step,y:y+21,w:step,h:52}));
    return {y,slots};
  });
  const receipt = {x:bag.x+12,y:bag.y+10,w:bag.w-24,h:bag.h-20};
  const next = {x:zip.x,y:zip.y+3,w:158,h:44};
  const replay = {...next,x:next.x+next.w+5,w:85};
  const home = {...next,x:replay.x+replay.w+5,w:115};
  const counter = {x:bag.x+4,y:bag.y-38,w:116,h:62};
  return {bag, inner, board, frame, tiles, parcels, bagCell, maxScroll, bagScroll, zip, album, closeAlbum, file, sectionRows,
    receipt,next,replay,home,counter,
    track: { start: zip.x + 29, end: zip.x + zip.w - 29, y: zip.y + 32, teeth: 24 },
    post: { x: 310, y: 7, w: 66, h: 88 }, card: { x: 12, y: 13, w: 138, h: 40 },
    assist: { x: 203, y: 10, w: 51, h: 77 }, clock: { x: 157, y: 16, w: 38, h: 38 },
    tool: { x: 258, y: bag.y - 46, w: 119, h: 33 } };
}
                                                             

export function hit(content                , game      , u               , point       , exclude         ) {
  if (contains(u.inner, point)) {
    const tile = u.tiles.find(t => t.id !== exclude && contains(t, point));
    if (tile) return game.pieces.find(p => p.id === tile.id);
  }
  const x = Math.floor((point.x - u.board.x) / u.board.cell), y = Math.floor((point.y - u.board.y) / u.board.cell);
  return game.pieces.find(p => p.id !== exclude && p.pose &&
    inside(shape(content.masks[p.type], p.pose.turn).rows, x - p.pose.x, y - p.pose.y));
}
