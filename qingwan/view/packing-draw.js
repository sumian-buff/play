const copy = {"lessons":{"cook":"按住米饭，拖到海苔上做饭团","pack":"把饭团拖进箱子","rotate":"点一下物件，转 90 度","hold":"按住袋中物件，看真实大小","photo":"按住相机，拖到灯塔上"},"shoot":"用相机拍下","empty":"相纸用完了","packCamera":"相机要装进箱子","home":"回小屋","carryHome":"提箱回小屋"};
import { drawTutorial } from './tutorial.js';
                                                           
                                              
import { nextLevel } from '../core/game.js';
                                                     
import { clamp, grip, lift, orientation, shape, stampCenter } from './packing-layout.js';
                                                

                                    
const dark = '#503622', cream = '#fff0d0';
const shellRims = new WeakMap                 ();
function ink(c     , text        , x        , y        , size        , color = dark) {
  c.fillStyle = color;
  c.font = '600 '+size+'px "Kaiti SC", STKaiti, KaiTi, "FangSong", serif';
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text,x,y);
}
function shadow(c     , blur = 4) {
  c.shadowColor = 'rgba(63,35,20,.42)'; c.shadowOffsetY = 2; c.shadowBlur = blur;
}
function silhouette(c     , s           , x        , y        , k        , color        ) {
  c.save(); c.translate(x,y); c.scale(k,k);
  c.beginPath();
  for (const [row,start,n] of s.spans) c.rect(start,row,n,1);
  c.fillStyle = color; c.fill(); c.restore();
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
  const count = game.pieces.filter(p => p.place === 'bag').length;
  const image = (id        , r      ) => c.drawImage(pictures[id],r.x,r.y,r.w,r.h);
  function tag(r      , text        , size = 15) {
    image('reset-tag',r); ink(c,text,r.x+r.w*.55,r.y+r.h*.52,size);
  }
  function piece(p       , cx        , cy        , k        , effects = true) {
    const turn = orientation(p), s = shape(masks[p.type],0);
    const age = app.cooked?.id === p.id && effects ? app.time-app.cooked.at : Infinity;
    const landing = app.landing?.id === p.id && effects ? clamp((app.time-app.landing.at)/240,0,1) : 1;
    cy -= 14*(1-landing)**3;
    if (app.shake?.id === p.id) {
      const dt = app.time-app.shake.at;
      cx += Math.sin(dt/18)*3*(1-dt/240);
    }
    const t = clamp(age/250,0,1), pop = t===1 ? 1 : .72+.28*t+.38*Math.sin(Math.PI*t);
    c.save(); c.translate(cx,cy); c.rotate(turn*Math.PI/2); c.scale(k*pop,k*pop);
    c.drawImage(pictures[p.type],-s.w/2,-s.h/2,s.w,s.h);
    if (Object.hasOwn(level.tools ?? {},p.type)) {
      // Paper edges protrude from the camera slot, even in the bag thumbnail.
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
  const cardOpen = app.stamped || app.album;
  const next = nextLevel(content.rules,game);
  function card(r      , large = false) {
    const shown=large?city.sections[app.page]:section;
    image(shown.card,r);
    const [head,tail] = large ? [shown.name,'点章位选关'] : [city.name,section.name];
    if (shown.titleSplit) {
      ink(c,head,r.x+r.w*.28,r.y+r.h*.315,r.w*.064);
      ink(c,tail,r.x+r.w*.75,r.y+r.h*.315,r.w*.064);
    } else ink(c,head+' · '+tail,r.x+r.w*.51,r.y+r.h*.315,r.w*.064);
    for (const id of shown.levels) {
      const slot = content.levels[id].stampSlot, {x,y} = stampCenter(r,slot,shown);
      const stars = game.cleared[id];
      if (stars && !(id===game.level && app.closed!==null && !app.stamped)) {
        const t = id===game.level && app.stamped ? clamp((app.time-app.closed -860)/180,0,1) : 1;
        const d = r.w*.118*(1+.45*(1-t));
        c.save(); c.translate(x,y-r.h*.045-(1-t)*5); c.rotate(-.09);
        image(shown.stamp,{x:-d/2,y:-d/2,w:d,h:d}); c.restore();
        ink(c,'★'.repeat(stars),x,y+r.h*.108,r.w*.052,'#723916');
      } else {
        ink(c,String(city.levels.indexOf(id)+1),x,y,r.w*.074,id===next ? '#8d3726' : '#ac9070');
      }
    }
  }
  c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
  const bg = pictures[section.background]                    ;
  const bgScale = Math.max(390/bg.width,app.height/bg.height);
  c.drawImage(bg,(390-bg.width*bgScale)/2,(app.height-bg.height*bgScale)/2,bg.width*bgScale,bg.height*bgScale);
  const dusk = clamp(1-game.remainingMs/90000,0,1);
  if (dusk) {
    c.fillStyle = 'rgba(224,117,52,'+dusk*.36+')'; c.fillRect(0,0,390,app.height);
    c.fillStyle = 'rgba(54,57,103,'+dusk*dusk*.46+')'; c.fillRect(0,0,390,app.height);
  }
  card(u.card);
  tag({x:12,y:94,w:185,h:25},'第'+(city.levels.indexOf(level.id)+1)+'关 · '+level.name,13);
  image('post-stamp-slot',u.post);
  const postLabel = game.phase === 'packing' ? '取回 ' : '已寄 ';
  ink(c,u.parcels.length ? postLabel+u.parcels.length+' 件' : '寄回家',u.post.x+u.post.w/2,u.post.y+u.post.h*.79,12);
  c.save();
  const snug = app.strapped === null ? Infinity : app.time-app.strapped;
  if (snug<350) c.translate(Math.sin(snug/21)*3*(1-snug/350),Math.sin(snug/31)*(1-snug/350));
  c.save(); shadow(c,7); image('case',f); c.restore();
  if (level.box.rows) {
    let rim = shellRims.get(level.box.rows);
    if (!rim) {
      rim = shape(level.box.rows.map(row => row.replace(/[.#]/g, ch => ch === '.' ? '#' : '.')),0);
      shellRims.set(level.box.rows,rim);
    }
    silhouette(c,rim,b.x,b.y,b.cell,'#614f3a');
  }
  for (const part of level.box.fittings) {
    const s = shape(masks[part.art],0);
    image(part.art,{x:b.x+part.x*b.cell,y:b.y+part.y*b.cell,w:s.w*b.cell,h:s.h*b.cell});
  }
  const clue = app.hint;
  if (clue && !clue.mix) silhouette(c,shape(masks[clue.type],clue.turn),b.x+clue.x*b.cell,b.y+clue.y*b.cell,b.cell,'rgba(255,236,181,.4)');
  for (const p of game.pieces) {
    if (!p.pose || (held?.id === p.id && g?.mode === 'drag')) continue;
    const s = shape(masks[p.type],p.pose.turn);
    piece(p,b.x+(p.pose.x+s.w/2)*b.cell,b.y+(p.pose.y+s.h/2)*b.cell,b.cell);
  }
  if (v?.dest && held) {
    const s = shape(masks[held.type],orientation(held));
    silhouette(c,s,b.x+v.dest.x*b.cell,b.y+v.dest.y*b.cell,b.cell,v.kind==='valid' ? '#84c57c' : '#d97966');
  }
  if (app.strapped !== null) straps(c,b,app.time-app.strapped);
  if (app.closed !== null) {
    const fraction = clamp((app.time-app.closed-180)/(860-180),0,1);
    const t = clamp(fraction/.68,0,1);
    if (t>0) image('lid',{...f,h:f.h*t*t*(3-2*t)});
    if (fraction>.64) {
      const seam = f.y+f.h-6, end = f.x+11+(f.w-22)*clamp((fraction-.64)/.36,0,1);
      c.beginPath(); c.moveTo(f.x+11,seam); c.lineTo(end,seam); c.strokeStyle = '#4c3826'; c.lineWidth = 3; c.stroke();
      c.setLineDash([1.4,2.3]); c.lineWidth = 2; c.strokeStyle = '#ecc27a'; c.stroke(); c.setLineDash([]);
      c.fillStyle = '#d6aa60'; c.fillRect(end-4,seam-3,10,5);
    }
    if (app.stamped && level.id===section.levels.at(-1)) {
      const w = Math.min(f.w*.85,260), h = w*.38, x = (390-w)/2, y = b.y+b.h*.43-h/2;
      image('reset-tag',{x,y,w,h});
      const press = clamp((app.time-app.closed -860)/220,0,1);
      const d = h*.86*(1+.36*(1-press)**2);
      c.save(); c.translate(x+w*.32,y+h*.5-(1-press)*8); c.rotate(-.065);
      c.globalAlpha = .6+.4*press;
      image(section.gold,{x:-d/2,y:-d*.48,w:d,h:d*270/280}); c.restore();
      ink(c,section.name+(play.ending()?'逛完了':'大邮戳'),x+w*.69,y+h*.50,w*.077);
      const reward = section.souvenir;
      if (play.ending() && reward && game.claimedUnique.includes(reward)) {
        const badgeY = y+h+3;
        tag({x:x+w*.17,y:badgeY+4,w:w*.81,h:36},section.souvenirName,13);
        image(reward,{x:x+w*.10,y:badgeY-7,w:40,h:50});
      }
    }
  }
  c.restore();
  image('paper-bag',u.bag);
  if (cardOpen) {
    card(u.album,true);
    if (app.page>0) tag(u.prevPage,'‹',21);
    if (app.page<city.sections.length-1) tag(u.nextPage,'›',21);
    // At a section's end the zip slot already reads "提箱回小屋"; one way home is enough.
    if (!(app.stamped && section.levels.at(-1)===game.level && !app.album)) tag(u.tool,copy.home);
    if (app.stamped) ink(c,'本箱 '+'★'.repeat(game.lastCompletedBox?.stars ?? 0),195,u.bag.y+u.bag.h-14,14,'#794321');
  } else if (app.parcels) {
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
      ink(c,level.items[p.type],tile.x+tile.w/2,tile.y+tile.h-9,13); c.restore();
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
  c.save(); c.translate(u.bag.x+62,u.bag.y-7); c.rotate(-.055);
  c.save(); c.rotate(-Math.PI/2); image('bag-tag-counter',{x:-28,y:-56,w:56,h:112}); c.restore();
  ink(c,'袋中还剩',15,-8,13); ink(c,count+' 件',15,9,16); c.restore();
  if (!app.parcels && !cardOpen) drawTutorial(c,play);
  const z = u.zip, track = u.track;
  if (game.phase === 'packing' || (app.closed !== null && !app.stamped)) {
    image('zip-button',z);
    const fraction = play.zipProgress();
    const leather = pictures['zip-button']                    ;
    c.drawImage(leather,leather.width*.36,leather.height*.30,leather.width*.4,leather.height*.6,
      z.x+z.w*.093,z.y+z.h*.30,z.w*.25,z.h*.60);
    ink(c,'拉上拉链',z.x+z.w*.52,z.y+13,15,cream);
    c.fillStyle = count ? '#635849' : '#372e25'; c.fillRect(track.start-3,track.y-4,track.end-track.start+6,8);
    c.beginPath();
    for (let i=0;i<track.teeth;i++) {
      const x = track.start+(i+.5)*(track.end-track.start)/track.teeth;
      c.moveTo(x-1.4,track.y-3); c.lineTo(x+.4,track.y+(i<track.teeth*fraction ? 2 : -1));
      c.moveTo(x+1.6,track.y+3); c.lineTo(x-.2,track.y+(i<track.teeth*fraction ? -2 : 1));
    }
    c.strokeStyle = count ? '#b1a18a' : '#dfbd7d'; c.lineWidth = 1.35; c.stroke();
    const x = track.start+fraction*(track.end-track.start);
    c.fillStyle = '#e3b76e'; c.fillRect(x-4,track.y-4,8,8);
    c.strokeStyle = '#8e6839'; c.strokeRect(x-2,track.y+1,4,8);
  } else tag(z,game.phase==='renew-or-home' ? '再住一晚' : app.stamped && section.levels.at(-1)===game.level && !app.album ? copy.carryHome : '去第'+(city.levels.indexOf(play.onward())+1)+'关 ›',17);
  if (game.phase === 'renew-or-home') { tag(u.tool,'回家'); ink(c,'今日收获',195,u.inner.y+15,24); }
  else if (held?.made && g?.mode === 'drag') tag(u.tool,'拆回原料');
  else if (!cardOpen && app.offered && count) tag(u.tool,app.ad ? '试玩广告 · 点此取消' : '看广告帮我摆一件',14);
  if (g && held && (g.mode === 'drag' || (g.mode === 'press' && held.place==='bag'))) {
    const s = shape(masks[held.type],orientation(held)), a = grip(s);
    const tipY = g.y-lift;
    c.beginPath(); c.moveTo(g.x,g.y-5); c.lineTo(g.x,tipY); c.lineWidth = 1.5; c.strokeStyle = '#796b52'; c.stroke();
    c.save(); c.globalAlpha = v?.dest ? .68 : .93; shadow(c,7);
    piece(held,g.x+(s.w/2-a.x)*b.cell,tipY+(s.h/2-a.y)*b.cell,b.cell,false); c.restore();
    if (v?.kind === 'merge') {
      c.beginPath(); c.arc(g.x+19,tipY-23,12,0,Math.PI*2); c.fillStyle = '#ffeab4'; c.fill();
      ink(c,'✦',g.x+19,tipY-23,15,'#a66632');
    }
  }
  if (!cardOpen && game.phase==='packing') {
    const mix = app.hint?.mix;
    const message = app.note?.text ?? (mix && level.recipes.some(r => r.kind==='photo' && r.result===mix.result) ? copy.shoot+level.items[mix.to] : mix ? level.items[mix.from]+' + '+level.items[mix.to]+' → '+level.items[mix.result] : null);
    if (message) tag({x:86,y:u.bag.y-46,w:289,h:32},message,14);
  }
  if (app.cooked?.photo) {
    const flash=1-clamp((app.time-app.cooked.at)/210,0,1);
    c.fillStyle='rgba(255,250,231,'+.75*flash+')'; c.fillRect(0,0,390,app.height);
  }
  c.restore();
}
