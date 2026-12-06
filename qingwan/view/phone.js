import { label, lines, panel } from './story-art.js';
                                          
                                                       

const dark='#233436', teal='#326961', gold='#ebcc8f';
function words(c    ,value       ,x       ,y       ,w       ,size       ,color=dark) {
  const rows=lines(c,value,w,size);
  rows.forEach((row,i) => label(c,row,x,y+i*(size+6),size,color));
  return rows.length*(size+6);
}
function video(c    ,p      ,elapsed       ) {
  panel(c,0,0,244,320,12,'#27323c');
  // A lit stage and book stand behind the scrolling audience comments.
  c.fillStyle='#514556'; c.fillRect(0,86,244,114);
  c.fillStyle='#94715d'; c.fillRect(68,120,109,88);
  panel(c,92,100,50,58,3,'#d6b486'); c.fillStyle='#8a6b58'; c.fillRect(98,109,3,40);
  label(c,p.title,13,29,18,gold); label(c,p.author,14,232,13,gold);
  words(c,p.headline,14,259,214,16,'#fff0db');
  if (p.quote) {
    const rows=lines(c,p.quote,210,15), top=306-rows.length*21-34;
    panel(c,7,top,230,320-top,5,'#283334');
    label(c,p.author,17,top+18,13,gold);
    words(c,p.quote,17,top+45,210,15,'#fff0db');
  }
  p.comments.forEach((text,i) => {
    const x=244-((elapsed*.057+80+i*117)%(244+c.measureText(text).width+30));
    label(c,text,x,63+i%3*31,14,'#fff7ef');
  });
}
export function drawPhone(c    ,p      ,elapsed       ,midY       ) {
  c.save(); c.translate(73,midY-160);
  panel(c,-9,-12,262,345,24,'#10191b'); panel(c,-5,-8,254,337,20,'#657270');
  panel(c,-2,-5,248,331,18,'#141e22');
  c.save(); c.beginPath(); c.rect(0,0,244,320); c.clip();
  panel(c,0,0,244,320,12,p.page==='lock'?'#314d53':'#eee9dc');
  if (p.page==='lock') {
    if (p.missed) label(c,p.missed,14,29,18,'#fff1cb');
    label(c,p.time,122,103,48,'#fff2d4','center');
    p.notices.forEach((n,i) => {
      panel(c,10,157+i*53,224,49,7,'#e1dfcd'); words(c,n,19,174+i*53,205,15);
    });
  } else if (p.page==='trends') {
    panel(c,0,0,244,58,1,'#883e34'); label(c,p.title,15,30,22,'#fff0d6');
    label(c,'热搜',16,83,16,'#9c432e'); label(c,'01',17,119,19,'#9c432e');
    const h=words(c,p.headline,49,120,178,17);
    c.fillStyle='#cfc4ae'; c.fillRect(14,138+h,216,1);
    label(c,p.author,17,166+h,15,teal); words(c,p.body,17,197+h,210,17);
  } else if (p.page==='chat') {
    label(c,p.title,122,36,18,dark,'center'); c.fillStyle='#cfccba'; c.fillRect(0,61,244,1);
    const rows=lines(c,p.text,153,17), height=rows.length*23+18;
    panel(c,56,91,174,height,8,'#b7d8bd'); words(c,p.text,65,112,153,17);
    if (elapsed>=p.delay) {
      panel(c,30,98,20,20,10,'#b43832'); label(c,'!',40,109,16,'#fff6e5','center');
      words(c,p.rejected,24,117+height,200,14,'#973830');
    }
  } else if (p.page==='feed') {
    label(c,p.title,16,31,20,teal);
    c.save(); c.beginPath(); c.rect(0,60,244,252); c.clip();
    const progress=Math.min(p.messages.length-1,elapsed/p.interval);
    p.messages.forEach((message,i) => {
      const y=240+(i-progress)*65;
      if (y>285 || y<5) return;
      panel(c,11,y,222,53,7,'#d8ded3'); words(c,message,23,y+24,198,16);
    }); c.restore();
  } else if (p.page==='video') video(c,p,elapsed);
  else {
    if (p.underlay) video(c,p.underlay,elapsed);
    const y=p.underlay ? 14 : 81, rows=lines(c,p.text,195,18);
    panel(c,9,y,226,69+rows.length*24,9,'#e2e4d6'); label(c,p.sender,22,y+24,15,teal);
    words(c,p.text,22,y+55,195,18);
  }
  c.restore();
  panel(c,98,-8,49,4,2,'#283132');
  panel(c,99,316,46,3,2,'#838984'); c.restore();
}
