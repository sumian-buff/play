                                                 
import { drawPhone } from './phone.js';
import { label, lines, panel, paper, skipRect } from './story-art.js';
                                          
export function drawStory(c    ,h       ,player       ,picture                   ) {
  const {story,index,elapsed}=player, s=story.shots[index];
  const image=picture                              ;
  c.fillStyle='#19292c'; c.fillRect(0,0,390,h);
  c.save(); c.translate(195,h/2);
  if (s.camera) {
    const k=Math.min(1,elapsed/s.camera.ms), p=s.camera.from.map((v,i) => v+(s.camera .to[i]-v)*k);
    c.translate(p[0],p[1]); c.scale(p[2],p[2]);
  }
  if (image) {
    const k=Math.max(390/image.width,h/image.height); c.drawImage(image,-image.width*k/2,-image.height*k/2,image.width*k,image.height*k);
  } else {
    panel(c,-174,-h*.36,348,h*.66,2,'#243538');
    c.strokeStyle='#566160'; c.lineWidth=1; c.strokeRect(-160,-h*.34,320,h*.62);
    if (!s.phone) {
      const scene=lines(c,s.scene,275,20,true);
      scene.forEach((line,i) => label(c,line,0,(i-(scene.length-1)/2)*32-20,20,'#e1d9c2','center',true));
    }
  }
  c.restore();
  if (s.tint) {
    c.save(); c.globalAlpha=s.tint.from+(s.tint.to-s.tint.from)*Math.min(1,elapsed/s.tint.ms);
    c.fillStyle=s.tint.color; c.fillRect(0,0,390,h); c.restore();
  }
  label(c,'镜 '+String(index+1).padStart(2,'0')+' / '+String(story.shots.length).padStart(2,'0'),18,35,15,'#e4d5b3');
  if (s.phone) {
    if (!image) lines(c,s.scene,332,14).forEach((row,i) => label(c,row,195,82+i*21,14,'#e1d9c2','center'));
    drawPhone(c,s.phone,elapsed,h*.48);
  }
  if (s.caption) {
    const rows=lines(c,s.caption.text,322,18,true), base=h-56-rows.length*26;
    if (s.caption.speaker) label(c,s.caption.speaker,30,base-25,14,'#e7c78d');
    rows.forEach((row,i) => label(c,row,30,base+i*26,18,'#fff0d4','left',true));
  }
  label(c,s.hold==='tap'?'轻点继续  ›':'轻点翻页  ›',366,h-27,12,'#d1c9b8','right');
  paper(c,skipRect,'跳过 ›');
}
