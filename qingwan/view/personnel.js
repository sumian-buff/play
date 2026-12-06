import { badgeArt, issues, officeStory, progressLine, rankName, ranks, staff } from '../core/editorial.js';
                                                       
                                                       
                                                         
import { contains } from './packing-layout.js';
                                                 
                                                
import { label, panel, paper, tape } from './story-art.js';
import { art, spread, mailEnvelope, writtenSheet, readerMail } from './publication.js';

const tabs=['我的职位','本期任务','编辑部的人','往期刊物'];
const ink='#493326',soft='#6a4b35',wine='#8c4132';

function writing(c                         ,s       ,x       ,y       ,size=16,color=ink,align                ='left'){
  label(c,s,x,y,size,color,align,true);
}

function fileRows(top       ,bottom       ,count       )       {
  const gap=8,height=(bottom-top-gap*(count-1))/count;
  return Array.from({length:count},(_,i)=>({x:32,y:top+i*(height+gap),w:326,h:height}));
}

                                             
function transfer(c                         ,p         ,r     ,title       ,items       ){
  art(c,p,'file-paper',r,true);
  writing(c,title,r.x+20,r.y+18,16);
  const pad=12,step=(r.w-2*pad)/items.length,ih=r.h-51;
  items.forEach((item,i)=>{
    const cx=r.x+pad+step*(i+.5),w=step*(items.length===3?.72:.78);
    item.draw({x:cx-w/2,y:r.y+28,w,h:ih});
    writing(c,item.name,cx,r.y+r.h-13,14,ink,'center');
    if(i===items.length-1)return;
    const ax=cx+step/2,ay=r.y+29+ih*.5;
    c.beginPath();c.moveTo(ax-10,ay+1);c.quadraticCurveTo(ax,ay-2,ax+10,ay);
    c.lineTo(ax+4,ay-4);c.moveTo(ax+10,ay);c.lineTo(ax+5,ay+5);
    c.lineWidth=1.6;c.lineCap='round';c.strokeStyle='#92563b';c.stroke();
  });
}
function indexTab(c                         ,p         ,r     ,title       ,active        ){
  const x=r.x-3,y=r.y+(active?0:5),w=r.w+6,h=r.h;
  c.save();c.beginPath();c.moveTo(x,y+h);c.lineTo(x+4,y+9);c.quadraticCurveTo(x+5,y+2,x+14,y+2);
  c.lineTo(x+w-14,y);c.quadraticCurveTo(x+w-6,y,x+w-5,y+7);c.lineTo(x+w,y+h);c.closePath();
  c.fillStyle=active?'#e6bc82':'#bc9368';c.fill();c.clip();
  c.save();c.globalAlpha=active?.65:.34;
  art(c,p,'file-paper',{x:x-13,y:y-4,w:w+27,h:h+11},true);c.restore();
  c.strokeStyle=active?'#b48e61':'#ad835a';c.lineWidth=1.7;c.stroke();
  if(active){c.beginPath();c.moveTo(x+14,y+h-6);c.quadraticCurveTo(x+w*.48,y+h-4,x+w-13,y+h-7);c.strokeStyle=wine;c.stroke();}
  writing(c,title,x+w/2,y+h*.51,15,active?wine:ink,'center');c.restore();
}
export function redDot(c                         ,x       ,y       ) {
  // A little vermilion folded page marker, shared by the ticket and desk badge.
  c.save();c.translate(x,y);c.rotate(.17);
  c.beginPath();c.moveTo(-5,-6);c.lineTo(5,-5);c.lineTo(4,7);c.lineTo(.1,4);c.lineTo(-5,6);c.closePath();
  c.fillStyle='#b44837';c.fill();c.strokeStyle='#923e2c';c.lineWidth=.7;c.stroke();
  c.beginPath();c.moveTo(-5,-6);c.lineTo(-2,-8);c.lineTo(5,-7);c.lineTo(5,-5);c.closePath();
  c.fillStyle='#dd8966';c.fill();c.restore();
}
export function createPersonnel(profile             ,task               ,replay                  ) {
  const data=profile.data;
  let tab=-1,detail=-1,pressed='';
  function open(page=1){tab=page;detail=-1;pressed='';profile.readFile();}
  function layout(h       ){
    const top=h*.06,height=h*.88;
    const tabsY=top+height*.145,body=tabsY+54;
    const close={x:103,y:top+height-59,w:184,h:40}, bottom=close.y-15;
    const rows=fileRows(body+4,bottom,4);
    return {top,height,body,bottom,rows,tabs:tabs.map((_,i)=>({x:21+87*i,y:tabsY,w:85,h:42})),
      close,editions:rows.slice(0,data.archive.length),
      replay:{x:78,y:bottom-47,w:234,h:39}};
  }
  function action(p      ,h       ){
    const u=layout(h);
    if(contains(u.close,p)) return 'close';
    const i=u.tabs.findIndex(r=>contains(r,p)); if(i>=0) return 'tab'+i;
    if(tab===3){
      if(detail>=0 && contains(u.replay,p)) return 'replay';
      if(detail<0){const n=u.editions.findIndex(r=>contains(r,p));if(n>=0)return 'issue'+n;}
    }
    return '';
  }
  function input(kind       ,p      ,h       ) {
    if(kind==='cancel'){pressed='';return;}
    if(kind==='down'){pressed=action(p,h);return;}
    if(kind!=='up' || !pressed || pressed!==action(p,h))return;
    const key=pressed;pressed='';
    if(key==='close'){if(detail>=0){detail=-1;return;}tab=-1;profile.closeIntro();}
    if(key.startsWith('tab')){tab=Number(key.slice(3));detail=-1;}
    if(key.startsWith('issue'))detail=Number(key.slice(5));
    if(key==='replay')replay(officeStory(detail));
  }
  function draw(c                         ,h       ,p         ){
    const u=layout(h),y=u.body,current=profile.current(),issue=issues[current],assignment=task();
    const space=u.bottom-y, complete=data.archive.length===issues.length;
    c.fillStyle='rgba(41,32,27,.76)';c.fillRect(0,0,390,h);
    art(c,p,'personnel-folder',{x:9,y:u.top,w:372,h:u.height},true);
    u.tabs.forEach((r,i)=>{if(i!==tab)indexTab(c,p,r,tabs[i],false);});
    indexTab(c,p,u.tabs[tab],tabs[tab],true);
    if(tab===0){
      const portraitH=Math.min(108,space*.22);
      art(c,p,'portrait-zhiyi',{x:36,y:y+5,w:portraitH*.83,h:portraitH});
      writing(c,'许知意',139,y+portraitH*.35,24);
      writing(c,rankName(data.job),139,y+portraitH*.72,18);
      art(c,p,badgeArt(data.job),{x:255,y:y+4,w:89,h:portraitH});
      const grade=ranks.findIndex(r=>r.id===data.job);
      const gridTop=y+portraitH+20,rowH=(u.bottom-gridTop)/6;
      for(const [i,r] of ranks.entries()){
        const x=i<6?38:203,at=gridTop+(i%6)*rowH;
        if(i===grade)panel(c,x,at+2,148,rowH-5,4,'#e7ca96');
        c.fillStyle='#bfa279';c.fillRect(x+4,at+rowH-1,140,1);
        writing(c,String(i+1).padStart(2,'0'),x+9,at+rowH/2,13,soft);
        writing(c,r.name,x+39,at+rowH/2,16,i===grade?wine:ink);
      }
      writing(c,'总编席位空缺',241,u.bottom-rowH*.5,15,wine);
    }
    if(tab===1){
      if(complete){
        writing(c,'晴湾游记 · 四期已刊登',38,y+24,23);
        art(c,p,'ferry-cover',{x:48,y:y+59,w:132,h:space-140});
        const step=(space-145)/4;
        issues.forEach((edition,i)=>{
          const at=y+73+step*i;
          writing(c,edition.section,209,at,19);
          writing(c,'阅读 '+(edition.readers/10000).toFixed(1)+' 万',209,at+27,16,soft);
        });
        writing(c,'下一站，带上小满。',195,u.bottom-25,20,wine,'center');
      } else {
        writing(c,issue.title,37,y+18,22);
        writing(c,'第 '+(current+1)+' 期',352,y+18,15,soft,'right');
        writing(c,progressLine(assignment,current),37,y+47,16,soft);
        const notes=fileRows(y+66,u.bottom-58,2);
        const picture=(name       ,id       )     =>({name,draw:r=>art(c,p,id,r)});
        const souvenir=assignment.section.souvenir;
        transfer(c,p,notes[0],'纪念品写成本期主题',[
          picture(assignment.section.souvenirName,souvenir),picture('本期稿纸','room-manuscript-paper')
        ]);
        const collected=assignment.photos[0],photo=collected ?? assignment.possible[0];
        const layoutItem=(name       ,photos         )     =>({name,draw:r=>{
          const height=Math.min(r.h,r.w*.63),width=height/.63;
          const page={x:r.x+(r.w-width)/2,y:r.y+(r.h-height)/2,w:width,h:height};
          art(c,p,'magazine-spread',page,true);
          art(c,p,souvenir,{x:page.x+width*.11,y:page.y+height*.23,w:width*.34,h:height*.58});
          if(photos.length)art(c,p,photos[0],{x:page.x+width*.51,y:page.y+height*.14,w:width*.39,h:height*.71});
        }});
        if(photo && data.seen.includes('office-1')){
          transfer(c,p,notes[1],issue.section+'：照片交给小满排版',[
            picture(collected?'本段实拍':'采风示意',photo),picture('小满的照片袋','photo-pouch'),layoutItem('美编排版',[photo])
          ]);
        }else{
          transfer(c,p,notes[1],'写好后，点信封交稿',[
            {name:'写好的稿件',draw:r=>writtenSheet(c,p,r,souvenir,1)},
            {name:'交稿信封',draw:r=>{const w=Math.min(r.w,r.h*1.8);mailEnvelope(c,{x:r.x+(r.w-w)/2,y:r.y+(r.h-w/1.8)/2,w,h:w/1.8});}},
            layoutItem(issue.section+'内页',[])
          ]);
        }
        writing(c,current===0?'本期只需带回阿婆的铜铃。':'本段实拍几种交几张，漏拍也能交稿。',38,u.bottom-34,16);
        writing(c,data.job==='intern-editor'?'早市篇刊登后，转正为助理编辑。':'转为编辑 · 晴湾游记 '+data.archive.length+'/4 期',
          38,u.bottom-9,17,wine);
      }
    }
    if(tab===2){
      staff.forEach((person,i)=>{
        const r=u.rows[i],met=data.seen.includes(person.story);
        art(c,p,'file-paper',r,true);
        const side=Math.min(96,r.h-12),portrait={x:r.x+8,y:r.y+(r.h-side)/2,w:side,h:side};
        const cx=portrait.x+side/2,cy=portrait.y+side/2;
        c.save();c.translate(cx,cy);c.rotate(i%2?.038:-.035);
        art(c,p,'file-paper',{x:-side*.48,y:-side*.47,w:side*.96,h:side*.97},true);
        const id='person-'+person.id;
        if(met && p[id])art(c,p,id,{x:-side*.43,y:-side*.43,w:side*.86,h:side*.87});
        else{
          c.fillStyle='#998971';c.beginPath();c.arc(0,-side*.15,side*.15,0,Math.PI*2);c.fill();
          c.beginPath();c.ellipse(0,side*.23,side*.28,side*.17,0,0,Math.PI*2);c.fill();
        }
        tape(c,-side*.18,-side*.42,side*.36,-.22);c.restore();
        const left=portrait.x+side+15,mid=r.y+r.h/2;
        writing(c,met?person.name:'？',left,mid-14,20);
        if(met)writing(c,person.role,r.x+r.w-14,mid-14,15,soft,'right');
        c.fillStyle='#c6aa82';c.fillRect(left,mid+3,r.x+r.w-14-left,1);
        writing(c,met?person.thought:'尚未相识',left,mid+22,15);
      });
    }
    if(tab===3 && detail<0){
      u.rows.forEach((r,i)=>{
        const edition=data.archive[i],at=r.y+r.h/2;
        art(c,p,'file-paper',r,true);
        if(edition){
          if(i===3)art(c,p,'ferry-cover',{x:r.x+10,y:r.y+5,w:100,h:r.h-10});
          else spread(c,p,i,edition,{x:r.x+10,y:at-30,w:100,h:60});
        } else{
          c.save();c.globalAlpha=.58;
          art(c,p,'magazine-spread',{x:r.x+12,y:r.y+6,w:96,h:r.h-12});c.restore();
        }
        writing(c,issues[i].section+' · 第 '+(i+1)+' 期',151,at-13,17);
        writing(c,edition?'阅读 '+(issues[i].readers/10000).toFixed(1)+' 万   ›':'待刊登',151,at+16,15,soft);
      });
    }
    if(tab===3 && detail>=0){
      const edition=issues[detail];
      writing(c,edition.section+' · 刊物留存',37,y+18,22);
      const mailH=40+edition.letters.length*24,top=y+40;
      const pageH=Math.min(198,u.replay.y-top-mailH-13),free=u.replay.y-top-pageH-mailH;
      const pageY=top+free*.28;
      spread(c,p,detail,data.archive[detail],{x:34,y:pageY,w:322,h:pageH});
      readerMail(c,p,{x:33,y:pageY+pageH+free*.34,w:324,h:mailH},edition.letters,
        '读者来信 · 阅读 '+(edition.readers/10000).toFixed(1)+' 万');
      paper(c,u.replay,'重看本期编辑部漫画  ›');
    }
    paper(c,u.close,detail>=0?'返回目录':!data.introClosed?'合上档案 · 去早市':'合上档案');
  }
  return {open,draw,input,layout,get tab(){return tab;},get detail(){return detail;}};
}
