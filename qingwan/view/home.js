import { hasTicket, railRoute } from '../travel/routes.js';
const copy = {"phone":"剧情回放","close":"收起手机","stories":{"prologue":"序章","office-report":"报到 · 一个人的桌子","office-1":"编辑部 · 没人愿意带的助理","market-home":"早市归来","office-2":"编辑部 · 抢功","lighthouse-home":"灯塔归来","office-3":"编辑部 · 五万","night-market-home":"夜市归来","office-4":"编辑部 · 下一站","ferry-evening":"升职之夜","ferry-home":"胖橘跟回家"}};
import { badgeArt, issues, ranks } from '../core/editorial.js';
                                                       
                                             
                                                 
                                                       
                                                         
                                                
                                               
import { contains, clamp } from './packing-layout.js';
                                                
import { paper, label, panel } from './story-art.js';
import { art, mailEnvelope, writtenSheet, printMs, printContinueMs, promotionBeat, promotionBeats, settlement } from './publication.js';
import { redDot } from './personnel.js';

export function potStage(cleared                      ,published        ) {
  return published?'bloom':cleared['lighthouse-6']?'leaves':cleared['market-5']?'sprout':'empty';
}
export function createRoom(profile             ,game         ,task               ,sound                   ,
    depart                       ,replay                  ,stories         ,file         ,travelStatus           =()=>'') {
  const data=profile.data;
  let phone=false,age=0,pressed='';
  let drag                             =null;
  function layout(h       ) {
    const rect=(x       ,y       ,w       ,height       )     =>({x:x*390,y:y*h,w:w*390,h:height*h});
    const active=data.stage!=='none',last=data.archive.at(-1);
    const photos=active?task().photos:last?.photos ?? [];
    const wall=photos.map((id,i)=>({id,...rect(.045+i*.118,.158,.11,.076)}));
    const gifts=active?[task().section.souvenir]:[...new Set([...data.archive.map(e=>e.souvenir),...game().claimedUnique])];
    const ticket=hasTicket(data) && !active?rect(.29,.52,.32,.088):null;
    const local=ticket?rect(.63,.824,.30,.064):null;
    const shelf=gifts.map((id,i)=>({id,...rect(.034+i*.125,.249,.115,.058)}));
    const phoneRows=data.seen.filter(id=>Object.hasOwn(copy.stories,id)).map((id,i)=>({id,...rect(.17,.172+i*.051,.66,.051)}));
    return {wall,shelf,ticket,local,manuscript:rect(.27,.521,.387,.161),pouch:rect(.663,.516,.174,.094),
      envelope:rect(.666,.622,.178,.054),phoneRect:rect(.845,.578,.14,.091),suitcase:rect(0,.80,.41,.19),
      badge:rect(.098,.585,.165,.09),pot:rect(.676,.277,.13,.078),cat:rect(.05,.73,.30,.10),
      phoneRows,phoneClose:rect(.27,.775,.46,.065)};
  }
  function target(point      ,h       ) {
    const u=layout(h);
    if(phone)return u.phoneRows.find(r=>contains(r,point))?.id ?? (contains(u.phoneClose,point)?'close':'');
    if(data.stage==='promotion')return 'fast';
    if(data.stage==='published')return age>=printContinueMs?'continue-print':'';
    if(['writing','stories'].includes(data.stage))return '';
    if(data.stage==='none' && u.local && contains(u.local,point))return 'local';
    if(contains(u.badge,point))return 'file';
    if(contains(u.phoneRect,point))return 'phone';
    if(data.stage==='ready' && contains(u.envelope,point))return 'submit';
    if(data.stage==='none' && contains(u.suitcase,point))return 'case';
    return '';
  }
  function finishPrint(){
    profile.finishPrint();age=0;pressed='';if(profile.data.stage==='stories')stories();
  }
  function promoteTime(next       ) {
    const before=age;
    age=before<4010 && next>4010?4010:next;
    if(before<1490 && age>=1490)sound('drop');
    if(before<4010 && age>=4010){sound('latch');sound('promotion');}
  }
  function input(kind      ,point      ,h       ) {
    const u=layout(h);
    if(kind==='cancel'){pressed='';drag=null;return;}
    if(kind==='down'){
      pressed=target(point,h);
      if(pressed || phone || data.stage!=='collect')return;
      const source=data.subject?u.wall.find(r=>!data.selected.includes(r.id) && contains(r,point)):u.shelf.find(r=>contains(r,point));
      if(source)drag={id:source.id,point};
    }
    if(drag)drag.point=point;
    if(kind!=='up')return;
    if(drag){
      const to=contains(u.manuscript,point)?'manuscript':contains(u.pouch,point)?'pouch':null;
      if(to && profile.clip(drag.id,to,task())){age=0;sound(profile.data.stage==='writing'?'pen':'drop');}
      drag=null;return;
    }
    if(!pressed || pressed!==target(point,h)) return;
    const action=pressed;pressed='';
    if(phone){phone=false;if(action!=='close')replay(action);return;}
    if(action==='phone')phone=true;
    if(action==='file')file();
    if(action==='case' || action==='local')depart(action==='local');
    if(action==='submit'){profile.submit(task());age=0;sound('finish');}
    if(action==='continue-print')finishPrint();
    if(action==='fast'){
      const beat=promotionBeat(age);
      if(beat<4)promoteTime(promotionBeats[beat+1]);
      else if(age>=promotionBeats[4]+1000){profile.finishPromotion();stories();}
    }
  }
  function tick(ms       ) {
    if(phone)return false;
    const step=Math.max(0,ms);
    if(data.stage==='stories'){stories();return true;}
    if(data.stage==='promotion'){promoteTime(Math.min(age+step,90000));return true;}
    if(data.stage!=='published' && data.stage!=='writing')return false;
    age+=step;
    if(data.stage==='writing' && age>=1250){profile.written();age=0;}
    if(data.stage==='published' && age>=printMs)finishPrint();
    return true;
  }
  function draw(c                         ,h       ,p         ) {
    const u=layout(h),i=data.issue,current=issues[i],a=task(),active=data.stage!=='none';
    const img=(id       ,r     ,stretch=false)=>art(c,p,id,r,stretch);
    img('bg-qingwan-room',{x:0,y:0,w:390,h},true);
    const archived=(id       ,index       )=>{
      const key=index>=0?issues[index].city+'/'+id:id;
      return !active && p[key]?key:id;
    };
    for(const r of u.wall)if((!active || !data.selected.includes(r.id)) && drag?.id!==r.id)
      img(archived(r.id,data.archive.length-1),r);
    for(const r of u.shelf)if((!active || !data.subject) && drag?.id!==r.id)
      img(archived(r.id,data.archive.findIndex(e=>e.souvenir===r.id)),r);
    img('pot-'+potStage(game().cleared,data.archive.length>=4),u.pot);
    if(data.seen.includes('ferry-home'))img('room-cat',u.cat);
    // The appointment belongs to the foreground ceremony until it ends.
    const deskJob=data.stage==='promotion' && current.promotion
      ? ranks[ranks.findIndex(rank=>rank.id===current.promotion)-1].id : data.job;
    const b=u.badge;
    c.save();c.translate(b.x+b.w*.51,b.y+b.h*.55);
    c.transform(1,-.13,.19,.74,0,0);
    const shadow=c.createRadialGradient(1,0,0,1,0,b.w*.46);
    shadow.addColorStop(0,'rgba(64,34,14,.45)');shadow.addColorStop(1,'rgba(64,34,14,0)');
    c.save();c.scale(1,.52);c.fillStyle=shadow;c.fillRect(-b.w/2,-b.w/2,b.w,b.w);c.restore();
    img(badgeArt(deskJob),{x:-b.w*.5,y:-b.h*.5,w:b.w,h:b.h});
    if(data.unread && data.stage!=='promotion')redDot(c,b.w*.32,-b.h*.3);
    c.restore();
    if(u.ticket)img(railRoute.ticket,u.ticket,true);
    if(u.local)paper(c,u.local,'逛晴湾');
    const bag=data.seen.includes('office-1');
    if(bag){
      if(active && data.selected.length)img(data.selected.at(-1) ,{...u.pouch,y:u.pouch.y-7});
      img('photo-pouch',u.pouch);
      if(active && data.selected.length)label(c,'已收 '+data.selected.length+' 张',u.pouch.x+u.pouch.w/2,u.pouch.y+u.pouch.h+3,11,'#4c372a','center',true);
    }
    const sheet=u.manuscript;
    if(active){
      const writing=['writing','ready','published'].includes(data.stage);
      if(writing){
        const pen=writtenSheet(c,p,sheet,a.section.souvenir,data.stage==='writing'?clamp(age/1180,0,1):1);
        if(data.stage==='writing'){
          c.save();c.translate(pen.x,pen.y);c.rotate(.58);
          panel(c,-2,-27,4,23,2,'#293e41');c.fillStyle='#b58237';c.beginPath();c.moveTo(-2,-5);c.lineTo(2,-5);c.lineTo(0,1);c.fill();c.restore();
        }
      }else{
        img('room-manuscript-paper',sheet,true);
        if(data.subject)img(a.section.souvenir,{x:sheet.x+13,y:sheet.y+sheet.h*.31,w:44,h:sheet.h*.47});
      }
      label(c,current.title,sheet.x+sheet.w/2,sheet.y+sheet.h*.23,14,'#493625','center',true);
      if(a.destination==='manuscript')data.selected.forEach((id,j)=>img(id,{x:sheet.x+58+j*20,y:sheet.y+20,w:25,h:36}));
      if(data.stage==='ready'){
        const r=u.envelope;mailEnvelope(c,r);
        label(c,'交稿',r.x+r.w*.5,r.y+r.h*.78,12,'#633f2a','center',true);
      }
    }
    const tip=data.stage==='collect'?(data.subject?'把本段照片拖进'+(a.destination==='pouch'?'「小满收」照片袋':'稿纸'):'把'+a.section.souvenirName+'拖到稿纸上'):
      data.stage==='writing'?'钢笔正写下这件纪念品的故事…':data.stage==='ready'?'点桌上的信封，寄出第 '+current.number+' 期':
      data.stage==='none'?(travelStatus() || (u.ticket?'点旅行箱，坐车去苏州':'点旅行箱，去下一段路采风')):'';
    if(tip)paper(c,{x:56,y:h*.726,w:278,h:32},tip);
    if(drag)img(drag.id,{x:drag.point.x-30,y:drag.point.y-49,w:60,h:56});
    if(phone){
      panel(c,48,h*.09,294,h*.78,17,'#493d36');panel(c,56,h*.104,278,h*.752,12,'#dfdfca');
      label(c,copy.phone,195,h*.142,19,'#374b42','center',true);
      for(const r of u.phoneRows)label(c,copy.stories[r.id                             ],195,r.y+r.h/2,15,'#513d2e','center',true);
      paper(c,u.phoneClose,copy.close);
    }
    if(data.stage==='published' || data.stage==='promotion')settlement(c,h,p,i,data.archive[i],age,data.stage==='promotion');
  }
  return {layout,input,draw,tick,get age(){return age;},get phone(){return phone;},reset(){pressed='';drag=null;age=0;phone=false;}};
}
