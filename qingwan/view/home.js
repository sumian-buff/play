import { hasTicket, railRoute } from '../travel/routes.js';
const copy = {"phone":"剧情回放","close":"收起手机","stories":{"prologue":"序章","office-report":"报到 · 一个人的桌子","office-1":"编辑部 · 没人愿意带的助理","market-home":"早市归来","office-2":"编辑部 · 抢功","lighthouse-home":"灯塔归来","office-3":"编辑部 · 五万","night-market-home":"夜市归来","office-4":"编辑部 · 下一站","ferry-evening":"升职之夜","ferry-home":"胖橘跟回家"}};
import { badgeArt, issues, ranks } from '../core/editorial.js';
                                                       
import { roomLayout, roomCollection, roomWall, furnitureFor, rankAllows, itemFor, seedFor, flowerStage, water, plantSeed, harvest, canPlace, moveDecoration } from '../core/room.js';
                                             
                                                 
                                                       
                                                         
                                                     
                                                
                                               
import { contains, clamp } from './packing-layout.js';
                                                
import { paper, label, panel, lines } from './story-art.js';
import { art, mailEnvelope, writtenSheet, printMs, printContinueMs, promotionBeat, promotionBeats, settlement } from './publication.js';
import { redDot } from './personnel.js';
import { roomCamera } from './room-camera.js';
import { backdrop, roomImage, potArt, decorationImage, clipping, column, inset, highlight, splash, beam, inkText, contactShadow } from './room-paint.js';
import { panelLayout, drawPanel } from './room-panel.js';
                                                 

