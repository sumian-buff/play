const copy = {"lessons":{"cook":"按住米饭，拖到海苔上做饭团","pack":"把饭团拖进箱子","rotate":"点一下物件，转 90 度","hold":"按住袋中物件，看真实大小","photo":"按住相机，拖到灯塔上"},"shoot":"用相机拍下","empty":"相纸用完了","packCamera":"相机要装进箱子","home":"回小屋","carryHome":"提箱回小屋","shortSection":{"market":"早市","lighthouse":"灯塔","night-market":"夜市","ferry":"渡轮"},"choose":"选关","clear":"封箱！","skipClear":"轻点收好","record":"新纪录","next":"下一关 ›","replay":"重玩"};
                                                 
                                             
                                                 
                                                     
import { orientation, shape } from './packing-layout.js';
import { label, paper } from './story-art.js';

export function currentLesson(game     , learned                  )             {
  if (game.phase!=='packing') return null;
  const has=(type       ) => game.pieces.some(p => p.type===type && p.place!=='post');
  if (game.level==='market-1') {
    if (!learned.includes('cook') && has('rice') && has('nori')) return 'cook';
    if (!learned.includes('pack') && game.pieces.some(p => p.type==='onigiri-nori' && p.place==='bag')) return 'pack';
  }
  if (game.level==='market-2' && game.pieces.some(p => p.place==='bag')) {
    if (!learned.includes('rotate')) return 'rotate';
    if (!learned.includes('hold')) return 'hold';
  }
  if (game.level==='lighthouse-1' && !learned.includes('photo') && has('lighthouse') &&
      game.pieces.some(p => p.type==='polaroid-camera' && p.paper>0)) return 'photo';
  return null;
}
export function drawTutorial(c                         ,play            ) {
  const step=play.lesson();
  if (!step) return;
  const {app,content}=play, u=play.ui();
  label(c,'轻点旋转 · 拖到一起合成',195,u.bag.y+u.bag.h-8,10,'#694a32','center',true);
  paper(c,{x:133,y:u.bag.y-9,w:237,h:30},copy.lessons[step]);
  function at(type       )                 {
    const p=app.game.pieces.find(p => p.type===type);
    if (!p) return;
    const tile=u.tiles.find(t => t.id===p.id);
    if (tile) return {x:Math.max(u.inner.x+8,Math.min(u.inner.x+u.inner.w-8,tile.x+tile.w/2)),y:tile.y+(tile.h-16)/2};
    if (p.pose) {
      const s=shape(content.masks[type],orientation(p)), b=u.board;
      return {x:b.x+(p.pose.x+s.w/2)*b.cell,y:b.y+(p.pose.y+s.h/2)*b.cell};
    }
  }
  const first=u.tiles.find(t => t.x+t.w>u.inner.x && t.x<u.inner.x+u.inner.w);
  const p=app.game.pieces.find(p => p.id===first?.id);
  const from=at(step==='photo'?'polaroid-camera':step==='cook'?'rice':step==='pack'?'onigiri-nori':p?.type ?? '');
  if (!from) return;
  const to=step==='photo'?at('lighthouse'):step==='cook'?at('nori'):step==='pack'?{x:u.board.x+u.board.w*.23,y:u.board.y+u.board.h*.49}:from;
  if (!to) return;
  const t=(app.time%1750)/1750, along=Math.min(1,Math.max(0,(t-.16)*1.6));
  c.save(); c.lineWidth=2.5; c.strokeStyle='#fff0b8';
  if (from!==to) {
    c.setLineDash([3,6]); c.beginPath(); c.moveTo(from.x,from.y); c.lineTo(to.x,to.y); c.stroke(); c.setLineDash([]);
  }
  const x=from.x+(to.x-from.x)*along,y=from.y+(to.y-from.y)*along;
  c.globalAlpha=.75; c.shadowColor='#ffdd82'; c.shadowBlur=9;
  c.beginPath(); c.arc(x,y,10+4*t,0,2*Math.PI); c.stroke();
  c.fillStyle='#fff5c8'; c.beginPath(); c.arc(x,y,5,0,2*Math.PI); c.fill(); c.restore();
}
