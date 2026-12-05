(function () {
  'use strict';
  const rules=typeof module==='object' ? require('./rules') : globalThis.GridRules;
  const lift=34;
  function layout(state, height, scroll=0, menu=false, pull=0) {
    if (state.level.art) {
      const bagHeight=Math.min(244,Math.max(184,height*.28));
      const bag={x:11,y:height-62-bagHeight,w:368,h:bagHeight};
      const stageTop=height<720?124:158;
      const rows=state.level.box, w=rows[0].length,h=rows.length;
      const cell=Math.min(340/w,(bag.y-63-stageTop)/h);
      const board={x:(390-w*cell)/2,y:bag.y-53-h*cell,w:w*cell,h:h*cell,cell};
      const frame={x:board.x-15,y:board.y-13,w:board.w+30,h:board.h+26};
      const inner={x:bag.x+13,y:bag.y+27,w:bag.w-26,h:bag.h-52};
      const bagCell=cell*.40;
      let stripWidth=0;
      const tiles=state.pieces.filter(p=>p.x===null && !p.mailed).map(p=>{
        const {w,h}=rules.shape(p.type,0,p.art);
        const width=Math.max(80,Math.max(w,h)*bagCell+12);
        const tile={id:p.id,x:inner.x+stripWidth,y:inner.y,w:width,h:inner.h};
        stripWidth+=width;
        return tile;
      });
      const maxScroll=Math.max(0,stripWidth-inner.w);
      const bagScroll=Math.min(scroll,maxScroll);
      for(const tile of tiles)tile.x+=Math.max(0,inner.w-stripWidth)/2-bagScroll+pull;
      const parcels=state.pieces.filter(p=>p.mailed).map((p,i)=>({
        id:p.id,x:23+i%3*115,y:bag.y+31+Math.floor(i/3)*32,w:112,h:30
      }));
      const zip={x:13,y:height-56,w:213,h:46};
      return {bag,frame,board,inner,tiles,parcels,maxScroll,bagScroll,bagCell,
        bagRail:{x:bag.x+13,y:bag.y+bag.h-25,w:inner.w,h:23},
        clueButton:{x:246,y:height<720?51:68,w:130,h:40},
        selector:{x:14,y:5,w:66,h:33},post:{x:240,y:height-56,w:137,h:46},
        levels:menu?[0,1,2,3].map(i=>({x:14+i*43,y:40,w:40,h:36})):[],
        reset:{x:281,y:6,w:97,h:34},zip,
        zipTrack:{start:zip.x+25,end:zip.x+zip.w-24,y:zip.y+31,teeth:24}};
    }
    const bag={x:16,y:height-222,w:358,h:151};
    const stage={x:16,y:177,w:358,h:bag.y-215};
    const rows=state.level.box, w=rows[0].length,h=rows.length;
    const cell=Math.min(24,(stage.w-28)/w,(stage.h-26)/h);
    const board={x:195-w*cell/2,y:stage.y+(stage.h-h*cell)/2,w:w*cell,h:h*cell,cell};
    const frame={x:board.x-14,y:board.y-13,w:board.w+28,h:board.h+26};
    const cols=Math.ceil(state.level.bag.length/2);
    const inner={x:bag.x+6,y:bag.y+23,w:bag.w-12,h:104};
    const slot=Math.max(68,Math.min(94,inner.w/cols));
    const maxScroll=Math.max(0,cols*slot-inner.w);
    const offset=(inner.w-Math.min(inner.w,cols*slot))/2-Math.min(maxScroll,Math.max(0,scroll));
    const tiles=state.pieces.filter(p=>p.x===null).map(p=>({
      id:p.id,x:inner.x+offset+Math.floor(p.id/2)*slot,y:inner.y+p.id%2*52,w:slot,h:52
    }));
    return {bag,frame,board,inner,tiles,maxScroll,slot,bagScroll:Math.min(scroll,maxScroll),
      clueButton:{x:239,y:88,w:135,h:40},
      levels:[0,1,2,3].map(i=>({x:16+i*47,y:42,w:43,h:37})),
      reset:{x:280,y:42,w:94,h:37},zip:{x:16,y:height-59,w:358,h:46}};
  }
  function inRect(rect,x,y) { return x>=rect.x && y>=rect.y && x<rect.x+rect.w && y<rect.y+rect.h; }
  function at(state,ui,x,y,exclude) {
    if (inRect(ui.inner,x,y)) {
      const tile=ui.tiles.find(t=>t.id!==exclude && inRect(t,x,y));
      if (tile) return state.pieces.find(p=>p.id===tile.id);
    }
    const b=ui.board,cx=Math.floor((x-b.x)/b.cell),cy=Math.floor((y-b.y)/b.cell);
    return state.pieces.find(p=>p.id!==exclude && rules.covers(p,cx,cy));
  }
  // Grip near the lower edge so even a large model stays above the fingertip.
  // The aiming point lies in the silhouette, including on concave items.
  function anchor(p) {
    const s=rules.shape(p.type,p.turn,p.art);
    if (s.grip) return s.grip;
    let closest, distance=Infinity;
    for (const [y,start,n] of s.spans) {
      const x=Math.min(start+n-1,Math.max(start,Math.floor((s.w-1)/2)));
      const d=Math.hypot(x+.5-s.w/2,(y+.5-Math.max(.5,s.h-1)) * 1.6);
      if (d<distance) { closest={x:x+.5,y:y+.5}; distance=d; }
    }
    s.grip=closest;
    return closest;
  }
  function rawPose(p,board,x,y) {
    const a=anchor(p);
    return {x:(x-board.x)/board.cell-a.x,y:(y-lift-board.y)/board.cell-a.y};
  }
  const api={layout,inRect,at,anchor,rawPose,lift};
  if (typeof module==='object') module.exports=api;
  else globalThis.GridLayout=api;
})();
