                                                     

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
const BIRDS=[
  {speed:.024,phase:.12,y:.138,size:4.6,flap:3.4,drift:.008},
  {speed:.018,phase:.64,y:.166,size:3.5,flap:2.9,drift:.006},
]         ;
const STEAM=[
  {dx:-4,phase:0,period:4.2,amp:3.2,h:.068},
  {dx:1.5,phase:.36,period:3.7,amp:2.6,h:.076},
  {dx:6,phase:.71,period:4.6,amp:2.9,h:.062},
]         ;
const DUST=[
  {x:.18,y:.22,r:1.7,speed:.42,phase:.4,drift:9},
  {x:.31,y:.31,r:1.3,speed:.35,phase:1.7,drift:7},
  {x:.46,y:.26,r:1.9,speed:.29,phase:2.8,drift:11},
  {x:.62,y:.36,r:1.4,speed:.38,phase:4.1,drift:8},
  {x:.25,y:.44,r:1.5,speed:.31,phase:5.2,drift:9},
  {x:.73,y:.29,r:1.2,speed:.44,phase:1.1,drift:6},
  {x:.55,y:.48,r:1.6,speed:.27,phase:3.5,drift:10},
  {x:.38,y:.17,r:1.2,speed:.40,phase:2.2,drift:7},
]         ;

function drawFallback(c                         ,height       ) {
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
}

function drawWindowEffects(c                         ,ox       ,oy       ,dw       ,dh       ,t       ) {
  // Seagulls gliding across the open window sky.
  c.save();
  c.beginPath(); c.rect(ox+dw*.105,oy+dh*.10,dw*.318,dh*.115); c.clip();
  c.strokeStyle='rgba(92,118,142,.72)'; c.lineCap='round'; c.lineWidth=1.35;
  for (const b of BIRDS) {
    const progress=(t*b.speed+b.phase)%1;
    const bx=ox+dw*(.07+progress*.40);
    const by=oy+dh*(b.y+Math.sin(t*1.1+b.phase*6)*b.drift);
    const wing=Math.sin(t*b.flap+b.phase*10)*b.size*.48;
    c.beginPath();
    c.moveTo(bx-b.size,by-wing*.5);
    c.quadraticCurveTo(bx-b.size*.45,by-b.size*.55+wing,bx,by);
    c.quadraticCurveTo(bx+b.size*.45,by-b.size*.55+wing,bx+b.size,by-wing*.5);
    c.stroke();
  }
  c.restore();

  // Soft afternoon sunbeams gently breathing across the window and wooden table.
  const sway=Math.sin(t*.48)*4;
  const glow=.055+Math.sin(t*.62)*.022;
  c.save();
  c.fillStyle=`rgba(255,236,184,${glow.toFixed(3)})`;
  c.beginPath();
  c.moveTo(ox+dw*.11,oy+dh*.18);
  c.lineTo(ox+dw*.42,oy+dh*.16);
  c.lineTo(ox+dw*.76+sway,oy+dh*.56);
  c.lineTo(ox+dw*.12+sway*.6,oy+dh*.52);
  c.closePath();
  c.fill();
  c.fillStyle=`rgba(255,244,208,${(glow*.75).toFixed(3)})`;
  c.beginPath();
  c.ellipse(ox+dw*.35+sway*.8,oy+dh*.445,dw*.20,dh*.042,.18,0,Math.PI*2);
  c.fill();
  c.restore();

  // Gentle tea steam curling upward from the porcelain cup.
  const cupX=ox+dw*.842, cupY=oy+dh*.645;
  c.save();
  c.lineCap='round';
  for (const s of STEAM) {
    const p=(t/s.period+s.phase)%1;
    const alpha=Math.sin(p*Math.PI)*.34;
    if (alpha<.01) continue;
    const rise=dh*s.h*p;
    const x0=cupX+s.dx+Math.sin(t*1.2+s.phase*8)*1.4;
    const y0=cupY-rise*.28;
    const y2=cupY-rise-10;
    const bend=Math.sin(p*Math.PI*2+s.phase*6)*s.amp;
    c.strokeStyle=`rgba(255,250,240,${alpha.toFixed(3)})`;
    c.lineWidth=1.6-p*.6;
    c.beginPath();
    c.moveTo(x0,y0);
    c.quadraticCurveTo(x0+bend,(y0+y2)/2,x0-bend*.6,y2);
    c.stroke();
  }
  c.restore();
}

