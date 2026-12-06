                                                

                                           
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
export const skipRect={x:312,y:14,w:67,h:40};
export function speakerRect(scale       ) {
  const size = Math.max(44,44/scale);
  return {x:282-size/2,y:Math.max(0,35-size/2),w:size,h:size};
}
export function drawSpeaker(c    ,r     ,muted        ) {
  c.save(); c.translate(r.x+r.w/2,r.y+r.h/2); c.rotate(-.07);
  c.lineCap='round'; c.lineJoin='round';
  c.beginPath(); c.ellipse(0,1,17,16,0,0,Math.PI*2);
  c.fillStyle='#604633'; c.fill();
  c.strokeStyle='#d5af78'; c.lineWidth=1.2; c.stroke();
  c.beginPath(); c.moveTo(-10,-4); c.lineTo(-6,-4); c.lineTo(0,-9);
  c.lineTo(0,9); c.lineTo(-6,4); c.lineTo(-10,4); c.closePath();
  c.fillStyle='#fae2b0'; c.fill();
  if (muted) {
    c.beginPath(); c.moveTo(-10,10); c.lineTo(10,-10);
    c.lineWidth=4.5; c.strokeStyle='#604633'; c.stroke();
    c.lineWidth=2; c.strokeStyle='#fae2b0'; c.stroke();
  } else {
    c.beginPath(); c.moveTo(4,-4); c.quadraticCurveTo(9,0,4,4);
    c.moveTo(8,-7); c.quadraticCurveTo(15,0,8,7);
    c.strokeStyle='#fae2b0'; c.lineWidth=1.6; c.stroke();
  }
  c.restore();
}
