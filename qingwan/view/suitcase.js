                                                     

import { label, panel, paper } from './story-art.js';

export function caseRect(height       ) { return {x:35,y:height*.49-65,w:320,h:192}; }
export function ticketText(state        ) {
  switch (state.phase) {
    case 'station': return '轻点开箱';
    case 'loading': return '正在打开…';
    case 'retry': return '重新进城';
    case 'city': return state.city.stop;
  }
}
export function draw(c                         ,height       ,state        ) {
  c.fillStyle='#354943'; c.fillRect(0,0,390,height);
  const seam=height*.32;
  c.fillStyle='#88644c'; c.fillRect(0,seam,390,height-seam);
  c.strokeStyle='#795941'; c.lineWidth=2;
  for (let y=seam+5;y<height;y+=57) {
    c.beginPath(); c.moveTo(0,y); c.lineTo(390,y-13); c.stroke();
  }
  const r=caseRect(height), {x,y,w,h}=r;
  panel(c,x+9,y+13,w,h,22,'#5d4436');
  panel(c,153,y-30,84,49,13,'#b49968'); panel(c,163,y-21,64,31,8,'#574e3f');
  panel(c,x,y,w,h,19,'#513c32'); panel(c,x+4,y+4,w-8,h-10,16,'#46716a');
  c.strokeStyle='#bca67d'; c.lineWidth=1; c.setLineDash([3,4]); c.strokeRect(x+13,y+15,w-26,h-31); c.setLineDash([]);
  for (const left of [x+29,x+w-51]) {
    panel(c,left,y+2,22,h-5,5,'#81543c');
    panel(c,left-2,y+h-52,26,28,4,'#c8a469'); panel(c,left+3,y+h-46,16,16,2,'#654734');
  }
  label(c,'旅行箱里的故事',195,y+69,28,'#fff0cc','center',true);
  c.save(); c.translate(195,y+127); c.rotate(.045);
  paper(c,{x:-65,y:-18,w:130,h:36},ticketText(state)); c.restore();
  if (state.phase==='retry') label(c,'晴湾还没加载好',195,y+h+42,16,'#fff1ce','center');
}