function drawDust(c                         ,height       ,t       ) {
  c.save();
  for (const d of DUST) {
    const px=d.x*390+Math.sin(t*d.speed+d.phase)*d.drift;
    const py=d.y*height+Math.cos(t*d.speed*.8+d.phase)*7;
    const alpha=.14+(.5+.5*Math.sin(t*d.speed*2.1+d.phase*2))*.24;
    c.fillStyle=`rgba(255,246,216,${alpha.toFixed(3)})`;
    c.beginPath(); c.arc(px,py,d.r,0,Math.PI*2); c.fill();
  }
  c.restore();
}

export function draw(
  c                         ,
  height       ,
  state        ,
  base                   ,
  lid                   ,
  bg                   ,
  time=0,
) {
  const t=time*.001;
  const img=bg                              ;
  const iw=img?.width ?? 0, ih=img?.height ?? 0;
  if (img && iw>0 && ih>0) {
    const k=Math.max(390/iw,height/ih), dw=iw*k, dh=ih*k;
    const ox=(390-dw)/2, oy=(height-dh)/2;
    c.drawImage(img,ox,oy,dw,dh);
    drawWindowEffects(c,ox,oy,dw,dh,t);
  } else {
    drawFallback(c,height);
  }
  const r=caseRect(height), {y,w,h}=r;
  c.save();
  c.translate(195,y+h/2); c.rotate(-.045);
  if (base && lid) {
    c.shadowColor='rgba(38,22,12,.56)'; c.shadowBlur=24; c.shadowOffsetX=8; c.shadowOffsetY=15;
    c.drawImage(base,-w/2+1,-h/2+14,w,h-4);
    c.shadowColor='transparent';
    c.drawImage(lid,-w/2,-h/2,w,h);
  }
  // Subtle warm dark halo + crisp stroke so the book title stands out against the richer scene.
  c.save();
  c.scale(1,.24);
  const halo=c.createRadialGradient(0,-18,14,0,-18,128);
  halo.addColorStop(0,'rgba(44,22,12,.38)');
  halo.addColorStop(1,'rgba(44,22,12,0)');
  c.fillStyle=halo;
  c.fillRect(-130,-150,260,260);
  c.restore();
  c.font='600 26px KaiTi,STKaiti,serif';
  c.textAlign='center'; c.textBaseline='middle';
  c.lineJoin='round'; c.lineWidth=3.8; c.strokeStyle='rgba(54,28,16,.86)';
  c.shadowColor='rgba(36,18,10,.72)'; c.shadowOffsetY=2; c.shadowBlur=6;
  c.strokeText('旅行箱里的故事',0,-5);
  c.shadowColor='transparent';
  label(c,'旅行箱里的故事',0,-5,26,'#fff4d6','center',true);
  c.restore();
  paper(c,{x:128,y:y+h*.72,w:134,h:36},ticketText(state));
  if (state.phase==='retry') {
    c.save();
    c.shadowColor='rgba(42,24,14,.85)'; c.shadowOffsetY=1; c.shadowBlur=5;
    c.font='500 16px sans-serif'; c.textAlign='center'; c.textBaseline='middle';
    c.lineJoin='round'; c.lineWidth=3; c.strokeStyle='rgba(54,30,18,.82)';
    c.strokeText('晴湾还没加载好',195,y+h+42);
    c.shadowColor='transparent';
    label(c,'晴湾还没加载好',195,y+h+42,16,'#fff1ce','center');
    c.restore();
  }
  drawDust(c,height,t);
}
