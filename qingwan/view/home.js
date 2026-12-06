const copy = {"first":"点旅行箱继续出发","collect":"把照片拖到稿纸上","missing":"照片还不够，点旅行箱回去采风","writing":"钢笔正沙沙作响…","ready":"把写好的游记寄给编辑部","bonus":"纪念品也能夹进稿件","submit":"交稿","published":"已刊登","promotion":"晴湾杂志社 · 晋升","title":"晴湾采风记","phone":"旧消息","close":"收起手机","stories":{"prologue":"序章","report":"杂志社报到","market-home":"早市归来","lighthouse-home":"灯塔归来","night-market-home":"夜市归来","ferry-home":"渡轮归来","ferry-evening":"升职之夜"},"bonusMark":"素材加分"};
const jobs = [{"id":"intern-editor","name":"实习编辑","hourlyWage":10},{"id":"editor","name":"编辑","hourlyWage":15}];
                                             
                                                 
                                                       
                                                         
                                                
                                               
import { contains, clamp } from './packing-layout.js';
                                                
import { paper, label, panel } from './story-art.js';

export function potStage(cleared                      ,published        ) {
  return published?'bloom':cleared['lighthouse-6']?'leaves':cleared['market-5']?'sprout':'empty';
}
export function createRoom(profile             ,game         , sound                   ,
    depart         ,replay                  ,evening         ) {
  const data=profile.data;
  let phone=false, age=0;
  let drag                                                     =null, pressed='';
  const published=()=>data.stage==='published' || data.stage==='promoted';
  function layout(h       ) {
    // All anchors follow the same 648 × 1152 illustration as the phone and old suitcase.
    const rect=(x       ,y       ,w       ,height       )      => ({x:x*390,y:y*h,w:w*390,h:height*h});
    const wall=(game().photos ?? []).map((id,i) => ({id,...rect(.045+i%4*.115,.153+Math.floor(i/4)*.071,.10,.071)}));
    const shelf=game().claimedUnique.slice(0,4).map((id,i) => ({id,...rect(.045+i*.126,.249,.103,.058)}));
    // More than four photos use the lower wall below the shelf.
    for (let i=4;i<wall.length;i++) wall[i].y=h*.344;
    const manuscript=rect(.263,.494,.413,.213);
    const phoneRows=data.seen.filter(id => Object.hasOwn(copy.stories,id)).map((id,i) => ({
      id,...rect(.23,.29+i*.048,.54,.046)
    }));
    return {wall,shelf,manuscript,phoneRows,phoneRect:rect(.82,.558,.17,.14),suitcase:rect(.0,.80,.41,.19),
      envelope:rect(.62,.636,.29,.082),pot:rect(.676,.277,.13,.078),badge:rect(.042,.435,.15,.12),
      // The ginger cat naps on the old suitcase once it has followed her home.
      cat:rect(.05,.73,.30,.10),
      phoneClose:rect(.27,.65,.46,.06)};
  }
  function target(point      ,h       ) {
    const u=layout(h);
    if (data.stage==='writing' || data.stage==='published' || (data.stage==='promoted' && !data.seen.includes('ferry-evening'))) return '';
    if (phone) return u.phoneRows.find(r=>contains(r,point))?.id ?? 'close';
    if (data.stage==='ready' && contains(u.envelope,point)) return 'submit';
    if (contains(u.phoneRect,point)) return 'phone';
    if (contains(u.suitcase,point)) return 'case';
    return '';
  }
  function input(kind      ,point      ,h       ) {
    const u=layout(h);
    if (kind==='cancel') {drag=null;pressed='';return;}
    if (kind==='down') {
      pressed=target(point,h);
      if (phone || pressed || !['collect','ready'].includes(data.stage)) return;
      const photo=u.wall.find(r=>contains(r,point)), souvenir=u.shelf.find(r=>contains(r,point));
      if (photo && data.stage==='collect') drag={id:photo.id,kind:'photo',point};
      else if (souvenir) drag={id:souvenir.id,kind:'souvenir',point};
    }
    if (drag) drag.point=point;
    if (kind!=='up') return;
    if (drag) {
      if (contains(u.manuscript,point) && profile.clip(drag.id,drag.kind,drag.kind==='photo'?game().photos ?? []:game().claimedUnique)) {
        sound(data.stage==='writing'?'pen':'drop'); age=0;
      }
      drag=null; return;
    }
    if (pressed!==target(point,h)) return;
    if (phone) {phone=false; if (pressed!=='close') replay(pressed); return;}
    if (pressed==='phone') phone=true;
    if (pressed==='case') depart();
    if (pressed==='submit') {profile.advance('ready'); age=0; sound('finish');}
  }
  function tick(ms       ) {
    if (phone || (data.stage!=='writing' && data.stage!=='published' &&
        !(data.stage==='promoted' && !data.seen.includes('ferry-evening')))) return false;
    age+=Math.max(0,ms);
    if (data.stage==='writing' && age>=1250) {profile.advance('writing');age=0;}
    if (data.stage==='published' && age>=1450) {profile.advance('published');age=0;sound('latch');}
    if (data.stage==='promoted' && age>=2100 && !data.seen.includes('ferry-evening')) evening();
    return true;
  }
  function draw(c                         ,h       ,pictures         ) {
    const u=layout(h);
    function img(id       ,r     ,contain=true) {
      const asset=pictures[id]                    ;
      const k=Math.min(r.w/asset.width,r.h/asset.height);
      const w=contain?asset.width*k:r.w, height=contain?asset.height*k:r.h;
      c.drawImage(asset,r.x+(r.w-w)/2,r.y+r.h-height,w,height);
    }
    img('bg-qingwan-room',{x:0,y:0,w:390,h},false);
    for (const photo of u.wall) {
      img(photo.id,photo);
      c.fillStyle='#946438'; c.fillRect(photo.x+photo.w*.45,photo.y+1,3,7);
    }
    for (const gift of u.shelf) img(gift.id,gift);
    img('pot-'+potStage(game().cleared,published()),u.pot);
    if (data.seen.includes('ferry-home')) img('room-cat',u.cat);
    const showBadge=(r     ) => {
      img('badge-'+data.job,r,false);
      label(c,jobs.find(j=>j.id===data.job) .name,r.x+r.w/2,r.y+r.h*.71,r.w*.17,'#554134','center',true);
    };
    showBadge(u.badge);
    const sheet=u.manuscript;
    if (data.stage!=='none') {
      const draft=['collect','writing'].includes(data.stage);
      img(draft?'room-manuscript-paper':'room-travelogue-page',sheet,false);
      const slotW=sheet.w*(draft ? .205 : .18),slotH=sheet.h*(draft ? .30 : .24);
      for (let i=0;i<3;i++) {
        const r={x:sheet.x+sheet.w*(.13+i*.266),y:sheet.y+sheet.h*.34,w:slotW,h:slotH};
        if (data.selected[i]) img(data.selected[i],r);
        else {c.strokeStyle='#aa855e';c.setLineDash([3,3]);c.strokeRect(r.x,r.y,r.w,r.h);c.setLineDash([]);}
      }
      if (data.stage==='writing') {
        c.strokeStyle='#494a40'; c.lineWidth=1.2;
        for (let i=0;i<3;i++) {const w=clamp(age/310-i,0,1)*sheet.w*.61;
          c.beginPath();c.moveTo(sheet.x+18,sheet.y+sheet.h*.72+i*5);c.lineTo(sheet.x+18+w,sheet.y+sheet.h*.72+i*5);c.stroke();}
      }
      if (!draft) label(c,copy.title,sheet.x+sheet.w/2,sheet.y+sheet.h*.16,15,'#52432f','center',true);
      data.extras.forEach((id,i)=>img(id,{x:sheet.x+sheet.w*(.11+i*.16),y:sheet.y+sheet.h*.72,w:21,h:22}));
      if (data.extras.length) label(c,copy.bonusMark+' +'+data.extras.length,sheet.x+sheet.w*.5,
        sheet.y+sheet.h*.91,11,'#805233','center',true);
      if (published()) {
        c.save(); c.translate(sheet.x+sheet.w*.67,sheet.y+sheet.h*.76);c.rotate(-.13);
        c.strokeStyle='#ab4937';c.lineWidth=2;c.strokeRect(-24,-11,48,22);
        label(c,copy.published,0,0,14,'#ab4937','center',true);c.restore();
      }
      if (data.stage==='ready') {
        const r=u.envelope;
        panel(c,r.x,r.y,r.w,r.h,3,'#c4955d'); c.strokeStyle='#906944';
        c.beginPath();c.moveTo(r.x,r.y);c.lineTo(r.x+r.w*.5,r.y+r.h*.55);c.lineTo(r.x+r.w,r.y);c.stroke();
        label(c,copy.submit,r.x+r.w*.5,r.y+r.h*.73,15,'#573721','center',true);
      }
    }
    const tip=data.stage==='collect'?((game().photos?.length ?? 0)<3?copy.missing:copy.collect):
      data.stage==='writing'?copy.writing:data.stage==='ready'?copy.ready:!data.leftRoom?copy.first:'';
    if (tip) paper(c,{x:76,y:h*.74,w:238,h:32},tip);
    if (data.stage==='collect' && game().claimedUnique.length) paper(c,{x:130,y:h*.74+35,w:170,h:23},copy.bonus);
    if (data.stage==='promoted' && age<2100 && !data.seen.includes('ferry-evening')) {
      const y=h*.39-10*Math.sin(Math.PI*clamp(age/950,0,1));
      showBadge({x:147,y,w:96,h:136}); paper(c,{x:111,y:y+141,w:168,h:29},copy.promotion);
    }
    if (drag) img(drag.id,{x:drag.point.x-24,y:drag.point.y-55,w:48,h:56});
    if (phone) {
      panel(c,71,h*.18,248,h*.56,18,'#443c36'); panel(c,78,h*.195,234,h*.526,12,'#c8c7ae');
      label(c,copy.phone,195,h*.245,19,'#3d4e48','center',true);
      for (const r of u.phoneRows) label(c,copy.stories[r.id                             ],195,r.y+r.h/2,16,'#384941','center');
      paper(c,u.phoneClose,copy.close);
    }
  }
  return {layout,draw,input,tick,reset(){age=0;drag=null;phone=false;pressed='';}};
}
