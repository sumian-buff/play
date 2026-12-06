                                                

                                           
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
  // Keep closing punctuation with the preceding character, including successive marks.
  for (const group of value.match(/\n|[^\n][\p{Pe}\p{Pf}，。！？、；：…％,.!?;:%]*/gu) ?? []) {
    if (group==='\n' || line && c.measureText(line+group).width>width) { out.push(line); line=''; }
    if (group!=='\n') line+=group;
  }
  if (line) out.push(line);
  return out;
}
// A short exposed strip of washi holds the paper against the surface.
export function tape(c    ,x       ,y       ,width       ,angle       ) {
  c.save();c.translate(x,y);c.rotate(angle);
  c.beginPath();c.moveTo(-width/2,-3.8);c.lineTo(width/2,-4);
  c.lineTo(width/2-1,0);c.lineTo(width/2,4);c.lineTo(-width/2,3.6);c.lineTo(-width/2+1,0);c.closePath();
  c.fillStyle='rgba(212,168,100,.63)';c.fill();
  c.strokeStyle='rgba(255,235,183,.52)';c.lineWidth=.8;
  for(let i=-width/2+3;i<width/2-3;i+=4){
    c.beginPath();c.moveTo(i,2.6);c.lineTo(i+2,-2.6);c.stroke();
  }
  c.restore();
}
export function paper(c    ,r     ,title       ) {
  c.save();c.translate(r.x+r.w/2,r.y+r.h/2);c.rotate(-.025);
  const x=-r.w/2,y=-r.h/2;
  c.beginPath();c.moveTo(x+2,y+1);
  for(let i=9;i<r.w;i+=9)c.lineTo(x+i,y+Math.sin(i*1.83)*1.1);
  c.lineTo(-x-1,y+1);c.lineTo(-x-2,-1);c.lineTo(-x,-y-1);
  for(let i=6;i<r.w;i+=8)c.lineTo(-x-i,-y+Math.sin(i*1.7)*1.35);
  c.lineTo(x,-y-2);c.lineTo(x+1,-2);c.closePath();
  c.shadowColor='rgba(90,54,22,.23)';c.shadowBlur=3;c.shadowOffsetY=1.8;
  c.fillStyle='#f1ddb4';c.fill();c.shadowColor='transparent';
  c.strokeStyle='rgba(173,132,83,.43)';c.lineWidth=.7;c.stroke();
  c.strokeStyle='rgba(158,115,66,.16)';
  for(let i=0;i<Math.ceil(r.w/7);i++){
    const fx=x+4+(i*43)%(r.w-10),fy=y+3+(i*13)%(r.h-6);
    c.beginPath();c.moveTo(fx,fy);c.lineTo(fx+2+(i%4),fy-.7);c.stroke();
  }
  tape(c,-r.w*.20,y+1,Math.min(35,r.w*.29),-.09);
  label(c,title,0,1,14,'#523d2d','center',true);c.restore();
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
