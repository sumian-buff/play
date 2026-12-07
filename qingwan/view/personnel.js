import { issueLabel, hasTicket } from '../travel/routes.js';
import { badgeArt, issues, officeStory, progressLine, rankName, ranks, staff } from '../core/editorial.js';
                                                       
                                                       
import { noteText, readNotes } from '../core/notes.js';
                                                            
                                                         
import { contains } from './packing-layout.js';
                                                 
                                                
import { label, panel, paper, tape } from './story-art.js';
import { art, spread, mailEnvelope, writtenSheet, readerMail, mailHeight } from './publication.js';
import { aruanNote } from './packing-paper.js';

const tabs=['我的职位','本期任务','编辑部的人','往期刊物','苏州讲究'];
const noteIds=Object.keys(noteText)            ;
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
  writing(c,title,x+w/2,y+h*.51,14,active?wine:ink,'center');c.restore();
}
function emptyNote(c                         ,r     ) {
  const {x,y,w,h}=r;
  c.save();c.strokeStyle='#a68b6b';c.lineWidth=1.1;c.setLineDash([3,3]);
  c.beginPath();c.moveTo(x+7,y+1);c.lineTo(x+w-7,y);c.lineTo(x+w,y+7);
  c.lineTo(x+w-1,y+h-6);c.lineTo(x+w-8,y+h);c.lineTo(x+6,y+h-1);
  c.lineTo(x,y+h-6);c.lineTo(x+1,y+7);c.closePath();c.stroke();
  writing(c,'？',x+w/2,y+h/2,23,soft,'center');c.restore();
}
export function redDot(c                         ,x       ,y       ) {
  // A little vermilion folded page marker, shared by the ticket and desk badge.
  c.save();c.translate(x,y);c.rotate(.17);
  c.beginPath();c.moveTo(-5,-6);c.lineTo(5,-5);c.lineTo(4,7);c.lineTo(.1,4);c.lineTo(-5,6);c.closePath();
  c.fillStyle='#b44837';c.fill();c.strokeStyle='#923e2c';c.lineWidth=.7;c.stroke();
  c.beginPath();c.moveTo(-5,-6);c.lineTo(-2,-8);c.lineTo(5,-7);c.lineTo(5,-5);c.closePath();
  c.fillStyle='#dd8966';c.fill();c.restore();
}
export function createPersonnel(profile             ,task               ,replay                  ,store                         ) {
  const data=profile.data;
  let tab=-1,detail=-1,pressed='';
  let seenNotes         =[];
  function turnPage(page       ) {
    tab=page;detail=-1;pressed='';
    if(page===4 && store) seenNotes=readNotes(store);
  }
  function open(page=1){turnPage(page);profile.readFile();}
  function layout(h       ){
    const top=h*.06,height=h*.88;
    const tabsY=top+height*.145,body=tabsY+54;
    const close={x:103,y:top+height-59,w:184,h:40}, bottom=close.y-15;
    const rows=fileRows(body+4,bottom,staff.length);
    const listed=hasTicket(data)?issues:issues.filter(i=>i.city==='qingwan');
    const issueRows=fileRows(body+4,bottom,listed.length);
    let left=21;
    const indexTabs=tabs.map(title=>{
      const r={x:left,y:tabsY,w:title.length*14+9,h:42};
      left+=r.w+2;return r;
    });
    const rowHeight=(bottom-body-38)/Math.ceil(noteIds.length/2);
    const cardHeight=Math.min(78,rowHeight-5);
    const notes=noteIds.map((_,i)=>({x:32+(i%2)*172,y:body+38+(Math.floor(i/2)+.5)*rowHeight-cardHeight/2,w:154,h:cardHeight}));
    return {top,height,body,bottom,rows,tabs:indexTabs,notes,
      close,issueRows,editions:issueRows.slice(0,data.archive.length),
      replay:{x:78,y:bottom-47,w:234,h:39}};
  }
  function action(p      ,h       ){
    const u=layout(h);
    if(contains(u.close,p)) return 'close';
    const i=u.tabs.findIndex(r=>contains(r,p)); if(i>=0) return 'tab'+i;
    if(tab===3){
      if(detail>=0 && officeStory(detail) && contains(u.replay,p)) return 'replay';
      if(detail<0){const n=u.editions.findIndex(r=>contains(r,p));if(n>=0)return 'issue'+n;}
    }
    if(tab===4 && detail<0){
      const n=u.notes.findIndex(r=>contains(r,p));
      if(n>=0 && seenNotes.includes(noteIds[n]))return 'note'+n;
    }
    return '';
  }
  function input(kind       ,p      ,h       ) {
    if(kind==='cancel'){pressed='';return;}
    if(kind==='down'){pressed=action(p,h);return;}
    if(kind!=='up' || !pressed || pressed!==action(p,h))return;
    const key=pressed;pressed='';
    if(key==='close'){if(detail>=0){detail=-1;return;}tab=-1;profile.closeIntro();}
    if(key.startsWith('tab'))turnPage(Number(key.slice(3)));
    if(key.startsWith('issue'))detail=Number(key.slice(5));
    if(key.startsWith('note'))detail=Number(key.slice(4));
    if(key==='replay'){const id=officeStory(detail);if(id)replay(id);}
  }
  function draw(c                         ,h       ,p         ){
    const u=layout(h),y=u.body,current=profile.current(),issue=issues[current];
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
      const assignment=task();
      if(complete){
        writing(c,'采风游记 · 已刊登 '+data.archive.length+' 期',38,y+24,23);
        art(c,p,'ferry-cover',{x:48,y:y+59,w:132,h:space-140});
        const step=(space-145)/issues.length;
        issues.forEach((edition,i)=>{
          const at=y+73+step*i;
          writing(c,edition.section,209,at,19);
          writing(c,'阅读 '+(edition.readers/10000).toFixed(1)+' 万',209,at+27,16,soft);
        });
        writing(c,'刊物已收进往期档案。',195,u.bottom-25,20,wine,'center');
      } else if(!assignment.available){
        writing(c,issueLabel(current),37,y+25,21);
        writing(c,issue.title,37,y+65,22);
        writing(c,'回到书桌，点旅行箱去苏州采风。',37,y+110,17);
      } else {
        writing(c,issue.title,37,y+18,22);
        writing(c,'第 '+issue.number+' 期',352,y+18,15,soft,'right');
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
        writing(c,data.job==='senior-editor'?'晋升为资深编辑':data.job==='intern-editor'?'早市篇刊登后，转正为助理编辑。':data.job==='editor'?issueLabel(current):'转为编辑 · 晴湾游记 '+data.archive.length+'/4 期',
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
      u.issueRows.forEach((r,i)=>{
        const edition=data.archive[i],at=r.y+r.h/2;
        art(c,p,'file-paper',r,true);
        if(edition){
          if(issues[i].cover)art(c,p,issues[i].cover ,{x:r.x+10,y:r.y+5,w:100,h:r.h-10});
          else spread(c,p,i,edition,{x:r.x+10,y:r.y+4,w:100,h:r.h-8});
        } else{
          c.save();c.globalAlpha=.58;
          art(c,p,'magazine-spread',{x:r.x+12,y:r.y+6,w:96,h:r.h-12});c.restore();
        }
        writing(c,issues[i].section+' · 第 '+issues[i].number+' 期',151,at-13,17);
        writing(c,edition?'阅读 '+(issues[i].readers/10000).toFixed(1)+' 万   ›':'待刊登',151,at+16,15,soft);
      });
    }
    if(tab===3 && detail>=0){
      const edition=issues[detail];
      writing(c,edition.section+' · 刊物留存',37,y+18,22);
      const mailH=mailHeight(edition.letters,324),top=y+40;
      const pageH=Math.min(198,u.replay.y-top-mailH-13),free=u.replay.y-top-pageH-mailH;
      const pageY=top+free*.28;
      spread(c,p,detail,data.archive[detail],{x:34,y:pageY,w:322,h:pageH});
      readerMail(c,p,{x:33,y:pageY+pageH+free*.34,w:324,h:mailH},edition.letters,
        '读者来信 · 阅读 '+(edition.readers/10000).toFixed(1)+' 万');
      if(officeStory(detail))paper(c,u.replay,'重看本期编辑部漫画  ›');
    }
    if(tab===4){
      writing(c,'阿沅的字条',36,y+15,20);
      if(detail<0){
        writing(c,(seenNotes.length?'轻点重读 · ':'已收 ')+seenNotes.length+' / '+noteIds.length,355,y+15,14,soft,'right');
        u.notes.forEach((r,i)=>{
          if(seenNotes.includes(noteIds[i])){
            aruanNote(c,p,noteText[noteIds[i]],r);
            tape(c,r.x+r.w*.26,r.y+2,31,-.09);
          } else emptyNote(c,r);
        });
      }else{
        const r={x:37,y:y+38+(space-38-160)/2,w:316,h:160};
        aruanNote(c,p,noteText[noteIds[detail]],r);tape(c,r.x+r.w*.26,r.y+2,43,-.09);
      }
    }
    paper(c,u.close,detail>=0?(tab===4?'返回字条页':'返回目录'):!data.introClosed?'合上档案 · 去早市':'合上档案');
  }
  return {open,draw,input,layout,get tab(){return tab;},get detail(){return detail;}};
}