const mid=(r     )=>r.x+r.w/2;
const mix=(a       ,b       ,t       )=>a+(b-a)*t;
const surfaceScale                                =roomCollection.surfaceScale;
const pinAt=480,mergeAt=1250,mergeMs=540;
const phoneStories                      ={...copy.stories,'suzhou-finale':'冬至夜 · 回家'};
export function createRoom(profile             ,game         ,task               ,sound                   ,
    depart                       ,replay                  ,stories         ,file         ,travelStatus           =()=>'',retake                     =()=>{}){
  const data=profile.data,room=data.room,cam=roomCamera(),project=cam.project;
  const spriteAspects=new Map               ();
  let age=0,clock=0,phone=false,selected='',splashMs=0,fade=1;
  let menu               =null,notice='',noticeMs=0,quiet=650;
  let light                                                 =null;
  let drag                             =null;
  let touch                                                                                               =null;
  function say(text       ,ms=2100){notice=text;noticeMs=ms;}
  function deskRank(){
    const promotion=issues[data.issue].promotion;
    return data.stage==='promotion' && promotion?ranks[ranks.findIndex(r=>r.id===promotion)-1].id:data.job;
  }
  function displayWall(){
    const pin=data.stage==='pinning',printing=data.stage==='published';
    const archive=printing || pin?data.archive.slice(0,data.issue):data.archive;
    const wall=roomWall(archive,room.finished);
    const entry=wall.board?.entries.find(e=>e.issue===data.issue);
    if(entry && pin && age>=pinAt)entry.edition=data.archive[data.issue];
    return wall;
  }
  // Hit tests use the same proportions after painting, without retaining the city's image pack.
  function standingRect(id       ,anchor     ,height       ,picture                   )     {
    const image=picture                              ;
    if(image)spriteAspects.set(id,image.width/image.height);
    const width=height*(spriteAspects.get(id) ?? .9);
    return {x:anchor.x+(anchor.w-width)/2,y:anchor.y+anchor.h-height,w:width,h:height};
  }
  function layout(h       ,p          ){
    cam.resize(h);
    const hotspots=roomLayout.hotspots,desk=project(hotspots.manuscript);
    const active=['collect','writing','ready'].includes(data.stage),a=task();
    const wall=(active?a.photos:[]).slice(0,roomLayout.photoLine.length).map((id,i)=>({id,...project(roomLayout.photoLine[i])}));
    const subject=active && !data.subject?{id:a.section.souvenir,...project(hotspots.ticket)}:null;
    const ticket=data.stage==='none' && hasTicket(data)?project(hotspots.ticket):null;
    const local=ticket?inset(project(hotspots.badge),.58,1.3,2.05,.70):null;
    const {board,columns}=displayWall(),scale=h/roomLayout.height;
    const pots=roomLayout.pots.map((anchor,i)=>{
      const pot=potArt(room.pots[i]),r=project(anchor);
      return {...r,...pot,sprite:standingRect(pot.id,r,pot.displayHeight*surfaceScale.balcony*scale,p?.[pot.id])};
    });
    const slots=roomLayout.slots.filter(s=>rankAllows(deskRank(),s.requires)).map(s=>{
      const r=project(s.rect),item=room.items.find(i=>i.slot===s.id);
      const def=item && itemFor(item.type);
      const depth=surfaceScale[s.surface] ?? 1;
      const occupant=item && def?{key:item.key,def,sprite:standingRect(def.image,r,def.displayHeight*depth*scale,p?.[def.image] ?? p?.[def.id])}:null;
      return {...r,id:s.id,occupant};
    });
    const seen=data.seen.filter(id=>Object.hasOwn(phoneStories,id)),rowH=Math.min(.051,.59/seen.length);
    const phoneRows=seen.map((id,i)=>({id,x:66,y:h*(.172+i*rowH),w:258,h:h*rowH}));
    const retakeButton=a.finished && a.missingPhotoLevel?{x:48,y:h-62,w:294,h:40}:null;
    return {center:cam.center,wall,subject,retakeButton,manuscript:desk,pouch:project(hotspots.pouch),badge:project(hotspots.badge),
      phoneRect:project(hotspots.phone),phoneRows,phoneClose:{x:105,y:h*.775,w:180,h:h*.065},envelope:project(hotspots.envelope),
      cat:project(hotspots.cat),suitcase:project(hotspots.suitcase),ticket,local,can:project(hotspots['watering-can']),basket:project(hotspots.basket),
      pots,slots,
      clippings:(board?.entries ?? []).map((e,i)=>({entry:e,...project(roomLayout.clippings[i])})),
      columns:columns.slice(0,roomLayout.columns.length).map((b,i)=>({board:b,...project(roomLayout.columns[i])})),
      store:{x:144,y:h-66,w:102,h:38},buttons:menu?panelLayout(menu,room,h).buttons:[],panel:menu?.kind,selected,
      furniture:furnitureFor(deskRank()).map(f=>({id:f.id,...project(f.rect)}))};
  }
  function target(point      ,h       ){
    const u=layout(h),hit=(r          )=>!!r && contains(r,point);
    if(phone)return u.phoneRows.find(hit)?.id ?? (hit(u.phoneClose)?'close':'');
    if(menu)return u.buttons.find(hit)?.id ?? (hit(panelLayout(menu,room,h).card)?'':'close');
    if(hit(u.retakeButton))return 'retake';
    if(data.stage==='promotion')return 'fast';
    if(data.stage==='published')return age>=printContinueMs?'continue-print':'';
    if(['writing','pinning','stories'].includes(data.stage))return '';
    const slot=u.slots.find(hit);
    const visibleItem=u.slots.slice().reverse().find(s=>s.occupant && hit(s.occupant.sprite));
    if(selected){
      if(hit(u.store) && room.items.find(i=>i.key===selected)?.slot)return 'store';
      const destination=slot ?? visibleItem;
      return destination?'slot/'+destination.id:'cancel-select';
    }
    if(visibleItem)return 'slot/'+visibleItem.id;
    if(hit(u.badge))return 'file';
    if(hit(u.phoneRect))return 'phone';
    if(data.stage==='ready' && hit(u.envelope))return 'submit';
    if(data.stage==='none'){
      if(hit(u.local))return 'local';
      if(hit(u.suitcase) || hit(u.ticket))return 'case';
    }
    if(hit(u.can))return 'water';
    if(hit(u.basket))return 'basket';
    if(hit(u.cat) && data.seen.includes('ferry-home'))return 'cat';
    const pots=u.pots.filter(r=>hit(r) || hit(r.sprite));
    if(pots.length){
      const nearest=pots.reduce((a,b)=>Math.abs(mid(a)-point.x)<=Math.abs(mid(b)-point.x)?a:b);
      return 'pot/'+u.pots.indexOf(nearest);
    }
    if(slot?.occupant)return 'slot/'+slot.id;
    const clip=u.clippings.findIndex(r=>r.entry.edition && hit(r));if(clip!==-1)return 'clip/'+clip;
    const col=u.columns.findIndex(hit);return col!==-1?'column/'+col:'';
  }
  function startPin(){
    profile.startPin();age=0;
    const index=displayWall().board?.entries.findIndex(e=>e.issue===data.issue) ?? 0;
    cam.focus(mid(roomLayout.clippings[Math.max(0,index)]));
  }
  function promoteTime(next       ){
    const before=age;
    age=before<4010 && next>4010?4010:next;
    if(before<1490 && age>=1490)sound('drop');
    if(before<4010 && age>=4010){sound('latch');sound('promotion');}
  }
  function showLight(rect     ,returnToDesk=false){
    cam.focus(mid(rect));light={rect,age:0,returnToDesk};quiet=1900;
  }
  function presentLanding(key       ){
    const item=room.items.find(i=>i.key===key);
    if(!item)return;
    const slot=roomLayout.slots.find(s=>s.id===item.slot);
    showLight(slot?.rect ?? roomLayout.hotspots.basket);
    if(!slot)say('新带回的摆设收进了储物篮');
  }
  function panelAction(action       ){
    if(!menu)return;
    if(action==='close'){menu=null;return;}
    if((action==='next' || action==='prev') && 'page' in menu){menu.page+=action==='next'?1:-1;return;}
    if(menu.kind==='seeds' && action.startsWith('seed/') && plantSeed(room,menu.pot,action.slice(5))){
      profile.persist();sound('drop');menu=null;
    }else if(menu.kind==='flower' && action==='harvest' && harvest(room,menu.pot,data.job)){
      noticeMs=0;presentLanding(room.landings.pop() );
      profile.persist();sound('drop');menu=null;
    }else if(menu.kind==='basket' && action.startsWith('pick/')){
      selected=action.slice(5);menu=null;
    }
  }
  function act(action       ,h       ){
    if(!action)return;
    const u=layout(h);
    if(phone){phone=false;if(action!=='close')replay(action);return;}
    if(menu){panelAction(action);return;}
    if(action.startsWith('slot/')){
      const slot=action.slice(5);
      if(!selected)selected=room.items.find(i=>i.slot===slot)?.key ?? '';
      else if(room.items.find(i=>i.key===selected)?.slot===slot)selected='';
      else if(moveDecoration(room,selected,slot,data.job)){profile.persist();selected='';sound('drop');}
      else say('这两件摆设换不到这里');
    }else if(action==='store'){
      if(moveDecoration(room,selected,null,data.job)){sound('drop');profile.persist();}
      selected='';
    }else if(action==='cancel-select')selected='';
    else if(action==='basket')menu={kind:'basket',page:0};
    else if(action.startsWith('pot/')){
      const index=Number(action.slice(4)),p=room.pots[index];
      if(!p)menu={kind:'seeds',pot:index,page:0};
      else if(flowerStage(p.points)==='bloom')menu={kind:'flower',pot:index};
      else say(seedFor(p.seed) .name+' · '+({seeded:'刚种下',sprout:'发芽了',leaves:'长叶了',bloom:'开花了'}[flowerStage(p.points)]));
    }else if(action==='water'){
      const result=water(room,new Date());
      if(result==='watered'){splashMs=950;profile.persist();sound('drop');}
      else say(result==='again'?'今天浇过啦':'先种下一枝花吧');
    }else if(action==='cat')say('胖橘眯着眼，蹭了蹭我的手。');
    else if(action.startsWith('clip/'))menu={kind:'edition',entries:[u.clippings[Number(action.slice(5))].entry],page:0};
    else if(action.startsWith('column/'))menu={kind:'edition',entries:u.columns[Number(action.slice(7))].board.entries,page:0};
    else if(action==='retake'){const level=task().missingPhotoLevel;if(level)retake(level);}
    else if(action==='phone')phone=true;
    else if(action==='file')file();
    else if(action==='case' || action==='local')depart(action==='local');
    else if(action==='submit'){profile.submit(task());cam.focus(roomLayout.startX);age=0;sound('finish');}
    else if(action==='continue-print')startPin();
    else if(action==='fast'){
      const beat=promotionBeat(age);
      if(beat<4)promoteTime(promotionBeats[beat+1]);
      else if(age>=promotionBeats[4]+1000){profile.finishPromotion();stories();}
    }
  }
  function input(kind      ,point      ,h       ){
    const u=layout(h);
    if(kind==='cancel'){touch=null;drag=null;cam.stop();return;}
    if(kind==='down'){
      touch={start:point,last:point,at:clock,speed:0,center:cam.center,action:target(point,h),moved:false};
      if(phone || menu || !['none','collect','ready'].includes(data.stage))return;
      cam.stop();if(light)light.returnToDesk=false;
      quiet=1600;
      if(data.stage==='collect' && !selected && !touch.action){
        const source=data.subject?u.wall.find(r=>!data.selected.includes(r.id) && contains(r,point)):u.subject;
        if(source && contains(source,point))drag={id:source.id,point};
      }
      return;
    }
    if(!touch)return;
    if(Math.hypot(point.x-touch.start.x,point.y-touch.start.y)>7)touch.moved=true;
    if(drag){
      drag.point=point;
      if(kind==='up'){
        const to=contains(u.manuscript,point)?'manuscript':contains(u.pouch,point)?'pouch':null;
        if(to && touch.moved && profile.clip(drag.id,to,task())){
          age=0;cam.focus(roomLayout.startX);sound(data.stage==='writing'?'pen':'drop');
        }
        drag=null;touch=null;
      }
      return;
    }
    if(touch.moved && !phone && !menu && ['none','collect','ready'].includes(data.stage)){
      cam.pan(touch.center,point.x-touch.start.x);
      if(point.x!==touch.last.x)touch.speed=(point.x-touch.last.x)/Math.max(16,clock-touch.at);
      if(kind==='up')cam.coast(clock-touch.at>120?0:touch.speed);
    }
    if(kind==='up'){
      const action=touch.action,moved=touch.moved;touch=null;
      if(!moved && action===target(point,h))act(action,h);
    }else{touch.last=point;touch.at=clock;}
  }
  function tick(ms       ){
    const step=Math.max(0,ms);clock+=step;
    let dirty=cam.tick(step);
    if(fade<1){fade=Math.min(1,fade+step/420);dirty=true;}
    if(phone || menu)return dirty;
    if(noticeMs>0){noticeMs-=step;dirty=true;}
    if(splashMs>0){splashMs-=step;dirty=true;}
    if(light){
      light.age+=step;dirty=true;
      if(light.age>=1550){if(light.returnToDesk)cam.focus(roomLayout.startX);light=null;}
    }
    quiet=Math.max(0,quiet-step);
    if(data.stage==='stories'){stories();return true;}
    if(data.stage==='promotion'){promoteTime(Math.min(age+step,90000));return true;}
    if(data.stage==='pinning'){
      const before=age;age+=step;
      const pin=displayWall(),complete=pin.board?.entries.every(e=>e.edition);
      if(before<pinAt && age>=pinAt){
        sound('latch');
        if(!room.firstPin){room.firstPin=true;profile.persist();say('这一张，是我在晴湾写的。',2100);}
      }
      if(complete && before<mergeAt && age>=mergeAt)cam.focus(mid(roomLayout.columns[pin.columns.length]));
      if(age>=(complete?mergeAt+mergeMs+400:data.issue===0?2600:1450)){
        profile.finishPrint();age=0;cam.focus(roomLayout.startX);
        if((data.stage          )==='stories')stories();
      }
      return true;
    }
    if(data.stage==='published' || data.stage==='writing'){
      age+=step;
      if(data.stage==='writing' && age>=1250){profile.written();age=0;}
      if(data.stage==='published' && age>=printMs)startPin();
      return true;
    }
    if(!touch && !selected && noticeMs<=0 && room.seedNotices.length){
      const seed=seedFor(room.seedNotices.shift() );profile.persist();
      if(seed)say(seed.caption,3200);dirty=true;
    }
    if(data.stage==='none' && !quiet && !touch && !selected && !light){
      const fresh=furnitureFor(data.job).filter(f=>!room.furnitureSeen.includes(f.id));
      if(room.landings.length){
        presentLanding(room.landings.shift() );profile.persist();dirty=true;
      }else if(fresh.length){
        const f=fresh[0];room.furnitureSeen.push(f.id);profile.persist();showLight(f.rect,true);dirty=true;
      }
    }
    return dirty;
  }
  function draw(c                         ,h       ,p         ){
    const u=layout(h,p),a=task(),current=issues[data.issue];
    const img=(id       ,r     ,stretch=false)=>art(c,p,id,r,stretch);
    backdrop(c,p,h,project,fade);
    const names                      =roomCollection.furnitureNames;
    for(const f of furnitureFor(deskRank()))roomImage(c,p,f.image,project(f.rect),names[f.id],'#c4aa87',fade);
    if(data.seen.includes('ferry-home'))img('room-cat',u.cat);
    const merging=data.stage==='pinning' && age>=mergeAt && u.clippings.length===4 && u.clippings.every(r=>r.entry.edition);
    const t=merging?clamp((age-mergeAt)/mergeMs,0,1):0;
    const destination=roomLayout.columns[u.columns.length];
    for(let i=0;i<u.clippings.length;i++){
      const r=u.clippings[i],entry=r.entry;
      let frame     =r;
      if(t && destination){
        const goal=inset(project(destination),.08+i%2*.43,.08+Math.floor(i/2)*.32,.4,.30);
        frame={x:mix(r.x,goal.x,t),y:mix(r.y,goal.y,t),w:mix(r.w,goal.w,t),h:mix(r.h,goal.h,t)};
      }else if(data.stage==='pinning' && entry.issue===data.issue && age>=pinAt && age<pinAt+300){
        const bounce=Math.sin((age-pinAt)/300*Math.PI)*.09;
        frame=inset(r,-bounce/2,-bounce/2,1+bounce,1+bounce);
      }
      clipping(c,p,entry,frame,fade);
    }
    for(const r of u.columns)column(c,p,r.board,r,fade);
    if(t===1 && destination){
      const completed=roomWall(data.archive,room.finished);
      column(c,p,completed.columns[u.columns.length],project(destination),fade);
      completed.board?.entries.forEach((entry,i)=>clipping(c,p,entry,project(roomLayout.clippings[i]),fade));
    }
    if(selected)for(const slot of u.slots)if(canPlace(room,selected,slot.id,data.job))highlight(c,slot);
    if(light)beam(c,project(light.rect),light.age/1550);
    for(const pot of u.pots)roomImage(c,p,pot.id,pot.sprite,pot.name,pot.color,fade);
    if(splashMs>0)u.pots.forEach((r,i)=>{if(room.pots[i])splash(c,u.can,r,1-splashMs/950);});
    for(const slot of u.slots){
      const item=slot.occupant;
      if(!item)continue;
      const {def,sprite}=item;
      let lift=selected===item.key?8:0;
      if(light && light.rect===roomLayout.slots.find(s=>s.id===slot.id)?.rect)
        lift+=Math.max(0,18*(1-clamp((light.age-380)/300,0,1)));
      roomImage(c,p,decorationImage(p,def),{...sprite,y:sprite.y-lift},def.name,'#c6ad8c',def.image.startsWith('room/')?fade:1);
    }
    const badge=badgeArt(deskRank());contactShadow(c,u.badge,p[badge]);img(badge,u.badge);
    if(data.unread && data.stage!=='promotion')redDot(c,u.badge.x+u.badge.w*.92,u.badge.y+5);
    const active=['collect','writing','ready'].includes(data.stage);
    for(const r of u.wall)if(!data.selected.includes(r.id) && drag?.id!==r.id)img(r.id,r);
    if(u.subject && drag?.id!==u.subject.id)img(u.subject.id,u.subject);
    if(data.seen.includes('office-1') || (active && a.destination==='pouch')){
      contactShadow(c,u.pouch,p['photo-pouch']);
      if(active && data.selected.length)img(data.selected.at(-1) ,{...u.pouch,y:u.pouch.y-7});
      img('photo-pouch',u.pouch);
      if(active && data.selected.length)label(c,'已收 '+data.selected.length+' 张',mid(u.pouch),u.pouch.y+u.pouch.h+4,11,'#4c372a','center',true);
    }
    const sheet=u.manuscript;
    contactShadow(c,sheet);
    if(active){
      if(data.stage==='writing' || data.stage==='ready'){
        const pen=writtenSheet(c,p,sheet,a.section.souvenir,data.stage==='writing'?clamp(age/1180,0,1):1);
        if(data.stage==='writing'){
          c.save();c.translate(pen.x,pen.y);c.rotate(.58);panel(c,-2,-27,4,23,2,'#293e41');
          c.fillStyle='#b58237';c.beginPath();c.moveTo(-2,-5);c.lineTo(2,-5);c.lineTo(0,1);c.fill();c.restore();
        }
      }else{
        img('room-manuscript-paper',sheet,true);
        if(data.subject)img(a.section.souvenir,inset(sheet,.06,.31,.31,.46));
      }
      inkText(c,current.title,inset(sheet,.04,.10,.92,.24),14,'#493625');
      if(a.destination==='manuscript')data.selected.forEach((id,j)=>img(id,inset(sheet,.40+j*.1,.35,.18,.38)));
      if(data.stage==='ready'){
        contactShadow(c,u.envelope);
        if(p[roomCollection.envelope])img(roomCollection.envelope,u.envelope,true);
        else mailEnvelope(c,u.envelope);
        label(c,'交稿',mid(u.envelope),u.envelope.y+u.envelope.h*.79,12,'#633f2a','center',true);
      }
    }else img('room-manuscript-paper',sheet,true);
    if(u.ticket){
      const r=u.ticket;
      c.save();c.translate(mid(r),r.y+r.h/2);c.rotate(-Math.PI/48);
      const ticket={x:-r.w/2,y:-r.h/2,w:r.w,h:r.h};
      contactShadow(c,ticket);img(railRoute.ticket,ticket,true);c.restore();
    }
    if(u.local)paper(c,u.local,'逛晴湾');
    if(drag)img(drag.id,{x:drag.point.x-30,y:drag.point.y-46,w:60,h:56});
    if(selected){
      paper(c,{x:76,y:h-113,w:238,h:32},'点亮起的位置，放在这里');
      if(room.items.find(i=>i.key===selected)?.slot)paper(c,u.store,'收起来');
    }else if(!phone && !menu){
      const tip=data.stage==='collect'?(data.subject?'把本段照片拖进'+(a.destination==='pouch'?'「小满收」照片袋':'稿纸'):'把'+a.section.souvenirName+'拖到稿纸上'):
        data.stage==='writing'?'钢笔正写下这件纪念品的故事…':data.stage==='ready'?'点桌上的信封，寄出这一期':
        data.stage==='none'?travelStatus() || (u.ticket?'点车票或门口的旅行箱去苏州':'向右逛到门口，点旧旅行箱出门'):'';
      if(tip)paper(c,{x:48,y:h-58,w:294,h:32},tip);
      if(noticeMs>0 && !['promotion','published'].includes(data.stage)){
        const rows=lines(c,notice,316,16,true),y=h-92-(rows.length-1)*22;
        panel(c,25,y-16,340,rows.length*22+10,9,'#efdab7');
        rows.forEach((s,i)=>label(c,s,195,y+5+i*22,16,'#59412f','center',true));
      }
    }
    if(u.retakeButton && !phone && !menu)paper(c,u.retakeButton,'需补拍 · 返回第 12 关拍扇窗  ›');
    if(phone){
      panel(c,48,h*.09,294,h*.78,17,'#493d36');panel(c,56,h*.104,278,h*.752,12,'#dfdfca');
      label(c,copy.phone,195,h*.142,19,'#374b42','center',true);
      for(const r of u.phoneRows)label(c,phoneStories[r.id],195,r.y+r.h/2,15,'#513d2e','center',true);
      paper(c,u.phoneClose,copy.close);
    }
    if(menu)drawPanel(c,p,menu,room,h);
    if(data.stage==='published' || data.stage==='promotion')settlement(c,h,p,data.issue,data.archive[data.issue],age,data.stage==='promotion');
  }
  return {input,draw,layout,tick,get age(){return age;},get phone(){return phone;},
    artReady(){fade=0;},
    reset(sections           ){
      if(data.inRoom)profile.unpackRoom(game(),sections);
      cam.reset();age=0;phone=false;touch=null;drag=null;menu=null;selected='';noticeMs=0;light=null;splashMs=0;quiet=650;
      if(data.stage==='pinning')startPin();
    }
  };
}
