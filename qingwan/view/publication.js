import { issueLabel } from '../travel/routes.js';
import { furnishingLine } from '../core/room.js';
import { issues, ranks, rankName, badgeArt } from '../core/editorial.js';
                                                    
                                                         
import { label, panel, paper } from './story-art.js';
import { clamp } from './packing-layout.js';
                                                

export function art(c                         ,p         ,id       ,r     ,stretch=false) {
  const image=p[id]                    ;
  if(!image) return;
  if(stretch){c.drawImage(image,r.x,r.y,r.w,r.h);return;}
  const k=Math.min(r.w/image.width,r.h/image.height),w=image.width*k,h=image.height*k;
  c.drawImage(image,r.x+(r.w-w)/2,r.y+(r.h-h)/2,w,h);
}
export function mailEnvelope(c                         ,r     ) {
  c.save();c.translate(r.x,r.y);c.scale(r.w/80,r.h/45);
  panel(c,1,2,78,42,2,'rgba(111,68,33,.23)');panel(c,0,0,78,42,2,'#dfb887');
  c.strokeStyle='#aa7d51';c.lineWidth=1.2;
  c.beginPath();c.moveTo(1,41);c.lineTo(31,19);c.moveTo(77,41);c.lineTo(48,19);c.stroke();
  c.beginPath();c.moveTo(1,1);c.lineTo(77,1);c.quadraticCurveTo(50,20,39,25);c.closePath();
  c.fillStyle='#efd2a0';c.fill();c.stroke();
  c.beginPath();c.ellipse(39,25,5,4,-.18,0,Math.PI*2);c.fillStyle='#a54b3d';c.fill();
  c.restore();
}
export function writtenSheet(c                         ,p         ,r     ,souvenir       ,progress       ) {
  art(c,p,'room-manuscript-paper',r,true);
  art(c,p,souvenir,{x:r.x+r.w*.07,y:r.y+r.h*.30,w:r.w*.32,h:r.h*.51});
  let x=r.x+r.w*.42,y=r.y+r.h*.44;
  c.strokeStyle='#795738';c.lineWidth=Math.max(.85,r.w*.009);
  for(let row=0;row<3;row++){
    const length=clamp(progress*3-row,0,1)*r.w*(row===2?.31:.43);
    if(!length)break;
    x=r.x+r.w*.42;y=r.y+r.h*(.44+row*.105);
    c.beginPath();c.moveTo(x,y);
    for(let n=1;n<=length;n+=1.5)c.lineTo(x+n,y+Math.sin(n*1.4+row)*r.h*.017);
    c.stroke();x+=length;
  }
  return {x,y};
}
function letterLines(letters         ,width       ){
  const space=width-24;
  return letters.flatMap(letter=>{
    const quote='「'+letter+'」';
    if([...quote].length*15<=space)return [quote];
    const rows         =[];
    let row='';
    // Keep an opening quote with the next character and closing marks with the previous one.
    for(const group of quote.match(/[「『（《【]*.[\p{Pe}\p{Pf}，。！？、；：…]*/gu) ?? []){
      if(row && [...row+group].length*16>space){rows.push(row);row='';}
      row+=group;
    }
    return [...rows,row];
  });
}
export const mailHeight=(letters         ,width       )=>40+letterLines(letters,width).length*24;
export function readerMail(c                         ,p         ,r     ,letters         ,title       ) {
  art(c,p,'reader-postcard',r,true);
  label(c,title,r.x+18,r.y+17,15,'#824a36','left',true);
  letterLines(letters,r.w).forEach((line,i)=>{
    const size=Math.min(16,(r.w-24)/[...line].length);
    label(c,line,r.x+12,r.y+41+i*22,size,'#4f3828','left',true);
  });
}
// Allow dismissal after the final readership has been printed.
export const printContinueMs=1600;
export function spread(c                         ,p         ,index       ,edition        ,r     ) {
  c.save();c.translate(r.x,r.y);c.scale(r.w/340,r.h/210);
  art(c,p,'magazine-spread',{x:0,y:0,w:340,h:210},true);
  label(c,issueLabel(index),46,39,11,'#69442f','left',true);
  label(c,issues[index].title,39,61,15,'#523a2a','left',true);
  const solo=!edition.photos.length;
  const print=(key       )=>p[issues[index].city+'/'+key]?issues[index].city+'/'+key:key;
  if(issues[index].archivePhoto){
    edition.photos.forEach((id,i)=>{
      const x=i===0?39:190;
      art(c,p,print(id),{x,y:67,w:110,h:88});
      label(c,i===0?'三十年前':'今天',x+55,169,15,'#654735','center',true);
    });
    c.restore();return;
  }
  art(c,p,print(edition.souvenir),{x:35,y:72,w:116,h:98});
  // Small printed lines occupy the same text column in each issue.
  c.strokeStyle='rgba(131,97,57,.27)';c.lineWidth=.85;
  const count=solo?10:2;
  for(let i=0;i<count;i++){
    const y=(solo?63:145)+i*6;
    c.beginPath();c.moveTo(190,y);c.lineTo(190+(i%4===3?54:88-i%3*8),y);c.stroke();
  }
  edition.photos.forEach((id,i)=>{
    const cols=edition.photos.length>1?2:1,rows=Math.ceil(edition.photos.length/cols),w=124/cols,h=107/rows;
    c.save();c.translate(180+i%cols*w,36+Math.floor(i/cols)*h);c.rotate(i%2?.028:-.028);
    art(c,p,print(id),{x:2,y:3,w:w-5,h:h-6});c.restore();
  });
  label(c,'采写  许知意',276,169,11,'#634b39','right',true);c.restore();
}
export const printMs=3100;
export const promotionBeats=[0,720,1490,2770,4010,5550];
export function promotionBeat(age       ) {
  return Math.max(0,promotionBeats.slice(0,-1).filter(start=>start<=age).length-1);
}
const ease=(value       )=>1-(1-clamp(value,0,1))**3;
// Coordinates follow the painted treads, brass hangers and arch at 370 × 278.
const landings=[
  {x:148,y:240,w:166,h:31,pins:[86,208],tread:201},
  {x:188,y:167,w:146,h:28,pins:[135,241],tread:134},
  {x:235,y:105,w:128,h:26,pins:[186,284],tread:75}
];
const stairPaths=[
  [[39,200],[73,194],[78,143],[87,134],[152,131]],
  [[152,131],[160,126],[161,85],[177,76],[221,73]]
];
function star(c                         ,x       ,y       ,r       ,angle       ,color       ) {
  c.save();c.translate(x,y);c.rotate(angle);c.beginPath();
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4,size=i%2?r*.2:r;
    if(!i)c.moveTo(size,0);else c.lineTo(Math.cos(a)*size,Math.sin(a)*size);
  }
  c.closePath();c.fillStyle=color;c.fill();c.restore();
}
function glow(c                         ,x       ,y       ,r       ,intensity       ) {
  const halo=c.createRadialGradient(x,y,0,x,y,r);
  halo.addColorStop(0,'rgba(255,239,177,'+intensity+')');
  halo.addColorStop(.35,'rgba(255,192,83,'+intensity*.62+')');
  halo.addColorStop(1,'rgba(252,161,57,0)');
  c.fillStyle=halo;c.fillRect(x-r,y-r,r*2,r*2);
}
function goldDust(c                         ,x       ,y       ,age       ) {
  glow(c,x,y,259,.68);
  for(let i=0;i<26;i++){
    const a=i*2.4+age/26000,dist=48+(i*29)%178,twinkle=(1+Math.sin(age/240+i*1.73))*.5;
    const px=x+Math.cos(a)*dist,py=y+Math.sin(a)*dist;
    c.save();c.globalAlpha=.14+.73*twinkle;
    if(i%4===0)glow(c,px,py,10+twinkle*8,.68);
    star(c,px,py,1.8+twinkle*(i%4===0?7:2.4),a*.12,'#fff0b1');c.restore();
  }
}
function traceClimb(c                         ,points           ,fraction       ) {
  const lengths=points.slice(1).map(([x,y],i)=>Math.hypot(x-points[i][0],y-points[i][1]));
  let remaining=fraction*lengths.reduce((sum,n)=>sum+n,0);
  let [x,y]=points[0];
  c.beginPath();c.moveTo(x,y);
  for(const [i,length] of lengths.entries()){
    const t=Math.min(1,remaining/length);
    x=points[i][0]+(points[i+1][0]-points[i][0])*t;
    y=points[i][1]+(points[i+1][1]-points[i][1])*t;
    c.lineTo(x,y);
    if(remaining<=length)break;
    remaining-=length;
  }
  return {x,y};
}
function promotionStairs(c                         ,p         ,cy       ,level       ,elapsed       ){
  const climb=clamp((elapsed-125)/665,0,1),travel=climb*climb*(3-2*climb);
  const burst=clamp((elapsed-790)/450,0,1),flash=Math.sin(burst*Math.PI);
  // The illustration has three brass plaques. Move the rank window up for the senior promotion.
  const step=Math.min(level,landings.length-1),firstRank=level-step;
  const sign=landings[step];
  c.save();c.translate(10,cy-132+(1-ease(elapsed/300))*72);
  art(c,p,'promotion-stairs',{x:0,y:0,w:370,h:278},true);
  // Hang the copper lock inside the distant arch.
  c.strokeStyle='#ad783b';c.lineWidth=1.6;c.beginPath();c.arc(334,23,6,Math.PI,2*Math.PI);c.stroke();
  panel(c,315,23,38,15,4,'#a66d32');panel(c,316,23,36,13,3,'#e2b670');
  label(c,ranks.at(-1) .name,334,30,12,'#64401f','center',true);
  const orb=traceClimb(c,stairPaths[step-1],travel);
  c.lineCap='round';c.strokeStyle='rgba(244,181,68,.48)';c.lineWidth=7;c.stroke();
  c.strokeStyle='#ffe296';c.lineWidth=2.6;c.stroke();
  // The sweep is clipped to the wood face, with a second glint on its top edge.
  const sweep=clamp((elapsed-410)/580,0,1);
  if(sweep>0 && sweep<1){
    c.save();c.beginPath();c.rect(sign.x-sign.w/2,sign.tread-4,sign.w,sign.y-sign.tread+sign.h/2);c.clip();
    const sx=sign.x+sign.w*(sweep-.5);
    c.translate(sx,sign.tread);c.scale(.55,1.3);glow(c,0,20,64,.92);c.restore();
    glow(c,sx,sign.tread,15,.85);
  }
  for(const [i,plaque] of landings.entries()){
    if(i===step && climb===1){
      c.save();c.translate(plaque.x,plaque.y);c.scale(1,.22);glow(c,0,0,plaque.w*.54,.55+flash*.42);c.restore();
    }
    label(c,ranks[firstRank+i].name,plaque.x,plaque.y,i===step?19:17,i===step && climb===1?'#713216':'#4d311f','center',true);
  }
  for(const [i,x] of sign.pins.entries()){
    const t=clamp((elapsed-550-i*155)/355,0,1),shine=Math.sin(t*Math.PI);
    if(shine>.01){glow(c,x,sign.y-sign.h*.7,17*shine,.83);star(c,x,sign.y-sign.h*.7,11*shine,.14,'#fffae0');}
  }
  glow(c,orb.x,orb.y,20+10*flash,.93);star(c,orb.x,orb.y,7+4*flash,.12,'#fffbe0');
  if(burst>0 && burst<1){
    c.save();c.globalAlpha=1-burst;c.strokeStyle='#ffe6a0';c.lineWidth=2.4;
    c.beginPath();c.ellipse(orb.x,orb.y,5+52*burst,4+31*burst,0,0,Math.PI*2);c.stroke();
    for(let i=0;i<22;i++){
      const a=i*2.4,dist=(18+i%5*9)*burst;
      star(c,orb.x+Math.cos(a)*dist,orb.y+Math.sin(a)*dist,1+i%4+2*(1-burst),a,'#fff2b0');
    }
    c.restore();
  }
  c.restore();
  label(c,ranks[level-1].name+'  荣升  '+ranks[level].name,195,cy+175,21,'#ffdfa1','center',true);
}
function confetti(c                         ,h       ,t       ){
  const colors=['#e9b54b','#fff0b4','#e9a089','#f5dfb7','#fff3b0'];
  for(let i=0;i<91;i++){
    const depth=.52+(i*17%13)/13,phase=t/520+i*1.43;
    const x=((i*83+28*Math.sin(phase*.7)+420)%420)-15,y=((i*67+t*(.058+depth*.062))%(h+85))-34;
    const kind=i%5,size=(3+i%4)*depth;
    c.save();c.globalAlpha=.48+depth*.32;c.translate(x,y);c.rotate(phase*(i%2?1:-1));
    c.scale(.22+.78*Math.abs(Math.cos(phase)),1);c.fillStyle=colors[kind];
    if(kind===4)star(c,0,0,size,0,colors[kind]);
    else if(kind>=2){
      c.beginPath();c.moveTo(0,-size);c.bezierCurveTo(size*1.2,-size*.45,size*.82,size*.64,0,size);
      c.quadraticCurveTo(-size*.84,size*.18,0,-size);c.fill();
    }else{
      c.beginPath();c.moveTo(-size*.46,-size);c.lineTo(size*.62,-size*.69);c.lineTo(size*.38,size);c.lineTo(-size*.52,size*.74);c.closePath();c.fill();
      c.strokeStyle='#fbe9a2';c.lineWidth=.7;c.beginPath();c.moveTo(-size*.46,-size);c.lineTo(size*.38,size);c.stroke();
    }
    c.restore();
  }
}
export function settlement(c                         ,h       ,p         ,index       ,edition        ,age       ,promote        ) {
  const issue=issues[index],cy=h*.47,beat=promote?promotionBeat(age):0;
  c.fillStyle=promote?'rgba(74,39,19,.92)':'rgba(57,39,26,.87)';c.fillRect(0,0,390,h);
  if(promote)goldDust(c,195,cy,age);
  if (!promote || beat<2) {
    const fly=ease(age/660), y=cy-132-(1-fly)*(h*.65);
    c.save();c.translate(195,y+95);c.rotate((fly-1)*.22);
    c.scale(.82+.18*fly,.4+.6*fly);
    spread(c,p,index,edition,{x:-170,y:-105,w:340,h:210});c.restore();
    if(issue.cover) art(c,p,issue.cover,{x:14,y:y-41,w:52,h:75});
    label(c,'晴湾杂志社  ·  新刊送达',195,h*.13,20,'#f7dfaf','center',true);
    const roll=clamp((age-(promote?720:560))/(promote?730:980),0,1);
    const value=Math.round(issue.readers*ease(roll));
    label(c,'阅读 '+(value/10000).toFixed(roll===1?1:2)+' 万',195,cy+126,32,'#ffdb8e','center',true);
    if(!promote && age>1350){
      const y=cy+153,height=mailHeight(issue.letters,326);
      c.save();c.translate(195,y);c.rotate(-.018);
      readerMail(c,p,{x:-163,y:0,w:326,h:height},issue.letters,'读者来信');
      c.restore();
      if(age>=printContinueMs)label(c,'轻点继续',195,Math.min(h-23,y+height+27),15,'#ffe6ba','center',true);
    }
    return;
  }
  const rank=issue.promotion ,level=ranks.findIndex(r=>r.id===rank),previous=ranks[level-1];
  if(beat===3){promotionStairs(c,p,cy,level,age-promotionBeats[3]);return;}
  if(beat===2){
    const t=clamp((age-1490)/960,0,1),flip=Math.cos(Math.PI*t);
    c.save();c.translate(195,cy);c.scale(Math.max(.025,Math.abs(flip)),1+.05*Math.sin(Math.PI*t));
    art(c,p,badgeArt(t<.5?previous.id:rank),{x:-125,y:-122,w:250,h:244});c.restore();
    label(c,'晴湾杂志社  ·  换领新工牌',195,cy+160,18,'#ffe4ad','center',true);
  }else{
    const t=age-promotionBeats[4];
    confetti(c,h,t);
    art(c,p,badgeArt(rank),{x:123,y:cy-174,w:144,h:128});
    art(c,p,'promotion-ribbon',{x:4,y:cy-39,w:382,h:118},true);
    c.save();c.shadowColor='#733018';c.shadowBlur=3;c.shadowOffsetY=1.4;
    label(c,'晋升 · '+rankName(rank),191,cy+3,29,'#ffe39b','center',true);c.restore();
    const size=1+.58*(1-ease(t/250));
    c.save();c.translate(313,cy+48);c.rotate(-.15);c.scale(size,size);
    glow(c,0,0,47,.85);
    art(c,p,'promotion-seal',{x:-45,y:-32,w:90,h:64});c.restore();
    paper(c,{x:67,y:cy+102,w:256,h:36},issue.reward );
    label(c,furnishingLine(rank),195,cy+163,16,'#ffdf9c','center',true);
    label(c,t>=1000?'轻点前往编辑部':'晴湾杂志社 · 人事任命',195,Math.max(cy+195,h*.82),16,'#ffe3ad','center',true);
  }
}
