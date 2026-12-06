const copy = {"lessons":{"cook":"按住米饭，拖到海苔上做饭团","pack":"把饭团拖进箱子","rotate":"点一下物件，转 90 度","hold":"按住袋中物件，看真实大小","photo":"按住相机，拖到灯塔上"},"shoot":"用相机拍下","empty":"相纸用完了","packCamera":"相机要装进箱子","home":"回小屋","carryHome":"提箱回小屋","shortSection":{"market":"早市","lighthouse":"灯塔","night-market":"夜市","ferry":"渡轮"},"choose":"选关","clear":"封箱！","skipClear":"轻点收好","record":"新纪录","next":"下一关 ›","replay":"重玩"};
import { nextLevel } from '../core/game.js';
import { runProducts } from '../core/packing.js';
import { noteText } from '../core/notes.js';
                                               
                                                         
                                                     
import { clamp } from './packing-layout.js';
                                                               
import { clearTiming } from './packing-play.js';
                                                     
import { label, lines, panel } from './story-art.js';
                                          

const brown='#553b2d', red='#994830', gold='#d9a34e';
const progress=(elapsed       ,duration       ) => clamp(elapsed/duration,0,1);
function text(c    ,s       ,x       ,y       ,size       ,color=brown) {
  label(c,s,x,y,size,color,'center',true);
}
function paper(c    ,r     ) {
  panel(c,r.x+1,r.y+3,r.w,r.h,7,'rgba(65,42,28,.32)');
  panel(c,r.x,r.y,r.w,r.h,7,'#faeacf');
  c.lineWidth=1.4; c.strokeStyle='#946b45'; c.stroke();
  c.strokeStyle='#d2af80'; c.lineWidth=1;
  c.strokeRect(r.x+5,r.y+5,r.w-10,r.h-10);
}
/** The clipping in the binder uses the same printed slip; reflow the ink at thumbnail size. */
export function aruanNote(c    ,pictures         ,id       ,r     ) {
  const sheet=pictures['aruan-note'] ?? pictures['reset-tag'];
  if (sheet) c.drawImage(sheet,r.x,r.y,r.w,r.h);
  c.shadowColor='transparent';
  const [body,signature]=noteText[id].split('——');
  const size=Math.max(12,18*r.w/316), leading=Math.max(size+2,r.h*25/160);
  const rows=lines(c,body,r.w*232/316,size,true);
  const start=r.y+Math.min(r.h*46/160,r.h*.75-(rows.length-1)*leading-size);
  rows.forEach((row,i)=>label(c,row,r.x+r.w*53/316,start+i*leading,size,'#503622','left',true));
  label(c,'——'+signature,r.x+r.w*271/316,Math.max(r.y+r.h*.70,start+(rows.length-1)*leading+size+2),
    Math.max(11,16*r.w/316),'#503622','right',true);
}
export function chapterTicket(c    ,play            ,r     ,section        ) {
  const name=copy.shortSection[section.art                                  ] ?? section.name;
  c.drawImage(play.content.pictures['reset-tag'],r.x,r.y,r.w,r.h);
  text(c,name+' · 第'+(play.content.city.levels.indexOf(play.app.game.level)+1)+'关',r.x+r.w*.50,r.y+r.h*.51,14);
  const x=r.x+r.w-15,y=r.y+r.h/2;
  c.beginPath(); c.moveTo(x-3,y-2); c.lineTo(x,y+2); c.lineTo(x+3,y-2);
  c.strokeStyle=red; c.lineWidth=1.7; c.stroke();
}
export function chapterSheet(c    ,play            ,u              ) {
  const {city,rules}=play.content, game=play.app.game, next=nextLevel(rules,game);
  const r=u.album, left=r.x+21, right=r.x+r.w-21;
  c.fillStyle='rgba(44,35,29,.52)'; c.fillRect(0,0,390,play.app.height);
  paper(c,r);
  label(c,city.name+' · '+copy.choose,left,r.y+30,22,brown,'left',true);
  label(c,'第'+(city.levels.indexOf(game.level)+1)+'关 · '+play.level().name,left,r.y+55,14,'#775a42');
  const close=u.closeAlbum;
  text(c,'×',close.x+close.w/2,close.y+close.h/2,27,red);
  for (const [i,row] of u.sectionRows.entries()) {
    const section=city.sections[i], sum=section.levels.reduce((n,id)=>n+(game.cleared[id] ?? 0),0);
    label(c,section.name,left,row.y+7,16,brown,'left',true);
    label(c,'★ '+sum+'/'+section.levels.length*3,right,row.y+7,14,red,'right',true);
    for (const slot of row.slots) {
      const stars=game.cleared[slot.id] ?? 0, open=stars>0 || slot.id===next;
      const cx=slot.x+slot.w/2, cy=slot.y+slot.h/2, selected=slot.id===game.level;
      const width=Math.min(49,slot.w-5);
      if (!stars) c.setLineDash([3,3]);
      panel(c,cx-width/2,cy-22,width,44,5,selected?'#f3d4a0':open?'#fff1d9':'#f3e4cc');
      c.strokeStyle=selected || slot.id===next?red:open?'#af8250':'#bba789'; c.lineWidth=selected?1.8:1; c.stroke(); c.setLineDash([]);
      if (stars) {
        c.save(); c.globalAlpha=.13;
        c.drawImage(play.content.pictures[section.stamp],cx-19,cy-21,38,38); c.restore();
      }
      text(c,String(city.levels.indexOf(slot.id)+1),cx,open?cy-7:cy,16,open?brown:'#907d65');
      if (open) text(c,'★'.repeat(stars)+'☆'.repeat(3-stars),cx,cy+11,11,red);
    }
  }
}

