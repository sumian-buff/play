const copy = {"lessons":{"cook":"按住米饭，拖到海苔上做饭团","pack":"把饭团拖进箱子","rotate":"点一下物件，转 90 度","hold":"按住袋中物件，看真实大小","photo":"按住相机，拖到灯塔上"},"shoot":"用相机拍下","empty":"相纸用完了","packCamera":"相机要装进箱子","home":"回小屋","carryHome":"提箱回小屋","shortSection":{"market":"早市","lighthouse":"灯塔","night-market":"夜市","ferry":"渡轮"},"choose":"选关","clear":"封箱！","skipClear":"轻点收好","record":"新纪录","next":"下一关 ›","replay":"重玩"};
import { drawTutorial } from './tutorial.js';
                                                                 
                                              
                                                     
import { cardReadMs, catExitMs, clearTiming, glideMs } from './packing-play.js';
import { boxMask, shellRows } from '../core/box.js';
import { canSplit } from '../core/packing.js';
import { noteText } from '../core/notes.js';
import { aruanNote, chapterSheet, chapterTicket, clearOnCase, receipt } from './packing-paper.js';
import { clamp, grip, lift, orientation, shape } from './packing-layout.js';
                                                

                                    
const dark = '#503622', cream = '#fff0d0';
const shellRims = new WeakMap                 ();
const catLinings = new WeakMap           ();
                                                
