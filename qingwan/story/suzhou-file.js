import { issues } from '../core/editorial.js';
                                                       
                                                       
                                                            
                                                         
import { contains } from '../view/packing-layout.js';
import { art, spread } from '../view/publication.js';
import { label, paper } from '../view/story-art.js';
import { hasTicket, issueLabel } from '../travel/routes.js';

// Extend the existing binder. Its close button, tabs, selected edition and replays stay with the binder.
export function suzhouFile(file                                   ,profile             ,task               ,retake                     ){
  const data=profile.data;
  const directory=()=>file.tab===3 && file.detail<0 && hasTicket(data);
  function layout(h       ){
    const u=file.layout(h),count=u.issueRows.length;
    const retakeButton={x:41,y:u.bottom-49,w:307,h:41};
    if(!directory())return {...u,retakeButton};
    const gap=3,height=(u.bottom-u.body-4-(count-1)*gap)/count;
    const rows=u.issueRows.map((row,i)=>({...row,y:u.body+4+i*(height+gap),h:height}));
    return {...u,issueRows:rows,editions:rows.slice(0,data.archive.length),retakeButton};
  }
  function draw(c                         ,h       ,p         ){
    const list=directory(),a=task(),index=profile.current();
    const instructions=file.tab===1 && data.archive.length===6 && !!issues[index].requiredPhoto;
    if(!list && !instructions){file.draw(c,h,p);return;}
    const u=layout(h);
    c.save();c.beginPath();c.rect(0,0,390,u.body);c.rect(0,u.bottom,390,h-u.bottom);c.clip();
    file.draw(c,h,p);c.restore();
    art(c,p,'file-paper',{x:26,y:u.body,w:338,h:u.bottom-u.body},true);
    if(list){
      u.issueRows.forEach((row,i)=>{
        const edition=data.archive[i],cy=row.y+row.h/2;
        art(c,p,'file-paper',row,true);
        const thumb={x:row.x+8,y:row.y+2,w:64,h:row.h-4};
        if(edition)spread(c,p,i,edition,thumb);
        else art(c,p,'magazine-spread',thumb);
        label(c,issueLabel(i),110,cy-8,15,'#593c2b','left',true);
        label(c,issues[i].section+' · '+(edition?'阅读 '+issues[i].readers/10000+' 万  ›':'待刊登'),110,cy+10,14,'#765740','left',true);
      });
      return;
    }
    const y=u.body;
    label(c,issueLabel(index),43,y+28,18,'#79513a','left',true);
    label(c,'同一扇窗',43,y+68,26,'#503526','left',true);
    label(c,'老秦留下了三十年前的扇窗旧照。',43,y+107,17,'#604634','left',true);
    label(c,'第 12 关，拍下同一扇窗。',43,y+137,17,'#604634','left',true);
    label(c,'回家把今天的照片交进「小满收」照片袋。',43,y+167,15,'#604634','left',true);
    const oldPhoto=p['suzhou/old-photo-fan-window']?'suzhou/old-photo-fan-window':'old-photo-fan-window';
    art(c,p,oldPhoto,{x:134,y:y+185,w:120,h:Math.min(145,u.bottom-y-245)});
    if(a.finished && a.missingPhotoLevel)paper(c,u.retakeButton,'需补拍 · 返回第 12 关  ›');
    else if(a.photos.includes('photo-fan-window'))label(c,'扇窗今照已带回',195,u.bottom-25,17,'#7e4937','center',true);
  }
  let pressed=false;
  function input(kind       ,point                    ,h       ){
    const u=layout(h),a=task();
    const inButton=file.tab===1 && data.archive.length===6 && a.finished && !!a.missingPhotoLevel && contains(u.retakeButton,point);
    if(kind==='down')pressed=inButton;
    if(pressed){
      if(kind==='up' || kind==='cancel'){
        pressed=false;
        if(kind==='up' && inButton){
          const close={x:u.close.x+5,y:u.close.y+5};
          file.input('down',close,h);file.input('up',close,h);retake(a.missingPhotoLevel );
        }
      }
      return;
    }
    if(directory() && point.y>=u.body && point.y<u.bottom){
      const index=u.editions.findIndex(r=>contains(r,point)),row=file.layout(h).editions[index];
      if(!row){file.input('cancel',point,h);return;}
      point={x:row.x+8,y:row.y+row.h/2};
    }
    file.input(kind,point,h);
  }
  return {layout,draw,input,open:file.open,get tab(){return file.tab;},get detail(){return file.detail;}};
}
