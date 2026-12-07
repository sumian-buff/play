import { roomCollection, roomLayout, flowerStage, seedFor, itemFor } from '../core/room.js';
                                                     
                                                         
                                                
import { panel } from './story-art.js';
import { art } from './publication.js';

                                  
                                                                                           
                                                                  
export function inset(r     ,x       ,y       ,w       ,h       )     {
  return {x:r.x+x*r.w,y:r.y+y*r.h,w:r.w*w,h:r.h*h};
}
export function inkText(c    ,text       ,r     ,size=14,color='#513a2b'){
  c.save();c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';
  c.font='600 '+size+'px KaiTi,STKaiti,serif';c.fillText(text,r.x+r.w/2,r.y+r.h/2,Math.max(1,r.w-5));c.restore();
}
export function decorationImage(p         ,item                                        ){
  return p[item.image]?item.image:item.id;
}
export function contactShadow(c    ,r     ,contained                   ){
  const img=contained                              ;
  const scale=img?Math.min(r.w/img.width,r.h/img.height):1;
  const w=img?img.width*scale:r.w,h=img?img.height*scale:r.h;
  c.save();c.translate(r.x+r.w/2,r.y+(r.h+h)/2-h*.025);
  c.scale(w*.52,Math.max(1.6,h*.065));
  const shade=c.createRadialGradient(0,0,0,0,0,1);
  shade.addColorStop(0,'rgba(66,40,22,.19)');shade.addColorStop(.66,'rgba(66,40,22,.10)');shade.addColorStop(1,'rgba(66,40,22,0)');
  c.fillStyle=shade;c.fillRect(-1,-1,2,2);c.restore();
}
export function roomImage(c    ,p         ,id       ,r     ,name       ,color       ,fade=1){
  const img=p[id]                    ;
  if(!img || fade<1){
    c.save();c.globalAlpha*=img?1-fade:1;
    panel(c,r.x,r.y,r.w,r.h,Math.min(5,r.h/4),color);
    if(name)inkText(c,name,r,Math.min(14,r.h*.42));
    c.restore();
  }
  if(!img)return;
  c.save();c.globalAlpha*=fade;
  art(c,p,id,r,true);
  c.restore();
}
export function backdrop(c    ,p         ,h       ,project               ,fade       ){
  const r=project({x:0,y:0,w:roomLayout.width,h:roomLayout.height});
  if(!p[roomLayout.image] || fade<1){
    c.fillStyle='#e8cfab';c.fillRect(0,0,390,h);
    c.fillStyle='#c69d76';c.fillRect(0,h*.76,390,h*.24);
    const pot=roomLayout.pots[0],end=roomLayout.pots.at(-1) ;
    const window=project({x:pot.x,y:pot.y*.15,w:end.x+end.w-pot.x,h:pot.y*.69});
    panel(c,window.x,window.y,window.w,window.h,5,'#a8c9c3');
    const sheet=roomLayout.hotspots.manuscript,phone=roomLayout.hotspots.phone;
    const table=project({x:Math.min(sheet.x,roomLayout.hotspots.badge.x)-15,y:sheet.y-35,w:phone.x+phone.w-Math.min(sheet.x,roomLayout.hotspots.badge.x)+28,h:sheet.h*1.9});
    panel(c,table.x,table.y,table.w,table.h,5,'#b88f6a');
    for(const slot of roomLayout.slots.filter(s=>s.surface==='sill' || s.surface==='shelf')){
      const r=project(slot.rect);c.fillStyle='#997659';c.fillRect(r.x-2,r.y+r.h,r.w+4,4);
    }
    for(const [id,name] of [['phone','手机'],['suitcase','旧旅行箱'],['watering-can','浇水壶'],['basket','储物篮']]         )
      roomImage(c,{},'',project(roomLayout.hotspots[id]),name,id==='suitcase'?'#bc916b':'#c0aa84');
  }
  if(p[roomLayout.image]){
    c.save();c.globalAlpha*=fade;art(c,p,roomLayout.image,r,true);c.restore();
  }
}
export function potArt(pot         ){
  let id=roomCollection.emptyPot,name='空花盆',color='#c59c80',displayHeight=roomCollection.emptyPotHeight;
  if(pot){
    const seed=seedFor(pot.seed) ,stage=flowerStage(pot.points),bloom=itemFor(seed.decoration) ;
    displayHeight=bloom.displayHeight;
    id=stage==='seeded'?roomCollection.seededPot:stage==='bloom'?bloom.image:seed[stage];
    name=stage==='seeded'?seed.name:stage==='bloom'?bloom.name:stage==='sprout'?'发芽':'长叶';
    color={seeded:'#b7a37c',sprout:'#a4b68a',leaves:'#94ac77',bloom:pot.seed==='osmanthus'?'#dbbc72':'#d398a3'}[stage];
  }
  return {id,name,color,displayHeight};
}
export function beam(c    ,r     ,t       ){
  c.save();c.globalAlpha*=Math.sin(Math.PI*Math.min(1,t))*.52;
  const bottom=r.y+r.h;
  const glow=c.createLinearGradient(0,bottom-r.h*.45,0,bottom);
  glow.addColorStop(0,'#ffe3a0');glow.addColorStop(.55,'rgba(255,227,160,.48)');glow.addColorStop(1,'rgba(255,227,160,0)');
  c.fillStyle=glow;c.beginPath();c.moveTo(r.x+r.w*.42,0);c.lineTo(r.x+r.w*.72,0);
  c.lineTo(r.x+r.w,bottom);c.lineTo(r.x,bottom);c.closePath();c.fill();c.restore();
}
export function highlight(c    ,r     ){
  c.save();c.fillStyle='rgba(255,224,141,.35)';c.fillRect(r.x,r.y,r.w,r.h);
  c.strokeStyle='#ffedaa';c.lineWidth=2;c.strokeRect(r.x,r.y,r.w,r.h);c.restore();
}
const printed=(p         ,e          ,id       )=>p[e.city+'/'+id]?e.city+'/'+id:id;
function photos(p         ,e          ){
  if(e.edition.photos.length)return e.edition.photos.map(id=>printed(p,e,id));
  const file=(e.id==='market'?'cities/'+e.city+'/market/':'stops/'+e.id+'/')+e.backdrop+'.jpg';
  return [p[e.backdrop]?e.backdrop:file];
}
export function clipping(c    ,p         ,e          ,r     ,fade       ){
  if(!e.edition){
    const ink='#3d281b';
    c.save();c.fillStyle='rgba(255,244,218,.52)';c.fillRect(r.x,r.y,r.w,r.h);
    c.setLineDash([5,4]);c.strokeStyle='#583b28';c.lineWidth=2;
    c.strokeRect(r.x,r.y,r.w,r.h);c.restore();
    if(r.w<95){
      inkText(c,'第 '+e.number+' 期',inset(r,0,.10,1,.22),13,ink);
      inkText(c,e.name,inset(r,0,.34,1,.24),13,ink);
    }else inkText(c,'第 '+e.number+' 期 · '+e.name,inset(r,.02,.18,.96,.32),14,ink);
    inkText(c,e.locked?'暂未开放':e.ready?'待交稿':'待采风',inset(r,0,.62,1,.26),13,ink);return;
  }
  roomImage(c,p,roomCollection.paper,r,'','#f1dfb9',fade);
  if(r.w<87 && r.h>42){
    const split=Math.ceil(e.title.length/2);
    inkText(c,e.title.slice(0,split),inset(r,.04,.04,.92,.18),12);
    inkText(c,e.title.slice(split),inset(r,.04,.21,.92,.18),12);
  }else inkText(c,e.title,inset(r,.04,.08,.92,.23),Math.min(16,r.w*.13));
  art(c,p,printed(p,e,e.edition.souvenir),inset(r,.07,.40,.40,.49));
  art(c,p,photos(p,e)[0],inset(r,.51,.40,.41,.49));
}
export function column(c    ,p         ,b       ,r     ,fade       ){
  roomImage(c,p,roomCollection.frame,r,'','#a7825e',fade);
  b.entries.forEach((e,i)=>clipping(c,p,e,inset(r,.08+i%2*.43,.08+Math.floor(i/2)*.32,.40,.30),fade));
  const text=b.name+'专栏 · 第 '+b.entries[0].number+'–'+b.entries.at(-1) .number+' 期';
  const area=roomCollection.framePlaque,plate=inset(r,area.x,area.y,area.w,area.h);
  c.save();c.beginPath();c.rect(plate.x,plate.y,plate.w,plate.h);c.clip();
  c.font='600 16px KaiTi,STKaiti,serif';
  const size=Math.min(plate.h*.93,16*plate.w/Math.max(1,c.measureText(text).width));
  c.font='600 '+size+'px KaiTi,STKaiti,serif';
  c.textAlign='center';c.textBaseline='middle';c.fillStyle='#422815';
  c.fillText(text,plate.x+plate.w/2,plate.y+plate.h/2,plate.w);c.restore();
}
export function editionCard(c    ,p         ,e          ,r     ){
  inkText(c,'第 '+e.number+' 期 · '+e.name,inset(r,.05,.04,.90,.11),17);
  inkText(c,e.title,inset(r,.04,.16,.92,.17),24);
  const image=printed(p,e,e.edition.souvenir);
  art(c,p,image,inset(r,.10,.34,.80,.32));
  inkText(c,e.souvenirName,inset(r,.05,.65,.90,.10),16);
  const shots=photos(p,e),w=.86/shots.length;
  shots.forEach((key,i)=>art(c,p,key,inset(r,.07+i*w,.77,w,.21)));
  if(!e.edition.photos.length)inkText(c,'采风地点',inset(r,.05,.79,.25,.13),12);
}
export function splash(c    ,from     ,to     ,t       ){
  c.save();c.fillStyle='#83bdd0';
  for(let i=0;i<12;i++){
    const f=(t*1.45+i*.072)%1,x=from.x+from.w*.4+(to.x+to.w*.5-from.x-from.w*.4)*f;
    const y=from.y+(to.y+to.h*.65-from.y)*f*f-Math.sin(f*Math.PI)*28;
    c.beginPath();c.arc(x+Math.sin(i*7)*7*f,y,2.3,0,Math.PI*2);c.fill();
  }
  c.restore();
}