const edges = new WeakMap                 ();
function ink(c     , text        , x        , y        , size        , color = dark) {
  c.fillStyle = color;
  c.font = '600 '+size+'px "Kaiti SC", STKaiti, KaiTi, "FangSong", serif';
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text,x,y);
}
/** Bag names sit under each tile: shrink a long name, then wrap it, so it never runs into the neighbour's. */
function inkFit(c     , text        , x        , y        , maxW        ) {
  const width = (size        , s        ) => {
    c.font = '600 '+size+'px "Kaiti SC", STKaiti, KaiTi, "FangSong", serif'; return c.measureText?.(s)?.width ?? 0;
  };
  for (const size of [13,12,11]) if (width(size,text) <= maxW) return ink(c,text,x,y,size);
  const cut = Math.ceil(text.length/2), size = width(11,text.slice(0,cut)) <= maxW ? 11 : 10;
  ink(c,text.slice(0,cut),x,y-6,size); ink(c,text.slice(cut),x,y+6,size);
}
function shadow(c     , blur = 4) {
  c.shadowColor = 'rgba(63,35,20,.42)'; c.shadowOffsetY = 2; c.shadowBlur = blur;
}
function stampShape(c     , spans                 , x        , y        , k        , color        ) {
  c.beginPath();
  for (const [row,start,n] of spans) c.rect(x+start*k,y+row*k,n*k,k);
  c.fillStyle = color; c.fill();
}
function traceOutline(c     , rows      , x        , y        , k        ) {
  let segments = edges.get(rows);
  if (!segments) {
    segments = [];
    const w = rows[0].length, h = rows.length;
    for (const vertical of [false,true]) {
      const across = vertical ? w : h, along = vertical ? h : w;
      const occupied = (a       ,b       ) => (vertical ? rows[b]?.[a] : rows[a]?.[b]) === '#';
      for (let a=0;a<=across;a++) {
        let start = -1;
        for (let b=0;b<=along;b++) {
          if (b<along && occupied(a,b)!==occupied(a-1,b)) {
            if (start<0) start = b;
          } else if (start>=0) {
            segments.push(vertical ? [a,start,a,b] : [start,a,b,a]); start = -1;
          }
        }
      }
    }
    edges.set(rows,segments);
  }
  c.beginPath();
  for (const [x0,y0,x1,y1] of segments) {
    c.moveTo(x+x0*k,y+y0*k); c.lineTo(x+x1*k,y+y1*k);
  }
}
function pocketWatch(c     , r      , face                                  , time        ) {
  const warning = face.phase !== 'day';
  const pulse = face.phase === 'urgent' ? 1+.075*Math.pow(Math.max(0,Math.cos(time*Math.PI/500)),6) : 1;
  const hand = -Math.PI/2+face.fraction*Math.PI*2;
  c.save(); c.translate(r.x+r.w/2,r.y+r.h/2); c.scale(pulse,pulse);
  shadow(c,4);
  c.fillStyle='#bd9458'; c.fillRect(-4,-22,8,7);
  c.beginPath(); c.arc(0,0,18,0,Math.PI*2); c.fill();
  c.shadowColor='transparent';
  c.strokeStyle='#62412a'; c.lineWidth=1.6; c.stroke();
  c.beginPath(); c.arc(0,0,14.7,0,Math.PI*2); c.fillStyle=warning?'#ac4739':'#f7deb2'; c.fill();
  c.strokeStyle='#806042'; c.lineWidth=1; c.stroke();
  if (face.fraction>0) {
    c.beginPath(); c.arc(0,0,14.6,-Math.PI/2,hand);
    c.strokeStyle=warning?'#f4b18a':'#ba8a4b'; c.lineWidth=1.5; c.stroke();
  }
  c.beginPath();
  for (let i=0;i<12;i++) {
    const a = i*Math.PI/6, sx = Math.cos(a), sy = Math.sin(a);
    const inner = i%3===0 ? 10 : 11.5;
    c.moveTo(sx*inner,sy*inner); c.lineTo(sx*13,sy*13);
  }
  c.strokeStyle=warning?'#ffdfae':'#896747'; c.stroke();
  c.beginPath(); c.moveTo(0,0); c.lineTo(Math.cos(hand)*11,Math.sin(hand)*11);
  c.strokeStyle=warning?'#fff3d4':'#613c27'; c.lineWidth=1.8; c.stroke();
  c.beginPath(); c.arc(0,0,1.8,0,Math.PI*2); c.fillStyle=c.strokeStyle; c.fill(); c.restore();
}
function assistTag(c     , r      , ad         ) {
  c.save(); c.translate(r.x+r.w/2,r.y+r.h/2); c.rotate(.06);
  const w=r.w/2,h=r.h/2-3;
  shadow(c,4); c.beginPath(); c.moveTo(-w,-h+10); c.lineTo(-w+10,-h); c.lineTo(w-8,-h);
  c.lineTo(w,-h+8); c.lineTo(w,h); c.lineTo(-w,h); c.closePath();
  c.fillStyle='#c69661'; c.fill(); c.shadowColor='transparent';
  c.lineWidth=1.2; c.strokeStyle='#795137'; c.stroke();
  c.beginPath(); c.moveTo(-w+3,-h+12); c.lineTo(-w+11,-h+3); c.lineTo(w-9,-h+3);
  c.lineTo(w-3,-h+10); c.lineTo(w-3,h-4); c.lineTo(-w+3,h-4); c.closePath();
  c.setLineDash([2,2]); c.stroke(); c.setLineDash([]);
  c.beginPath(); c.arc(0,-h+12,3.2,0,Math.PI*2); c.fillStyle='#624735'; c.fill();
  c.beginPath(); c.moveTo(-1,-h+11); c.bezierCurveTo(-20,-h-16,17,-h-10,1,-h+13);
  c.lineWidth=1.5; c.strokeStyle='#795137'; c.stroke();
  const words = ad ? ['试玩广告','点此取消'] : ['看广告','帮我摆','一件'];
  words.forEach((word,i) => ink(c,word,0,-9+i*15,11,'#402b1d'));
  c.restore();
}
function straps(c     , b      , elapsed        ) {
  const t = clamp(elapsed/240,0,1), free = (1-t)**3, cx = b.x+b.w/2, cy = b.y+b.h/2;
  c.save();
  for (const dx of [-1,1]) for (const dy of [-1,1]) {
    const x = dx*b.w*.48, y = dy*b.h*.41;
    c.beginPath(); c.moveTo(cx+x,cy+y); c.lineTo(cx+x*free*.84,cy+y*free*.84);
    c.strokeStyle = '#423d30'; c.lineWidth = 6.8; c.stroke();
    c.strokeStyle = '#a39970'; c.lineWidth = 4.9; c.stroke();
    c.setLineDash([1,2]); c.strokeStyle = '#e2c99b'; c.lineWidth = .9; c.stroke(); c.setLineDash([]);
  }
  if (t>.65) {
    c.translate(cx,cy); c.rotate(-.12); c.fillStyle = '#614b31'; c.fillRect(-6,-4.5,12,9);
    c.strokeStyle = '#edc681'; c.lineWidth = 1.8; c.strokeRect(-6,-4.5,12,9);
    c.fillStyle = '#d9b374'; c.fillRect(-1,-4,2,8);
  }
  c.restore();
}
function cooking(c     , x        , y        , age        ) {
  const t = clamp(age/650,0,1);
  c.save(); c.translate(x,y);
  c.globalAlpha = Math.sin(Math.PI*(.12+.88*t));
  c.strokeStyle = '#fff6df'; c.lineWidth = 2.6; c.lineCap = 'round';
  c.beginPath(); c.moveTo(0,-10-t*24);
  c.bezierCurveTo(16,-23-t*22,-15,-29-t*23,3,-40-t*25); c.stroke();
  for (let i=0;i<5;i++) {
    const a = -2.9+i*.67, r = 19+t*29, sx = Math.cos(a)*r, sy = Math.sin(a)*r;
    const n = 3+2*Math.sin(Math.PI*t);
    c.beginPath(); c.moveTo(sx,sy-n); c.quadraticCurveTo(sx,sy,sx+n,sy);
    c.quadraticCurveTo(sx,sy,sx,sy+n); c.quadraticCurveTo(sx,sy,sx-n,sy);
    c.quadraticCurveTo(sx,sy,sx,sy-n); c.fillStyle = i%2 ? '#fff7de' : '#ffe19b'; c.fill();
  }
  c.restore();
}

