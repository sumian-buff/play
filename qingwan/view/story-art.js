                                                

                                           
export function panel(c    ,x       ,y       ,w       ,h       ,r       ,color       ) {
  c.beginPath(); c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r);
  c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath(); c.fillStyle=color; c.fill();
}
export function label(c    ,value       ,x       ,y       ,size       ,color       ,align                ='left',serif=false) {
  c.fillStyle=color; c.textAlign=align; c.textBaseline='middle';
  c.font=(serif?'600 ':'500 ')+size+'px '+(serif?'KaiTi,STKaiti,serif':'sans-serif');
  c.fillText(value,x,y);
}
export function lines(c    ,value       ,width       ,size       ,serif=false) {
  c.font=(serif?'600 ':'500 ')+size+'px '+(serif?'KaiTi,STKaiti,serif':'sans-serif');
  const out         =[]; let line='';
  for (const ch of value) {
    if (ch==='\n' || line && c.measureText(line+ch).width>width) { out.push(line); line=''; }
    if (ch!=='\n') line+=ch;
  }
  if (line) out.push(line);
  return out;
}
export function paper(c    ,r     ,title       ) {
  c.save(); c.translate(r.x+r.w/2,r.y+r.h/2); c.rotate(-.045);
  panel(c,-r.w/2,-r.h/2+2,r.w,r.h,3,'#392b28');
  panel(c,-r.w/2,-r.h/2,r.w,r.h,3,'#e8c998');
  c.fillStyle='#957555'; c.fillRect(-r.w/2+4,-r.h/2+5,3,3);
  label(c,title,1,0,14,'#523d2d','center',true); c.restore();
}
export const radioRect={x:252,y:14,w:50,h:43};
export const phoneRect={x:202,y:10,w:48,h:78};
export const skipRect={x:312,y:14,w:67,h:40};
export function radio(c    ,muted        ) {
  const {x,y,w,h}=radioRect;
  c.save(); c.translate(x,y);
  c.strokeStyle='#cfab70'; c.lineWidth=2; c.beginPath(); c.moveTo(10,9); c.lineTo(32,0); c.stroke();
  panel(c,1,8,w-2,h-9,5,'#64452f'); panel(c,4,11,w-8,h-16,3,'#c1a780');
  c.fillStyle='#584b3c';
  for (let i=0;i<4;i++) c.fillRect(8,15+i*4,12,1.5);
  label(c,muted?'静音':'有声',33,24,10,'#392a21','center'); c.restore();
}
export function replayPhone(c    ) {
  const {x,y,w}=phoneRect;
  c.save(); c.translate(x+w/2,y+34); c.rotate(.08);
  panel(c,-18,-27,36,54,5,'#352f2d'); panel(c,-15,-22,30,40,3,'#5b827b');
  label(c,'▷',0,-1,20,'#f7e6b7','center'); c.restore();
  paper(c,{x,y:y+55,w,h:19},'序章');
}
