                                                     

import { label, paper } from './story-art.js';

export function caseRect(height       ) { return {x:27,y:height*.5-112,w:336,h:235}; }
export function ticketText(state        ) {
  switch (state.phase) {
    case 'station': return '轻点开箱';
    case 'loading': return '正在打开…';
    case 'retry': return '重新进城';
    case 'city': return state.city.stop;
  }
}
export function draw(c                         ,height       ,state        ,base                   ,lid                   ) {
  const wall=c.createLinearGradient(0,0,390,height*.64);
  wall.addColorStop(0,'#5b6252'); wall.addColorStop(1,'#2c423d');
  c.fillStyle=wall; c.fillRect(0,0,390,height);
  const seam=height*.30, table=c.createLinearGradient(0,seam,320,height);
  table.addColorStop(0,'#aa825f'); table.addColorStop(.55,'#795541'); table.addColorStop(1,'#523c31');
  c.fillStyle=table; c.fillRect(0,seam,390,height-seam);
  c.strokeStyle='#624838'; c.lineWidth=1;
  for (let y=seam+5;y<height;y+=57) {
    c.beginPath(); c.moveTo(0,y); c.lineTo(390,y-13); c.stroke();
  }
  const r=caseRect(height), {x,y,w,h}=r;
  c.save();
  c.translate(195,y+h/2); c.rotate(-.045);
  if (base && lid) {
    c.shadowColor='rgba(29,22,17,.63)'; c.shadowBlur=22; c.shadowOffsetX=6; c.shadowOffsetY=14;
    c.drawImage(base,-w/2+1,-h/2+14,w,h-4);
    c.shadowColor='transparent';
    c.drawImage(lid,-w/2,-h/2,w,h);
  }
  c.shadowColor='#3c241b'; c.shadowOffsetY=2; c.shadowBlur=5;
  label(c,'旅行箱里的故事',0,-5,26,'#fff2d1','center',true);
  c.restore();
  paper(c,{x:128,y:y+h*.72,w:134,h:36},ticketText(state));
  if (state.phase==='retry') label(c,'晴湾还没加载好',195,y+h+42,16,'#fff1ce','center');
}