export function drawPacking(c     , play             ) {
  const { app, content } = play, { city, pictures, masks } = content, game = app.game, level = play.level();
  const section=city.sections.find(s => s.levels.includes(level.id)) ;
  const u = play.ui(), b = u.board, f = u.frame, g = app.gesture, v = app.preview;
  const held = game.pieces.find(p => p.id === g?.id);
  const splitting=held && g?.mode==='drag' && canSplit(content.rules,held);
  const count = game.pieces.filter(p => p.place === 'bag').length;
  const image = (id        , r      ) => c.drawImage(pictures[id],r.x,r.y,r.w,r.h);
  function cat(r     ,id       ,perched       ) {
    const elapsed=app.catExit ? app.time-app.catExit.at : app.closed!==null ? catExitMs : 0;
    const leap=clamp((elapsed-320)/480,0,1), stretch=Math.sin(Math.PI*clamp(elapsed/320,0,1));
    const roll=app.catRoll===null ? 0 : Math.sin(Math.PI*clamp((app.time-app.catRoll)/540,0,1));
    const cx=r.x+r.w/2, cy=r.y+r.h/2;
    const x=cx+(f.x+f.w-r.w*.47-cx)*leap, y=cy+(f.y+2-cy)*leap-Math.sin(leap*Math.PI)*r.h*.95;
    c.save();c.translate(x,y);c.rotate(roll*.36-Math.sin(leap*Math.PI)*.22);
    c.scale(1+stretch*.26,1-stretch*.16);
    if (roll>0) {
      c.beginPath();c.moveTo(r.w*.27,r.h*.22);
      c.quadraticCurveTo(r.w*.63,r.h*.44,r.w*(.45+.12*roll),r.h*(.13-.37*roll));
      c.strokeStyle='#c87e41';c.lineWidth=r.w*.12;c.lineCap='round';c.stroke();
    }
    if (leap===1 && perched==='orange-cat') {
      const sprite=pictures[perched]                    ;
      // Leave the ferry crate below its paws out of the suitcase scene.
      c.drawImage(sprite,0,0,sprite.width,sprite.height*.826,-r.w/2,-r.h/2,r.w,r.h);
    } else image(leap===1?perched:id,{x:-r.w/2,y:-r.h/2,w:r.w,h:r.h});
    c.restore();
  }
  function tag(r      , text        , size = 15) {
    image('reset-tag',r);
    // Long pair names (e.g. two Suzhou photo items) shrink to stay inside the tag, right of its ring.
    c.font = '600 '+size+'px "Kaiti SC", STKaiti, KaiTi, "FangSong", serif';
    const room = r.w*.8, wide = c.measureText?.(text)?.width ?? 0;
    if (wide > room) size = Math.max(10,Math.floor(size*room/wide));
    ink(c,text,r.x+r.w*.55,r.y+r.h*.52,size);
  }
  function piece(p       , cx        , cy        , k        , effects = true) {
    const turn = orientation(p), s = shape(masks[p.type],0);
    const age = app.cooked?.id === p.id && effects ? app.time-app.cooked.at : Infinity;
    const landing = app.landing?.id === p.id && effects ? clamp((app.time-app.landing.at)/240,0,1) : 1;
    cy -= 14*(1-landing)**3;
    if (app.glide?.id === p.id && effects && p.pose) {
      const left = (1-clamp((app.time-app.glide.at)/glideMs,0,1))**3;
      cx += (app.glide.from.x-p.pose.x)*k*left;
      cy += (app.glide.from.y-p.pose.y)*k*left;
    }
    if (app.shake?.id === p.id) {
      const dt = app.time-app.shake.at;
      cx += Math.sin(dt/18)*3*(1-dt/240);
    }
    const t = clamp(age/250,0,1), pop = t===1 ? 1 : .72+.28*t+.38*Math.sin(Math.PI*t);
    c.save(); c.translate(cx,cy); c.rotate(turn*Math.PI/2); c.scale(k*pop,k*pop);
    if (app.pairHint?.pieces.includes(p.id)) { c.shadowColor='#ffdb67'; c.shadowBlur=14; }
    const sticker = pictures[p.type]                    ;
    const w = sticker.width === s.w*2-1 ? s.w-.5 : s.w;
    const h = sticker.height === s.h*2-1 ? s.h-.5 : s.h;
    c.drawImage(sticker,-s.w/2,-s.h/2,w,h);
    if (Object.hasOwn(level.tools ?? {},p.type)) {
      c.beginPath();
      for (const [row,start,n] of s.spans) c.rect(start-s.w/2,row-s.h/2,n,1);
      c.clip();
      c.fillStyle='#483b31'; c.fillRect(-s.w*.22,s.h*.24,s.w*.44,4);
      for (let i=0;i<p.paper;i++) {
        c.fillStyle=i%2?'#e9c89d':'#fff0cf';
        c.fillRect(-s.w*.18+i*2,s.h*.24+i*5,s.w*.36,5);
      }
    }
    c.restore();
    if (Object.hasOwn(level.tools ?? {},p.type)) {
      const radius=clamp(k*8,6,10), tagX=cx+s.w*k*.24, tagY=cy+s.h*k*.20;
      c.beginPath(); c.arc(tagX,tagY,radius,0,Math.PI*2); c.fillStyle='#b89155'; c.fill();
      c.strokeStyle='#664729'; c.lineWidth=1; c.stroke();
      ink(c,String(p.paper),tagX,tagY,radius*1.55,'#382a1e');
    }
    if (age<650 && !app.cooked?.photo) cooking(c,cx,cy,age);
  }
  const sealed=app.closed!==null, age=play.clearAge();
  c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
  const bg = pictures[section.background]                    ;
  const lift = app.height<760 ? section.backgroundLift ?? 0 : 0;
  const bgScale = Math.max(390/bg.width,(app.height+lift)/bg.height);
  c.drawImage(bg,(390-bg.width*bgScale)/2,(app.height+lift-bg.height*bgScale)/2-lift,bg.width*bgScale,bg.height*bgScale);
  const clock = play.clock();
  const dusk = clamp(1-clock.fraction*level.dayMs/90000,0,1);
  if (dusk) {
    c.fillStyle = 'rgba(224,117,52,'+dusk*.36+')'; c.fillRect(0,0,390,app.height);
    c.fillStyle = 'rgba(54,57,103,'+dusk*dusk*.46+')'; c.fillRect(0,0,390,app.height);
  }
  chapterTicket(c,play,u.card,section);
  if (level.sign && !sealed) {
    const {text,style}=level.sign, w=Math.max(105,text.length*13+22);
    const x=(390-w)/2,y=f.y-31;
    c.save();c.fillStyle=style==='red'?'#994936':style==='slate'?'#4a5249':'#ad794a';
    c.fillRect(x,y,w,24);c.strokeStyle='#78533a';c.strokeRect(x+2,y+2,w-4,20);
    ink(c,text,195,y+12,13,'#fff2d7');c.restore();
  }
  pocketWatch(c,u.clock,clock,app.time);
  image('post-stamp-slot',u.post);
  const postLabel = game.phase === 'packing' ? '取回 ' : '已寄 ';
  ink(c,u.parcels.length ? postLabel+u.parcels.length+' 件' : '寄回家',u.post.x+u.post.w/2,u.post.y+u.post.h*.79,12);
  c.save();
  const snug = app.strapped === null ? Infinity : app.time-app.strapped;
  if (snug<350) c.translate(Math.sin(snug/21)*3*(1-snug/350),Math.sin(snug/31)*(1-snug/350));
  const impact=age-(app.zipFrom===1 ? 0 : clearTiming.lid);
  if (sealed && impact>=0 && impact<280) {
    const t=impact/280, squash=Math.sin(t*2*Math.PI)*(1-t)**2;
    const x=f.x+f.w/2,y=f.y+f.h;
    c.translate(x,y); c.scale(1+.032*squash,1-.086*squash); c.translate(-x,-y);
  }
  c.save(); shadow(c,7); image('case',f); c.restore();
  const lid = play.lidProgress();
  if (lid<1) {
    // The painted case has rounded inner corners. Use its fabric inside the actual board.
    const lining = pictures.case                    ;
    c.drawImage(lining,lining.width*.13,lining.height*.15,lining.width*.74,lining.height*.70,b.x,b.y,b.w,b.h);
    if (level.box.rows || level.box.bands) {
      const shell=shellRows(level.box);
      let rim = shellRims.get(shell);
      if (!rim) {
        rim = shape(shell.map(row => row.replace(/[.#]/g, ch => ch === '.' ? '#' : '.')),0);
        shellRims.set(shell,rim);
      }
      stampShape(c,rim.spans,b.x,b.y,b.cell,'rgba(66,43,31,.82)');
    }
    for (const part of level.box.fittings) {
      const s = shape(masks[part.art],0);
      c.save();
      if (app.pairHint?.fittings.includes(part.id ?? part.art)) { c.shadowColor='#ffdb67'; c.shadowBlur=14; }
      const rect={x:b.x+part.x*b.cell,y:b.y+part.y*b.cell,w:s.w*b.cell,h:s.h*b.cell};
      if (part.interaction==='sleeping-cat') { if (!app.catExit && !sealed) cat(rect,part.art,part.perchedArt); }
      else image(part.art,rect);
      c.restore();
    }
    c.save();
    let outline=content.rules.levels[game.level].box;
    if (level.box.fittings.some(part=>part.interaction==='sleeping-cat')) {
      // Stitch the lining and woodwork; the cat moves independently of the fabric.
      if (!catLinings.has(outline)) {
        const fittings=level.box.fittings.filter(p=>!p.interaction).map(p=>({...p,id:p.id??p.art,rows:masks[p.art]}));
        catLinings.set(outline,boxMask({shell:{rows:shellRows(level.box)},fittings}).rows);
      }
      outline=catLinings.get(outline) ;
    }
    traceOutline(c,outline,b.x,b.y,b.cell);
    c.strokeStyle='#362c22'; c.lineWidth=2.5; c.stroke();
    c.setLineDash([2.6,2]); c.strokeStyle='#e9ca94'; c.lineWidth=1.3; c.stroke(); c.restore();
    const clue = app.hint;
    if (clue && !clue.mix) stampShape(c,shape(masks[clue.type],clue.turn).spans,b.x+clue.x*b.cell,b.y+clue.y*b.cell,b.cell,'rgba(255,236,181,.4)');
    if (v?.dest && held) {
      const s = shape(masks[held.type],orientation(held)), x=b.x+v.dest.x*b.cell, y=b.y+v.dest.y*b.cell;
      stampShape(c,s.spans,x,y,b.cell,'rgba(255,235,183,.30)');
      if (v.kind==='valid') {
        traceOutline(c,s.rows,x,y,b.cell);
        c.lineWidth=1.65; c.strokeStyle='#ffedb7'; c.stroke();
      }
    }
    for (const p of game.pieces) {
      if (!p.pose || (held?.id === p.id && g?.mode === 'drag')) continue;
      const s = shape(masks[p.type],p.pose.turn);
      piece(p,b.x+(p.pose.x+s.w/2)*b.cell,b.y+(p.pose.y+s.h/2)*b.cell,b.cell);
    }
    if (app.strapped !== null) straps(c,b,app.time-app.strapped);
    if (app.seam) {
      c.save(); c.globalAlpha=1-clamp((app.time-app.seam.at)/380,0,1);
      c.beginPath(); c.strokeStyle='#fff7cc'; c.shadowColor='#ffbf51'; c.shadowBlur=9; c.lineWidth=3;
      for (const face of app.seam.joint.faces) {
        const x=b.x+face.x*b.cell, y=b.y+face.y*b.cell;
        c.moveTo(x-face.ny*b.cell/2,y+face.nx*b.cell/2);
        c.lineTo(x+face.ny*b.cell/2,y-face.nx*b.cell/2);
      }
      c.stroke(); c.restore();
    }
  }
  if (lid>0) {
    c.save(); shadow(c,5+5*(1-lid));
    image('lid',{...f,y:f.y+f.h*(1-lid),h:f.h*lid}); c.restore();
    const seam=f.y+f.h-6, end=f.x+11+(f.w-22)*lid;
    c.beginPath(); c.moveTo(f.x+11,seam); c.lineTo(end,seam);
    c.strokeStyle='#4c3826'; c.lineWidth=3; c.stroke();
    c.setLineDash([1.4,2.3]); c.lineWidth=2; c.strokeStyle='#ecc27a'; c.stroke(); c.setLineDash([]);
  }
  if (app.catExit || sealed) {
    const part=level.box.fittings.find(f=>f.interaction==='sleeping-cat');
    if (part) {
      const s=shape(masks[part.art],0);
      cat({x:b.x+part.x*b.cell,y:b.y+part.y*b.cell,w:s.w*b.cell,h:s.h*b.cell},part.art,part.perchedArt);
    }
  }
  if (sealed) {
    if (age>=clearTiming.buckle) straps(c,b,age-clearTiming.buckle);
    clearOnCase(c,play,f,section);
    if (play.ending()) {
      const w = Math.min(f.w*.85,260), h = w*.38, x = (390-w)/2, y = b.y+b.h*.43-h/2;
      image('reset-tag',{x,y,w,h});
      const press = clamp((age-clearTiming.souvenir)/220,0,1);
      const d = h*.86*(1+.36*(1-press)**2);
      c.save(); c.translate(x+w*.32,y+h*.5-(1-press)*8); c.rotate(-.065);
      c.globalAlpha = .6+.4*press;
      image(section.gold,{x:-d/2,y:-d*.48,w:d,h:d*270/280}); c.restore();
      ink(c,section.name+'逛完了',x+w*.69,y+h*.50,w*.077);
      const reward = section.souvenir;
      if (reward && game.claimedUnique.includes(reward)) {
        const badgeY = y+h+3;
        tag({x:x+w*.17,y:badgeY+4,w:w*.81,h:36},section.souvenirName,13);
        image(reward,{x:x+w*.10,y:badgeY-7,w:40,h:50});
      }
    }
  }
  c.restore();
  image('paper-bag',u.bag);
  if (sealed) receipt(c,play,u.receipt);
  else if (app.parcels) {
    ink(c,'点一件取回',195,u.bag.y+18,15);
    for (const tile of u.parcels) {
      const p = game.pieces.find(p => p.id === tile.id) , s = shape(masks[p.type],orientation(p));
      piece(p,tile.x+17,tile.y+16,Math.min(28/s.w,27/s.h),false);
      ink(c,level.items[p.type],tile.x+67,tile.y+17,13);
    }
  } else {
    c.save(); c.beginPath(); c.rect(u.inner.x,u.inner.y,u.inner.w,u.inner.h); c.clip();
    for (const tile of u.tiles) {
      const p = game.pieces.find(p => p.id === tile.id) ;
      c.save();
      if (held?.id === p.id && (g?.mode === 'press' || g?.mode === 'drag')) c.globalAlpha = .28;
      if (v?.target === p.id) { c.shadowColor = '#fff1bb'; c.shadowBlur = 12; }
      piece(p,tile.x+tile.w/2,tile.y+(tile.h-16)/2,u.bagCell);
      inkFit(c,level.items[p.type],tile.x+tile.w/2,tile.y+tile.h-9,tile.w-4); c.restore();
    }
    c.restore();
    if (u.maxScroll) {
      const x = u.inner.x+u.inner.w*.28,w = u.inner.w*.44, y = u.bag.y+u.bag.h-16;
      const thumb = w*u.inner.w/(u.inner.w+u.maxScroll);
      c.fillStyle = '#cfaa77'; c.fillRect(x,y,w,3);
      c.fillStyle = '#805b3a'; c.fillRect(x+(w-thumb)*u.bagScroll/u.maxScroll,y,thumb,3);
    }
  }
  // Turn the luggage tag sideways: the loop stays on the left, the ink is upright.
  if (!sealed) {
    c.save(); c.translate(u.counter.x+u.counter.w/2,u.counter.y+u.counter.h/2); c.rotate(-.055);
    c.save(); c.rotate(-Math.PI/2); image('bag-tag-counter',{x:-28,y:-56,w:56,h:112}); c.restore();
    ink(c,'袋中还剩',15,-8,13); ink(c,count+' 件',15,9,16); c.restore();
  }
  if (!app.parcels && !app.album) drawTutorial(c,play);
  const z = u.zip, track = u.track;
  if (game.phase === 'packing' || (sealed && age<clearTiming.banner)) {
    image('zip-button',z);
    const fraction = play.zipProgress();
    const leather = pictures['zip-button']                    ;
    c.drawImage(leather,leather.width*.37,leather.height*.24,leather.width*.4,leather.height*.52,
      z.x+z.w*.09,z.y+z.h*.22,z.w*.25,z.h*.66);
    ink(c,'拉上拉链',z.x+z.w*.5,z.y+13,15,cream);
    c.beginPath(); c.moveTo(track.start,track.y); c.lineTo(track.end,track.y);
    c.strokeStyle = count ? '#635849' : '#372e25'; c.lineWidth=10; c.stroke();
    c.beginPath();
    for (let i=0;i<track.teeth;i++) {
      const x = track.start+(i+.5)*(track.end-track.start)/track.teeth;
      c.moveTo(x-1.4,track.y-3); c.lineTo(x+.4,track.y+(i<track.teeth*fraction ? 2 : -1));
      c.moveTo(x+1.6,track.y+3); c.lineTo(x-.2,track.y+(i<track.teeth*fraction ? -2 : 1));
    }
    c.strokeStyle = count ? '#b1a18a' : '#dfbd7d'; c.lineWidth = 1.35; c.stroke();
    const x = track.start+fraction*(track.end-track.start);
    c.drawImage(leather,leather.width*.102,leather.height*.35,leather.width*.047,leather.height*.55,
      x-8,track.y-6,16,19);
  } else if (sealed && age<clearTiming.ready) {
    tag({x:137,y:z.y+8,w:116,h:33},app.note .text,13);
  } else if (sealed) {
    const primary=play.sectionEnd() ? z : u.next;
    const breath=(1-Math.cos((age-clearTiming.ready)*Math.PI/950))/2;
    const pulse=1+.018*breath;
    c.save(); c.translate(primary.x+primary.w/2,primary.y+primary.h/2); c.scale(pulse,pulse);
    c.shadowColor='rgba(246,205,135,'+(.14+.18*breath)+')'; c.shadowBlur=3+5*breath;
    tag({x:-primary.w/2,y:-primary.h/2,w:primary.w,h:primary.h},app.note .text,17); c.restore();
    if (!play.sectionEnd()) {tag(u.replay,copy.replay,14); tag(u.home,copy.home,14);}
  } else tag(z,game.phase==='renew-or-home' ? '再住一晚' : copy.next,17);
  if (game.phase === 'renew-or-home') { tag(u.tool,'回家'); ink(c,'今日收获',195,u.inner.y+15,24); }
  else if (splitting) tag(u.tool,'拆回原料');
  if (!app.album && !app.parcels && game.phase==='packing' && app.offered && count) assistTag(c,u.assist,app.ad);
  if (g && held && (g.mode === 'drag' || (g.mode === 'press' && held.place==='bag'))) {
    const s = shape(masks[held.type],orientation(held)), a = g.grab ?? grip(s);
    const tipY = g.y-(g.grab ? 0 : lift);
    if (!g.grab) {
      c.beginPath(); c.moveTo(g.x,g.y-5); c.lineTo(g.x,tipY); c.lineWidth = 1.5; c.strokeStyle = '#796b52'; c.stroke();
    }
    c.save(); c.globalAlpha = v?.dest ? .55 : .93; shadow(c,7);
    piece(held,g.x+(s.w/2-a.x)*b.cell,tipY+(s.h/2-a.y)*b.cell,b.cell,false); c.restore();
    if (v?.dest && v.blocked) stampShape(c,v.blocked,b.x+v.dest.x*b.cell,b.y+v.dest.y*b.cell,b.cell,'rgba(240,124,108,.78)');
    if (v?.kind === 'merge') {
      c.beginPath(); c.arc(g.x+19,tipY-23,12,0,Math.PI*2); c.fillStyle = '#ffeab4'; c.fill();
      ink(c,'✦',g.x+19,tipY-23,15,'#a66632');
    }
  }
  if (!app.album && game.phase==='packing') {
    const mix = app.hint?.mix;
    const pairNames=app.pairHint?.pieces.map(id=>level.items[game.pieces.find(p=>p.id===id) .type]);
    if (app.pairHint?.fittings.length) pairNames?.push('内胆配件');
    const message = app.note?.text ?? (pairNames ? pairNames.join(' · ') :
      mix && level.recipes.some(r => r.kind==='photo' && r.result===mix.result) ? copy.shoot+level.items[mix.to] : mix ? level.items[mix.from]+' + '+level.items[mix.to]+' → '+level.items[mix.result] : null);
    const near = app.note?.near;
    if (message) tag(near ? {x:clamp(near.x-49,12,280),y:Math.max(119,near.y-37),w:98,h:29} :
      {x:131,y:u.bag.y-(splitting ? 80:47),w:246,h:30},message,14);
  }
  if (app.cooked?.photo) {
    const flash=1-clamp((app.time-app.cooked.at)/210,0,1);
    c.fillStyle='rgba(255,250,231,'+.75*flash+')'; c.fillRect(0,0,390,app.height);
  }
  if (app.album) chapterSheet(c,play,u);
  if (app.card) {
    const age=app.time-app.card.at, entrance=(1-clamp(age/290,0,1))**3;
    const x=37+entrance*330, y=clamp(b.y+b.h*.53-75,85,app.height-170);
    c.fillStyle='rgba(48,33,25,.24)'; c.fillRect(0,0,390,app.height);
    c.save(); c.translate(x,y); c.rotate(-.035); shadow(c,7);
    aruanNote(c,pictures,app.card.id ? noteText[app.card.id] : app.card.text,{x:0,y:0,w:316,h:160});
    if (age>=cardReadMs) ink(c,'轻点收起',165,137,12,'#815c43');
    c.restore();
  }
  c.restore();
}