function star(c    ,x       ,y       ,r       ,earned        ,turn       ) {
  c.save(); c.translate(x,y); c.rotate(turn);
  c.beginPath();
  for (let i=0;i<10;i++) {
    const a=Math.PI*(i/5-.5), size=i%2 ? r*.48 : r;
    const px=Math.cos(a)*size,py=Math.sin(a)*size;
    if (i) c.lineTo(px,py); else c.moveTo(px,py);
  }
  c.closePath(); c.fillStyle=earned?'#f3c86f':'#eadfca'; c.fill();
  c.lineWidth=1.7; c.strokeStyle=earned?'#aa7137':'#aa9b84'; c.stroke();
  if (earned) {
    c.beginPath(); c.moveTo(-r*.6,-r*.24); c.lineTo(-r*.19,-r*.29); c.lineTo(0,-r*.72);
    c.strokeStyle='#fff0bc'; c.lineWidth=1.4; c.stroke();
  }
  c.restore();
}
function ribbon(c    ,x       ,y       ) {
  c.save(); c.translate(x,y); c.rotate(-.038);
  for (const side of [-1,1]) {
    c.save(); c.scale(side,1); c.beginPath(); c.moveTo(64,-13); c.lineTo(94,-11);
    c.lineTo(85,2); c.lineTo(96,15); c.lineTo(66,13); c.closePath();
    c.fillStyle='#bc8057'; c.fill(); c.strokeStyle='#835436'; c.stroke(); c.restore();
  }
  panel(c,-73,-22,146,41,3,'#fae5b5'); c.strokeStyle='#98653e'; c.lineWidth=1.5; c.stroke();
  c.fillStyle='#d8ab70'; c.fillRect(-65,-17,130,1); c.fillRect(-65,13,130,1);
  text(c,copy.clear,3,0,25,red); c.restore();
}
function scraps(c    ,r     ,t       ,confetti        ) {
  if (t<=0 || t>=1) return;
  const palette=confetti ? [gold,'#b96a4a','#899d83','#e9c5a2'] : ['#e5c596','#bf976c'];
  const count=confetti?23:10;
  c.save(); c.globalAlpha=Math.min(1,(1-t)*3);
  for (let i=0;i<count;i++) {
    const spread=((i*37)%101)/100, side=i%2?1:-1;
    const x=confetti ? r.x+r.w*(.06+.88*spread)+Math.sin(t*6+i)*10 :
      r.x+r.w*(side>0 ? .93:.07)+side*t*(10+15*spread);
    const y=confetti ? r.y+r.h*(.04+.76*t*t)+17*Math.sin(i) :
      r.y+r.h*(.35+.49*spread)-Math.sin(t*Math.PI)*(13+12*spread);
    c.save(); c.translate(x,y); c.rotate(i+t*5);
    c.fillStyle=palette[i%palette.length]; c.fillRect(-2,-1.5,confetti?7:4,3); c.restore();
  }
  c.restore();
}
export function clearOnCase(c    ,play            ,f     ,section        ) {
  const age=play.clearAge(), cx=f.x+f.w/2;
  const impact=play.app.zipFrom===1 ? 0 : clearTiming.lid;
  scraps(c,f,progress(age-impact,370),false);
  if (age<clearTiming.banner || play.ending()) return;
  const drop=progress(age-clearTiming.banner,320);
  c.save(); c.globalAlpha=Math.min(1,drop*4);
  ribbon(c,cx,f.y+f.h*.31-84*(1-drop)**3+7*Math.sin(Math.PI*drop)); c.restore();
  const stars=play.app.game.lastCompletedBox .stars;
  if (stars===3) scraps(c,f,progress(age-clearTiming.stars[2],820),true);
  if (age>=clearTiming.stamp) {
    const t=progress(age-clearTiming.stamp,230), size=Math.min(87,f.h*.46)*(1+.55*(1-t)**2);
    c.save(); c.translate(cx,f.y+f.h*.70-24*(1-t)**2); c.rotate(-.13);
    c.globalAlpha=.4+.6*t;
    panel(c,-size*.59,-size*.53,size*1.18,size*1.06,2,'#ecd2a8');
    c.drawImage(play.content.pictures[section.stamp],-size/2,-size/2,size,size); c.restore();
  }
}
export function receipt(c    ,play            ,r     ) {
  const {game}=play.app, age=play.clearAge(), box=game.lastCompletedBox ;
  const reveal=progress(age-clearTiming.banner,320);
  if (!reveal) return;
  c.save(); c.translate(0,22*(1-reveal)**2); c.globalAlpha=reveal;
  paper(c,r);
  const cx=r.x+r.w/2, sy=r.y+r.h*.43;
  text(c,'第'+(play.content.city.levels.indexOf(game.level)+1)+'关 · '+play.level().name,cx,r.y+r.h*.18,17);
  for (const [i,beat] of clearTiming.stars.entries()) {
    const x=cx+(i-1)*43;
    star(c,x,sy,17,false,0);
    if (i>=box.stars || age<beat) continue;
    const t=progress(age-beat,285), lift=(1-t)**2;
    const radius=17*(.65+.35*t+.47*Math.sin(Math.PI*t));
    star(c,x+(i-1)*10*lift,sy-39*lift,radius,true,(i-1)*lift*.35);
  }
  const details=progress(age-clearTiming.receipt,250);
  if (details>0) {
    c.save(); c.globalAlpha=details; c.translate(0,8*(1-details));
    if (box.newRecord) {
      c.save(); c.translate(cx+105,sy); c.rotate(-.12);
      c.lineWidth=1.5; c.strokeStyle=red; c.strokeRect(-25,-10,50,20);
      text(c,copy.record,0,0,13,red); c.restore();
    }
    const products=runProducts(game);
    const lineY=r.y+r.h*(products.length ? .65:.73);
    text(c,'寄出 '+box.posted.length+' 件  ·  拆分 '+game.splitCount+' 次',cx,lineY,14,'#73583f');
    const size=Math.min(33,r.h*.21,(r.w-30)/Math.max(1,products.length)-4);
    products.forEach((id,i)=>{
      const image=play.content.pictures[id]                    ;
      const k=size/Math.max(image.width,image.height),w=image.width*k,h=image.height*k;
      c.drawImage(image,cx+(i-(products.length-1)/2)*(size+6)-w/2,r.y+r.h*.84-h/2,w,h);
    });
    c.restore();
  }
  c.restore();
}
