(function(root,make){
  if(typeof module==='object')module.exports=make(require('./content'),require('./rules'),require('./save'),require('./desk'));
  else root.BagDraw=make(root.BagContent,root.BagRules,root.BagSave,root.BagDesk);
})(this,function(C,R,S,Desk){
  'use strict';
  const ink='#4a302b',cream='#fff9ea',muted='#876d58',green='#317b69',gold='#ffcb4d',coral='#ee8264',tau=2*Math.PI;
  const stripTop=923;
  function geometry(L){
    const cell=576/L.w;return {x:87,y:569-cell*L.h/2,cell,w:576,h:cell*L.h};
  }
  function position(L,it,p){
    const g=geometry(L),s=R.shapes[it.type][p.r];
    return {x:g.x+(p.x+s.w/2)*g.cell,y:g.y+(p.y+s.h/2)*g.cell};
  }
  // Only the painter uses this pose. Grabbing and snapping use position() above.
  const packedScale=1.055;
  function packedPose(L,it,p){
    const pos=position(L,it,p),id=Number(it.id.slice(1));
    const copy=L.pieces.filter(o=>o.type===it.type&&Number(o.id.slice(1))<id).length;
    const tilt=C.items[it.type].tilt*(copy%2?-1:1);
    return {x:pos.x+Math.sign(tilt)*(3+id%3),y:pos.y+(id*5%9)-4,angle:p.r*Math.PI/2+tilt*Math.PI/180};
  }
  // Walk the exposed edges once in the unrotated shape, including the cat's inside corner.
  function outlineOf(shape){
    const next=new Map(),has=(x,y)=>shape.cells.some(([u,v])=>u===x&&v===y);
    for(const [x,y] of shape.cells){
      if(!has(x,y-1))next.set([x,y].join(),[x+1,y]);
      if(!has(x+1,y))next.set([x+1,y].join(),[x+1,y+1]);
      if(!has(x,y+1))next.set([x+1,y+1].join(),[x,y+1]);
      if(!has(x-1,y))next.set([x,y+1].join(),[x,y]);
    }
    const vertices=[],first=next.values().next().value;
    let point=first;
    do{vertices.push(point);point=next.get(point.join());}while(point!==first);
    return vertices.filter((_,i)=>{
      const prev=vertices[(i+vertices.length-1)%vertices.length],after=vertices[(i+1)%vertices.length];
      return prev[0]!==after[0]&&prev[1]!==after[1];
    });
  }
  const outlines=Object.fromEntries(Object.entries(R.shapes).map(([type,rotations])=>[type,outlineOf(rotations[0])]));
  function create(ctx,images){
    const c=ctx;
    const pages=Desk.create({c,box,dot,path,polygon,label,star,dashBox,icon,button,ticket,sticker,grad,badge});
    function box(x,y,w,h,r,fill,stroke,lw=2){
      r=Math.min(r,w/2,h/2);c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);
      c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();
      if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke();}
    }
    function dot(x,y,r,fill){c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=fill;c.fill();}
    function path(points,color,width=3,closed=false){
      c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));if(closed)c.closePath();
      c.lineWidth=width;c.strokeStyle=color;c.lineCap='round';c.lineJoin='round';c.stroke();
    }
    function polygon(points,fill){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();}
    function textStyle(size,weight,align){
      c.font=weight+' '+size+'px "PingFang SC","Microsoft YaHei",system-ui,sans-serif';
      c.textAlign=align;c.textBaseline='middle';
    }
    function label(s,x,y,size=25,color=ink,align='left',weight=600,max){
      textStyle(size,weight,align);c.fillStyle=color;
      if(max)c.fillText(String(s),x,y,max);else c.fillText(String(s),x,y);
    }
    function floatingLabel(text,x,y,size,color,opacity){
      c.save();c.globalAlpha*=opacity;textStyle(size,900,'center');
      c.lineJoin='round';c.strokeStyle='#fffdf7';c.lineWidth=7;
      c.shadowColor='rgba(71,42,32,.60)';c.shadowOffsetY=2;c.shadowBlur=3;c.strokeText(text,x,y);
      c.shadowColor='transparent';c.fillStyle=color;c.fillText(text,x,y);c.restore();
    }
    function grad(y,h,colors){const g=c.createLinearGradient(0,y,0,y+h);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g;}
    function star(x,y,r,color,turn=0,points=5){
      const coords=[];for(let i=0;i<points*2;i++){const a=turn-Math.PI/2+i*Math.PI/points,rad=i%2?r*.46:r;coords.push([x+Math.cos(a)*rad,y+Math.sin(a)*rad]);}
      polygon(coords,color);
    }
    function dashBox(x,y,w,h,r,color,dash=[7,8]){c.save();c.setLineDash(dash);box(x,y,w,h,r,null,color,2);c.restore();}
    function icon(type,x,y,size,color=ink){
      c.save();c.translate(x,y);c.scale(size/40,size/40);
      if(type==='bag'){
        box(-10,-19,20,13,5,null,color,3);box(-19,-11,38,28,6,null,color,3);path([[-10,-9],[-10,14]],color,2);path([[10,-9],[10,14]],color,2);
      }else if(type==='book'){
        path([[-17,-15],[-4,-15],[0,-11],[5,-15],[17,-15],[17,13],[4,13],[0,17],[-5,13],[-17,13],[-17,-15]],color,3);path([[0,-10],[0,15]],color,2);
      }else if(type==='sun'){
        c.beginPath();c.arc(0,0,9,0,tau);c.strokeStyle=color;c.lineWidth=3;c.stroke();for(let i=0;i<8;i++){const a=i*tau/8;path([[14*Math.cos(a),14*Math.sin(a)],[20*Math.cos(a),20*Math.sin(a)]],color,3);}
      }else if(type==='gear'){
        for(let i=0;i<8;i++){c.rotate(tau/8);box(-3,-19,6,9,2,color);}dot(0,0,15,color);dot(0,0,6,cream);
      }else if(type==='close'){path([[-10,-10],[10,10]],color,3);path([[10,-10],[-10,10]],color,3);}
      else if(type==='next'){path([[-5,-9],[4,0],[-5,9]],color,4);}
      else if(type==='play'){polygon([[-6,-10],[10,0],[-6,10]],color);}
      else if(type==='lock'){box(-8,-14,16,20,8,null,color,3);box(-12,-1,24,18,5,color);}
      else if(type==='snow'){
        for(let i=0;i<6;i++){c.rotate(tau/6);path([[0,0],[0,-15]],color,2.5);path([[-5,-10],[0,-6],[5,-10]],color,2);}
      }
      c.restore();
    }
    function paper(){
      for(let i=0;i<230;i++){const x=(i*439+32)%750,y=(i*i*19+i*67)%1334;dot(x,y,1+(i%2)*.5,'rgba(133,90,50,.072)');}
      // Little printed registration marks along the edge of the travel stationery.
      path([[24,104],[24,34],[65,34]],'#e2cfac',2);path([[726,1228],[726,1298],[689,1298]],'#e2cfac',2);
    }
    function button(a,key,x,y,w,h,text,style='paper',ico){
      const colors={paper:[cream,'#c5ad8b',ink],green:['#3d826e','#29594f','#fff9df'],gold:['#ffd266','#ac743c',ink],quiet:['#e9ddc5','#c9b798','#705d49']};
      const [bg,edge,fg]=colors[style];box(x,y+4,w,h,18,edge);box(x,y,w,h,18,bg,edge,2);
      const size=h>70?34:25;
      if(ico){
        textStyle(size,800,'left');
        const iconSize=32,gap=16,maxWidth=w-32-iconSize-gap;
        const groupWidth=iconSize+gap+Math.min(c.measureText(text).width,maxWidth);
        const left=x+(w-groupWidth)/2;
        icon(ico,left+iconSize/2,y+h/2,iconSize,fg);
        label(text,left+iconSize+gap,y+h/2,size,fg,'left',800,maxWidth);
      }else label(text,x+w/2,y+h/2,size,fg,'center',800,w-16);
      a.hit(key,x,y,w,h);
    }
    function trophy(x,y,s,on=true){star(x,y+2,s,'#b78b4a');star(x,y,s,on?gold:'#ddd0b9');if(on)dot(x-s*.15,y-s*.27,s*.12,'#fff7ce');}
    function predicted(a){return a.drag?.moved?a.drag.preview:a.prediction;}
    function header(a){
      const L=a.L,t=a.trip,r=predicted(a),s=a.show;
      if(!L.lesson){button(a,'desk',42,34,158,54,'← 手账桌');
        const city=C.cityById[L.cityId||'station'];box(211,36,230,51,16,city.color);label(city.name+' · '+city.rule,326,61,20,ink,'center',800,218);a.hit('rule',210,32,235,60);
      }else{c.save();c.translate(71,61);c.rotate(-.12);box(-26,-24,52,48,12,'#f8c55b','#795133',3);icon('bag',0,0,32);c.restore();
      label('活物收纳箱',110,63,47,ink,'left',900);}
      if(!L.lesson)label('♥'.repeat(t.hearts)+'♡'.repeat(Math.max(0,2-t.hearts)),601,60,34,'#be5747','right');
      box(626,33,73,60,20,cream,'#d6c4a8');icon('gear',662,62,32);a.hit('settings',620,22,88,82);
      label(L.lesson?'新手旅行  ·  '+(t.index+1)+' / 4':t.date?L.name:'第 '+(t.index+1)+' / 5 站  ·  '+L.name,52,122,31,ink,'left',850,470);
      if(!L.lesson)label(Object.keys(a.run.placed).length+' / '+L.pieces.length+' 件',694,123,24,muted,'right');
      if(s){
        if(s.combo)comboCounter(s);
        return;
      }
      label('预计得分  '+r.score,53,165,28,green,'left',850);
      label('⚡ 预计连爆 ×'+r.combo,696,165,28,green,'right',850);
      if(L.lesson)return;
      const charge=r.score;
      const x=56,y=193,w=635,max=L.targets[2],progress=Math.min(1,charge/max);
      box(x,y,w,16,8,'#ddceb3');if(progress)box(x,y,w*progress,16,8,grad(y,16,['#98d58f','#3c956d']));
      L.targets.forEach((v,i)=>{
        const at=x+w*v/max;path([[at,y-4],[at,y+18]],'#98703d',2);
        label('★'.repeat(i+1)+' '+v,at,y+34,19,charge>=v?'#906023':muted,i===2?'right':'center',750);
      });
    }
    function sticker(type,x,y,w,h,angle=0,scale=1,alpha=1,sx=1,sy=1){
      if(!images[type])return;
      // Files have identical canvases. Draw their natural ratio; rotation changes only the packing orientation.
      const aspect={soda:.315,fish:2.15,durian:.67,cat:1.05,clock:1,apple:1,sock:.90,ice:1.1,balloon:.87,warmer:2,chili:2}[type.split('-')[0]]||1;
      const side=Math.min(w*Math.max(1,1/aspect),h*Math.max(1,aspect))*scale;
      c.save();c.globalAlpha*=alpha;c.translate(x,y);c.rotate(angle);c.scale(sx,sy);c.drawImage(images[type],-side/2,-side/2,side,side);c.restore();
    }
    // Felt applique based on the bear on the yellow backpack in the poster.
    function bearPatch(size){
      c.save();c.scale(size/100,size/100);
      c.beginPath();c.moveTo(-37,-12);
      c.bezierCurveTo(-54,-36,-31,-51,-17,-34);
      c.quadraticCurveTo(0,-40,17,-34);c.bezierCurveTo(31,-51,54,-36,37,-12);
      c.bezierCurveTo(55,15,33,36,0,36);c.bezierCurveTo(-33,36,-55,15,-37,-12);c.closePath();
      c.lineJoin='round';c.lineWidth=12;c.strokeStyle='#fff7df';c.stroke();
      c.fillStyle=grad(-40,78,['#ffcf83','#e5a266']);c.fill();c.strokeStyle='#68412d';c.lineWidth=3;c.stroke();
      dot(-30,-28,6,'#efac86');dot(30,-28,6,'#efac86');
      box(-15,0,30,21,10,'#ffe3a8');
      dot(-16,-5,3.4,ink);dot(16,-5,3.4,ink);dot(0,3,4,ink);
      path([[-7,10],[-4,12],[0,8],[4,12],[7,10]],ink,2.6);
      // Small running stitches follow the curved lower edge.
      c.beginPath();c.moveTo(-32,17);c.quadraticCurveTo(-2,42,32,17);
      c.setLineDash([3,5]);c.lineWidth=2;c.strokeStyle='#fff2d1';c.stroke();c.restore();
    }
    function pocketPatch(g,p,index){
      const [a,b,n,m]=p,x=g.x+a*g.cell+5,y=g.y+b*g.cell+5,w=n*g.cell-10,h=m*g.cell-10;
      c.save();c.translate(x+w/2,y+h/2);c.rotate((index%2?1:-1)*.014);
      const palette=[['#ccebd1','#a8d1b6','#719c83'],['#fbdbce','#ecb9b2','#be8c80'],['#f6e8ca','#e8cfa4','#b69a73']][index%3];
      box(-w/2,-h/2+5,w,h,19,'#c4a87e');box(-w/2,-h/2,w,h,19,grad(-h/2,h,[palette[0],palette[1]]),'#604438',3);
      dashBox(-w/2+8,-h/2+8,w-16,h-16,13,'rgba(255,250,218,.68)',[5,7]);
      c.save();box(-w/2+4,-h/2+4,w-8,h-8,16);c.clip();
      for(let i=0;i<h;i+=11)path([[-w/2,-h/2+i],[w/2,-h/2+i+3]],'rgba(255,255,255,.10)',2);
      const zipper=-h/2+Math.min(37,h*.23);
      path([[-w*.45,zipper],[w*.45,zipper]],palette[2],8);
      c.save();c.setLineDash([2,4]);path([[-w*.45,zipper],[w*.45,zipper]],'#eee1bb',3);c.restore();
      box(w*.23,zipper-5,20,12,4,'#c79a58','#815f3b');box(w*.24,zipper+2,11,20,4,'#e9bb69','#815f3b');
      c.translate(0,h*.10);c.rotate(index%2?.085:-.10);
      const badge=Math.min(w*.64,h*.49,129);
      if(index%3===0)bearPatch(badge);
      else if(index%3===1){
        const band=Math.min(43,h*.22);
        box(-w,-band/2,w*2,band,3,'#fae6be','#b79872',2);
        c.save();c.setLineDash([6,5]);
        for(const side of [-1,1])path([[-w,side*(band/2-5)],[w,side*(band/2-5)]],'#c6a479',1.8);
        c.restore();
        box(-band*.76,-band*.66,band*1.52,band*1.32,8,null,'#775238',8);
        box(-band*.76,-band*.66,band*1.52,band*1.32,8,null,'#edba60',5);
        path([[0,-band*.62],[0,band*.62]],'#c38a44',6);
      }else{
        star(0,0,badge*.40,'#fff9e8',.12,4);star(0,0,badge*.29,'#ce944b',.12,4);
      }
      c.restore();c.restore();
    }
    function suitcase(a){
      const g=geometry(a.L),x=g.x-36,y=g.y-33,w=g.w+72,h=g.h+66;
      box(x+3,y+13,w,h,51,'rgba(103,69,46,.17)');
      box(x,y,w,h,49,grad(y,h,['#ffe498','#ffd15d','#f3ab3b']),'#9f6533',5);
      box(x+8,y+7,w-16,h-16,43,null,'#ffe8a0',4);
      box(g.x-9,g.y-9,g.w+18,g.h+18,25,'#bb833d','#b47a3a',3);
      box(g.x-3,g.y-3,g.w+6,g.h+6,22,grad(g.y,g.h,['#e6cba2','#f8e7c8','#edd5af']),'#a37c50',2);
      c.save();box(g.x-2,g.y-2,g.w+4,g.h+4,22);c.clip();
      for(let i=0;i<64;i++)path([[g.x-20,g.y+i*14],[g.x+g.w+10,g.y+i*14-115]],'rgba(252,247,222,.24)',1.5);
      c.setLineDash([3,9]);
      for(let u=1;u<a.L.w;u++)path([[g.x+u*g.cell,g.y],[g.x+u*g.cell,g.y+g.h]],'rgba(142,107,69,.28)',1.7);
      for(let v=1;v<a.L.h;v++)path([[g.x,g.y+v*g.cell],[g.x+g.w,g.y+v*g.cell]],'rgba(142,107,69,.28)',1.7);
      c.restore();
      for(const [u,v] of a.L.frost||[]){const px=g.x+u*g.cell,py=g.y+v*g.cell;box(px+3,py+3,g.cell-6,g.cell-6,14,'rgba(151,215,234,.58)');icon('snow',px+g.cell*.5,py+g.cell*.5,g.cell*.58,'#f8ffff');}
      for(let i=0;i<a.L.pockets.length;i++)pocketPatch(g,a.L.pockets[i],i);
      for(const sx of [-1,1])for(const sy of [-1,1]){
        c.save();c.translate(sx===-1?x:x+w,sy===-1?y:y+h);c.scale(-sx,-sy);
        c.beginPath();c.moveTo(2,54);c.quadraticCurveTo(0,3,47,1);c.lineTo(75,2);c.quadraticCurveTo(64,17,53,21);
        c.quadraticCurveTo(28,22,22,44);c.quadraticCurveTo(15,63,2,73);c.closePath();c.fillStyle='#b26f47';c.fill();c.strokeStyle='#925932';c.lineWidth=2;c.stroke();
        path([[8,53],[15,33],[28,18],[52,9]],'#d59a68',2);dot(18,28,4,'#fbe09b');c.restore();
      }
      for(const bx of [x+w*.25,x+w*.75]){
        box(bx-20,y-7,40,23,6,'#c58b46','#865c35',2);box(bx-13,y-5,26,15,4,gold,'#fff1ba',2);
        box(bx-19,y+h-21,38,24,6,'#d59846','#855e39',2);box(bx-12,y+h-18,24,14,4,'#f9d681','#ffebac',2);
      }
      box(308,y+h-16,134,35,15,'#936345','#78462e',3);dashBox(316,y+h-11,118,22,9,'#dca96d',[6,6]);
    }
    function footprint(g,it,p,ok){
      const base=R.shapes[it.type][0],rotated=R.shapes[it.type][p.r],cell=g.cell;
      const corners=outlines[it.type].map(([x,y])=>[(x-base.w/2)*cell,(y-base.h/2)*cell]);
      c.save();c.translate(g.x+(p.x+rotated.w/2)*cell,g.y+(p.y+rotated.h/2)*cell);c.rotate(p.r*Math.PI/2);
      const first=corners[0],last=corners[corners.length-1];
      c.beginPath();c.moveTo((first[0]+last[0])/2,(first[1]+last[1])/2);
      corners.forEach(([x,y],i)=>{
        const [nx,ny]=corners[(i+1)%corners.length];c.arcTo(x,y,nx,ny,cell*.17);
      });
      c.closePath();c.fillStyle=ok?'rgba(142,216,155,.22)':'rgba(248,158,148,.26)';c.fill();
      c.strokeStyle=ok?'#664536':'#b36c65';c.lineWidth=3.5;c.lineCap='round';c.setLineDash([9,9]);c.stroke();c.restore();
    }
    function connection(g,e,phase,live){
      const [[u,v],[x,y]]=e.cells,dx=x-u,dy=y-v;
      const mx=g.x+(u+.5+dx*.5)*g.cell,my=g.y+(v+.5+dy*.5)*g.cell;
      const length=g.cell*.28,bad=e.points<0,color=bad?'#be463b':live?'#ffa70d':'#228760';
      c.save();c.translate(mx,my);c.rotate(Math.atan2(dy,dx));
      const line=bad?[[-length,0],[-length*.5,-6],[0,4],[length*.5,-5],[length,0]]:[[-length,0],[length,0]];
      path(line,'rgba(255,251,219,.9)',live?13:9);
      if(!live&&!bad){c.setLineDash([6,6]);c.lineDashOffset=-phase*12;}
      path(line,color,live?7:4);c.setLineDash([]);
      if(bad){path([[-7,-8],[7,8]],color,5);path([[-7,8],[7,-8]],color,5);}
      else{
        polygon([[length+5,0],[length-9,-9],[length-9,9]],color);
        if(live)star(-length+2*length*phase,0,12,cream,0,4);
      }
      c.restore();
    }
    function snow(x,y,s,t){
      for(let i=0;i<5;i++){const a=i*tau/5+t*.00028;icon('snow',x+Math.cos(a)*s*.37,y+Math.sin(a)*s*.55,16+i%2*9,'#f5ffff');}
    }
    function frostBottle(x,y,cell,angle,t){
      c.save();c.translate(x,y);c.rotate(angle);c.scale(cell,cell);
      c.beginPath();c.moveTo(-.23,.77);c.quadraticCurveTo(-.28,.66,-.25,.24);
      c.lineTo(-.18,.31);c.lineTo(-.1,.15);c.lineTo(-.045,.25);c.lineTo(.03,.10);
      c.lineTo(.13,.18);c.lineTo(.22,.04);c.quadraticCurveTo(.26,.43,.22,.76);
      c.quadraticCurveTo(0,.85,-.23,.77);c.closePath();
      c.fillStyle=grad(.08,.73,['rgba(233,255,255,.82)','rgba(147,222,242,.49)','rgba(204,247,255,.87)']);c.fill();
      c.restore();
      c.save();c.translate(x,y);c.rotate(angle);
      icon('snow',-.12*cell,.49*cell,cell*.22,'#ffffff');icon('snow',.09*cell,.29*cell,cell*.16,'#ffffff');
      star(-cell*.12,-cell*.52,5+3*Math.sin(t*.008),'#f4ffff',.05,4);c.restore();
    }
    // The animation's physical performer can differ from the direction of the energy arrow.
    const performers={chill:'ice',feast:'cat',bump:'cat',spritz:'soda',slush:'ice',coolfish:'ice',
      snack:'cat',ring:'clock',pillow:'cat',wrap:'sock',hush:'ice',muffle:'sock',
      platter:'apple',smell:'durian',wake:'clock',breakfast:'clock'};
    const acts={
      // Actor reach, target lift, twist, squash, particle, ink.
      lift:[23,44,.13,.16,'○','#48b9d3'],bat:[49,49,.48,.32,'✧','#eea453'],
      basket:[17,35,-.19,.08,'✿','#ce6a89'],static:[37,-9,.29,.22,'ϟ','#986cb2'],
      nest:[44,-17,.11,.39,'Z','#9c794f'],steam:[19,18,-.09,.19,'♨','#87c4cc'],
      grill:[22,27,1.3,.12,'≋','#c76b3d'],dry:[28,22,-.32,.27,'~','#c9985f'],
      spicy:[36,47,-.39,.20,'✦','#e76744'],gulp:[45,-7,.52,.18,'○','#e3ad39'],
      quench:[26,12,-.17,.29,'❄','#75bfdb'],skewer:[51,20,.69,.14,'◆','#c99045'],
      pop:[42,-24,-.88,.62,'✷','#cb7590'],scorch:[38,66,.42,.25,'滴','#5fa3c1']
    };
    for(const r of C.reactions)if(acts[r.id])performers[r.id]=r.a;
    function movement(id,actor,k,aim){
      const wind=k<.35?Math.sin(k/.35*Math.PI):0;
      const strike=Math.max(0,1-Math.abs(k-.35)*5),reply=k<.35?0:Math.sin((k-.35)/.65*Math.PI);
      const wobble=Math.sin(k*42),[dx,dy]=aim;
      if(acts[id]){
        const [reach,lift,twist,squash]=acts[id];
        if(actor&&id==='lift')return {x:dx*(strike*20-wind*14),y:dy*strike*20+wind*9-reply*35,sy:1+.18*wind};
        if(!actor&&id==='bat')return {x:-dx*reply*28,y:-Math.abs(Math.sin(reply*4.5))*43*reply,angle:wobble*.16*reply};
        if(!actor&&id==='basket')return {x:Math.sin(reply*4)*18,y:-reply*38,angle:Math.sin(reply*4)*.15};
        if(!actor&&id==='gulp')return {x:dx*reply*22,y:-reply*12,angle:dx*reply*.86};
        if(!actor&&id==='spicy')return {y:-Math.abs(wobble)*38*reply,x:wobble*reply*13,angle:wobble*reply*.22};
        if(!actor&&id==='skewer')return {x:dx*31*reply,y:dy*31*reply,angle:reply*.28};
        if(!actor&&id==='static')return {x:dx*reach*reply,y:dy*reach*reply,angle:wobble*.30*reply};
        if(!actor&&id==='pop')return {x:wobble*15*reply,y:24*reply,sx:1-.61*reply,sy:1-.77*reply};
        if(!actor&&id==='dry')return {y:-lift*reply,sx:1-.17*reply,sy:1+.38*reply,angle:.09*wobble*reply};
        if(!actor&&id==='grill')return {y:-30*reply,angle:Math.PI*reply};
        if(actor&&id==='nest')return {x:dx*(strike*reach+reply*31-wind*9),y:dy*strike*reach-18*wind+10*reply,sy:1-.27*reply};
        if(actor)return {x:dx*(strike*reach-wind*18),y:dy*(strike*reach-wind*18)-wind*7,angle:-wind*twist*.36,sx:1+wind*squash,sy:1-wind*squash*.64};
        return {x:-dx*reply*reach*.37,y:-reply*lift,angle:reply*twist,sx:1+reply*squash,sy:1-reply*squash};
      }
      if(id==='platter')return {y:-32*reply,sx:1+.10*reply,angle:wobble*.09*reply};
      if(actor){
        if(['ring','wake','breakfast'].includes(id))return {x:wobble*(wind+reply)*10,y:-wind*13,angle:wobble*.3*(wind+reply)};
        if(id==='chill'||id==='smell'||id==='spritz')return {x:dx*strike*12,y:dy*strike*12,sx:1+.23*wind,sy:1-.12*wind};
        if(id==='pillow')return {x:dx*(strike*29+reply*16+wobble*reply*4),y:dy*strike*29+reply*10,sy:1-.21*reply,angle:dx*.21*reply};
        const lean=id==='bump'?43:id==='wrap'||id==='muffle'?40:28;
        return {x:dx*(strike*lean-wind*13),y:dy*(strike*lean-wind*13),sx:1+.28*strike-.12*wind,sy:1-.16*strike+.15*wind,
          angle:dx*.17*strike};
      }
      if(id==='wake'||id==='breakfast')return {y:-55*reply,angle:wobble*.24*reply,sx:1-.08*reply,sy:1+.26*reply};
      if(id==='pillow')return {x:dx*strike*16,sy:1-.25*reply,angle:.14*reply};
      if(id==='spritz')return {y:-23*reply,angle:tau*reply*reply*(k<.675?.5:-.5),sx:1+.08*reply};
      if(id==='coolfish')return {y:-12*reply,angle:-.42*reply+wobble*.10*reply};
      if(id==='hush'||id==='muffle')return {x:wobble*strike*6,angle:wobble*.26*strike};
      if(id==='snack'||id==='wrap')return {sx:1-.16*strike,sy:1+.11*strike,y:-10*reply};
      return {x:-dx*reply*20+wobble*reply*5,y:-dy*reply*13,angle:wobble*.17*reply};
    }
    function overlays(id,pos,cell,angle,k,t){
      const {x,y}=pos;
      if(id==='chill'){frostBottle(x,y,cell,angle,t);return;}
      if(id==='wrap'||id==='muffle'){
        const size=cell*(id==='wrap'?1.65:1),yy=y+(id==='wrap'?0:-cell*.22);
        sticker('sock',x,yy,cell*.85,size,angle+.1,1,.86);
        if(id==='wrap')label('♥',x+cell*.34,yy-cell*.38,36,coral,'center',900);
      }
      if(id==='hush'){
        box(x-cell*.39,y-cell*.38,cell*.78,cell*.76,17,'rgba(138,217,240,.46)','#f3ffff',4);
        clockHands(x,y,cell,0);
        icon('snow',x+cell*.29,y+cell*.24,32,'#fffaff');
      }
      if(id==='snack')for(let i=0;i<3;i++)dot(x+cell*(.29+i*.034),y-cell*(.31-i*.095),cell*.074,'#ffe2a3');
      if(id==='smell'){
        for(const dx of [-.14,.14]){
          const eye=[];
          for(let i=0;i<=30;i++){const a=i*.52,r=i*.37;eye.push([x+cell*dx+Math.cos(a)*r,y+Math.sin(a)*r]);}
          dot(x+cell*dx,y,14,'#eef2be');path(eye,'#506532',2.5);
        }
      }
      if(id==='pillow')label('Zzz',x+cell*.27,y-cell*(.43+k*.15),34,green,'center',900);
    }
    function clockHands(x,y,cell,angle){
      path([[x+Math.sin(angle)*cell*.19,y-Math.cos(angle)*cell*.19],[x,y],[x+cell*.16,y]],'#4698ae',5);
    }
    function reactionMarks(id,actor,target,contact,cell,k,t){
      if(k<.22)return;
      const {x,y}=target,reply=Math.max(0,(k-.35)/.65);
      const icy=['chill','hush','slush','coolfish'].includes(id),bubbles=['spritz','bump','ring'].includes(id);
      if(id==='hush'&&k<.35)clockHands(x,y,cell,(k-.35)*25);
      if(k>.28&&k<.56){
        const f=(k-.28)/.28;
        c.save();c.globalAlpha*=1-f;
        star(contact.x,contact.y,17+42*f,icy?'#d6f9ff':id==='smell'?'#bdd385':'#fff09b',f*.4,7);c.restore();
      }
      if(icy||id==='smell'||id==='spritz'){
        for(let i=0;i<7;i++){
          const u=Math.max(0,Math.min(1,(k-.22)*1.9-i*.055));
          if(!u)continue;
          const px=actor.x+(x-actor.x)*u,py=actor.y+(y-actor.y)*u+Math.sin(i*4.3)*cell*.23*u;
          const color=icy?'rgba(212,248,255,.88)':id==='smell'?'rgba(159,191,73,.63)':'rgba(255,233,153,.75)';
          dot(px,py,(3+i%3*2+u*(id==='smell'?17:8)),color);
        }
      }
      if(k<.35)return;
      if(acts[id]){
        const [,lift,twist,,mark,color]=acts[id];
        if(id==='basket')path([[x-cell*.26,y+4],[x-cell*.22,y+cell*.22],[x+cell*.21,y+cell*.22],[x+cell*.27,y+4]],'#b18258',4);
        if(id==='static')path([[actor.x,actor.y],[contact.x-7,contact.y+8],[contact.x+8,contact.y-9],[x,y]],'#f6da81',3);
        if(id==='skewer')path([[actor.x,actor.y],[x+(x-actor.x)*.25,y+(y-actor.y)*.25]],'#bb8350',4);
        if(id==='steam')for(let i=0;i<3;i++){
          const px=contact.x+(i-1)*17,py=contact.y-reply*43;
          path([[px,py],[px-5,py-9],[px+5,py-19],[px,py-31]],'#fff5df',4);
        }
        for(let i=0;i<5;i++){
          const angle=i*tau/5+twist*reply,dist=cell*(.20+.42*reply);
          label(mark,x+Math.cos(angle)*dist,y+Math.sin(angle)*dist-lift*.42*reply,18+(i%3)*5,color,'center',850);
        }
      }
      if(icy)snow(x,y,cell*(.75+reply*.25),t);
      if(id==='slush'){
        dot(x-cell*.19,y,11,'rgba(238,98,111,.68)');dot(x+cell*.19,y,11,'rgba(238,98,111,.68)');
        for(const sign of [-1,1])polygon([[x+sign*cell*.31,y+20],[x+sign*cell*.48,y+7],[x+sign*cell*.41,y+31]],'#adf0ff');
      }
      if(bubbles)for(let i=0;i<8;i++){
        const f=(reply*.94+i/8)%1,px=x+Math.sin(i*2.9+f*3)*cell*.32,py=y-cell*(.30+f*.72);
        dot(px,py,4+(1-f)*8,'#ffc963');dot(px-1,py-2,2,'#fffde1');
      }
      if(['wake','ring','muffle','breakfast'].includes(id)){
        const quiet=id==='muffle',jag=(p,dy)=>path([[p.x+23,p.y+dy],[p.x+33,p.y+dy-12],[p.x+40,p.y+dy-8],[p.x+53,p.y+dy-21]],quiet?muted:coral,quiet?3:5);
        jag(actor,-21);if(!quiet){jag(actor,4);if(id==='wake')jag(target,-30);}
        if(quiet)label('咚',x+cell*.34,y-cell*.43,30,muted,'center',900);
      }
      if(id==='wake')for(let i=0;i<7;i++){
        const ang=i*tau/7,len=cell*.57;
        star(x+Math.cos(ang)*len,y+Math.sin(ang)*len,12,'#fbbc56',ang,4);
      }
      if(id==='platter'||id==='snack')for(let i=0;i<5;i++){
        const ang=i*tau/5;star(x+Math.cos(ang)*cell*.45,y+Math.sin(ang)*cell*.50,8+5*reply,'#ffe685',ang,4);
      }
    }
    function hand(x,y){
      c.save();c.translate(x,y);c.rotate(-.25);
      c.beginPath();c.moveTo(-4,-2);c.lineTo(-4,-23);c.quadraticCurveTo(2,-32,7,-23);c.lineTo(8,-7);
      c.quadraticCurveTo(28,-14,29,3);c.lineTo(26,18);c.quadraticCurveTo(15,35,-1,20);c.lineTo(-15,5);c.quadraticCurveTo(-18,-5,-10,-3);c.closePath();
      c.fillStyle='#fffaf0';c.fill();c.lineWidth=3;c.strokeStyle=ink;c.stroke();c.restore();
    }
    function packedVisuals(a,t,g){
      const {L,show:s,drag:d,run}=a,beat=s?.beats[s.index];
      const live=beat&&s.time<beat.end?beat.events:[];
      const landed=s?s.beats.slice(0,s.index+1).flatMap(b=>s.time>=b.impactAt?b.events:[]):[];
      const poses=new Map();
      for(const it of L.pieces){
        const moving=d?.moved&&d.it.id===it.id;
        const p=moving?(d.ok?d.candidate:null):run.placed[it.id];if(!p)continue;
        const pose=packedPose(L,it,p);
        poses.set(it.id,{...pose,it,p,moving,sx:1,sy:1,zoom:1,alpha:moving?.85:1});
      }
      const events=live.map(e=>{
        let actor=poses.get(e.from),target=poses.get(e.to);
        if(actor.it.type!==performers[e.id])[actor,target]=[target,actor];
        const [[u,v],[x,y]]=e.cells,contact={x:g.x+(u+x+1)*g.cell/2,y:g.y+(v+y+1)*g.cell/2};
        return {e,actor,target,contact};
      });
      for(const {e,actor,target,contact} of events){
        for(const pose of [actor,target]){
          const dx=contact.x-pose.x,dy=contact.y-pose.y,dist=Math.hypot(dx,dy)||1;
          const m=movement(e.id,pose===actor,s.phase,[dx/dist,dy/dist]);
          pose.x+=m.x||0;pose.y+=m.y||0;pose.angle+=m.angle||0;pose.sx*=m.sx??1;pose.sy*=m.sy??1;
        }
      }
      // The cat grows toward the swallowed cells, from which the next contact can emerge.
      for(const e of landed.filter(e=>e.fish)){
        const cat=poses.get(e.cat),fish=poses.get(e.fish),current=live.includes(e);
        const k=current?Math.min(1,(s.phase-.35)/.35):1;
        const dx=fish.x-cat.x,dy=fish.y-cat.y;
        cat.x+=dx*k*.24;cat.y+=dy*k*.24;cat.zoom*=1+.21*k;
        fish.x-=dx*k;fish.y-=dy*k;fish.zoom*=1-k;fish.alpha*=1-k;
        for(const [u,v] of R.cellsOf(fish.it,fish.p)){
          const px=g.x+u*g.cell,py=g.y+v*g.cell;
          box(px+7,py+7,g.cell-14,g.cell-14,24,'rgba(238,165,59,.4)');
          dot(px+g.cell/2,py+g.cell/2+4,9,'#c3884d');
          for(let n=-1;n<=1;n++)dot(px+g.cell/2+n*10,py+g.cell/2-9+Math.abs(n)*4,4,'#c3884d');
        }
      }
      const r=predicted(a),wrong=L.lesson?.wrong;
      if(s&&s.phase<.35){
        for(const id of new Set(live.map(e=>e.from))){
          const {x,y}=poses.get(id);
          const wind=Math.sin(s.phase/.35*Math.PI);
          c.save();c.globalAlpha*=wind*.46;
          dot(x,y,g.cell*(.42+wind*.10),'#ffe15f');c.restore();
        }
      }
      for(const pose of poses.values()){
        const {it,p,moving,x,y,sx,sy}=pose;
        if(pose.alpha<=0)continue;
        const start=beat?.kind==='start'&&r.starts.includes(it.id);
        const bounce=start?Math.sin(s.phase*Math.PI):0;
        const gray=wrong&&it.id===L.lesson.piece&&p.x===wrong.x;
        const sh=R.shapes[it.type][0],angle=pose.angle+(s?0:Math.sin(t*.0018+x)*.018);
        sticker(it.type+(gray?'-shadow':''),x,y-bounce*10,sh.w*g.cell,sh.h*g.cell,angle,
          pose.zoom*packedScale*(1+bounce*.18),gray?.52:pose.alpha,sx,sy);
        if(gray)continue;
        const frost=(s?landed:L.lesson?[]:r.events).find(e=>e.id==='chill'&&(e.to===it.id||e.from===it.id));
        if(it.type==='soda'&&frost)frostBottle(x,y,g.cell,angle,t);
        for(const e of landed){
          if(!['wrap','muffle','hush','snack','smell','pillow'].includes(e.id))continue;
          const actor=poses.get(e.from).it.type===performers[e.id]?e.from:e.to;
          const target=e.id==='pillow'?actor:actor===e.from?e.to:e.from;
          if(it.id===target)overlays(e.id,pose,g.cell,angle,live.includes(e)?s.phase:1,t);
        }
        if(!s||start){
          const slot=run.starts.indexOf(it.id),can=L.station>=3||a.slot===1;
          if(slot>=0||(can&&!s)){
            const [u,v]=R.cellsOf(it,p)[0],bx=g.x+(u+.80)*g.cell,by=g.y+(v+.21)*g.cell;
            if(!s&&can&&a.sparkHint())dot(bx,by,22+4*Math.sin(t*.009),'rgba(240,160,38,.5)');
            dot(bx,by,slot>=0?19:15,slot>=0?gold:cream);label(slot===1?'ϟ₂':'ϟ',bx,by,slot>=0?31:25,slot>=0?ink:green,'center',900);
            if(can&&!s&&!moving)a.hit('spark:'+it.id,bx-24,by-24,48,48);
          }
        }
      }
      const edges=s?live.filter(()=>s.phase>=.35):[...(L.lesson?r.guards:[]),...r.penalties,...r.events];
      for(const e of edges)connection(g,e,s?s.phase:(t%900)/900,Boolean(s));
      for(const {e,actor,target,contact} of events)reactionMarks(e.id,actor,target,contact,g.cell,s.phase,t);
      if(s)floatScores(s,g,poses);
    }
    function floatScores(s,g,poses){
      const shown=s.cues.filter(cue=>cue.amount&&s.time>=cue.at&&s.time<cue.until);
      for(const [i,cue] of shown.entries()){
        const e=cue.event,phase=(s.time-cue.at)/(cue.until-cue.at);
        let x,y;
        if(e){
          const [[u,v],[a,b]]=e.cells;
          x=g.x+(u*.25+a*.75+.5)*g.cell;y=g.y+(v*.25+b*.75+.5)*g.cell;
        }else ({x,y}=poses.get(cue.from)||{x:375,y:440});
        const pop=Math.sin(Math.min(1,phase*5)*Math.PI),opacity=Math.min(1,(1-phase)*5);
        const level=Math.max(0,cue.combo-1);
        const size=(30+Math.min(14,level)*2.6+Math.max(0,level-14)*.85)*(.85+.24*pop+.15*Math.min(1,phase*5));
        x=Math.max(95,Math.min(655,x));y-=29+phase*65+i%3*23;
        if(cue.combo>=10&&phase<.75){
          c.save();c.globalAlpha*=opacity*(1-phase);
          for(let j=0;j<6;j++){const ang=j*tau/6;star(x+Math.cos(ang)*(size+phase*46),y+Math.sin(ang)*(size*.55+phase*34),10,gold,ang,4);}
          c.restore();
        }
        floatingLabel((cue.amount>0?'+':'')+cue.amount,x,y,size,cue.amount<0?'#ad352d':cue.combo>=10?'#bd6b00':green,opacity);
      }
    }
    function board(a,t){
      const {L,drag:d,show:s}=a,g=geometry(L);
      suitcase(a);
      if(L.lesson&&!s&&!a.ready&&!d?.moved){
        const it=L.pieces.find(it=>it.id===L.lesson.piece);
        footprint(g,it,a.lessonTarget(),true);
      }else if(L.guide&&!L.lesson){
        for(const it of a.loose()){
          const p=R.tutorialSnap(L,a.run.placed,it,L.guide[it.type][0][0],L.guide[it.type][0][1],0);
          if(!p)continue;
          const sh=R.shapes[it.type][0],pos=packedPose(L,it,p);
          sticker(it.type+'-shadow',pos.x,pos.y,sh.w*g.cell*.86,sh.h*g.cell*.86,pos.angle,1,.17);
        }
      }
      if(d?.moved&&d.candidate)footprint(g,d.it,d.candidate,d.ok);
      packedVisuals(a,t,g);
      if(s&&s.time<300){
        const fold=Math.sin(Math.PI*s.time/300);
        box(g.x-10,g.y-10,g.w+20,Math.max(1,(g.h+20)*fold),24,grad(g.y,g.h,['#ffe08a','#eab451']),'#b68445',3);
      }
      if(d?.moved&&!d.ok){
        const sh=R.shapes[d.it.type][0];sticker(d.it.type,d.x,d.y,sh.w*g.cell,sh.h*g.cell,d.r*Math.PI/2,1,.85);
      }
    }
    function tray(a,t){
      const left=a.loose(),pages=Math.max(1,Math.ceil(left.length/4));
      box(46,992,658,160,25,'#faefda','#dbc6a4',2);label('待装行李',70,1019,24,muted,'left',800);
      if(a.trip.stickers.includes('twins')){
        const caption=a.L.station<3?'点行李闪电选副起点':a.slot?'副起点 · 点此切回主起点':'主起点 · 点此切换副起点';
        label(caption,380,1019,21,green,'center');
        if(a.L.station>=3)a.hit('slot',239,996,282,45);
      }else if(!a.L.lesson)label('轻点观察或旋转 · 拖动装箱',388,1019,21,muted,'center');
      if(pages>1){label((a.trayPage+1)+' / '+pages+'  ›',675,1019,24,green,'right');a.hit('page',560,993,130,51);}
      const visible=left.slice(a.trayPage*4,a.trayPage*4+4);
      visible.forEach((it,i)=>{
        const x=375+(i-(visible.length-1)/2)*151,y=1084+(i%2?2:-2);
        if(a.drag?.moved&&a.drag.it.id===it.id)return;
        const r=a.run.angles[it.id]||0;
        sticker(it.type,x,y,112,79,r*Math.PI/2+C.items[it.type].tilt*.014+Math.sin(t*.002+i)*.035);
        label((a.run.starts.includes(it.id)?'⚡':'')+a.name(it),x,1133,20,ink,'center',700);
        a.hit('piece:'+it.id,x-67,1041,134,110);
      });
      if(!left.length&&!a.L.lesson){icon('bag',310,1088,38,green);label('全员到齐',345,1089,31,green);}
    }
    function strip(a,t){
      const d=a.drag,s=a.show,r=predicted(a),beat=s?.beats[s.index];
      let words=a.L.station===1?'把冰块拖到汽水旁，沿绿箭头接力':a.L.station===2?'袜子贴榴莲能封住臭气，再沿绿箭头接力':'点行李上的小闪电，可以换起爆点';
      if(a.L.cityId)words=C.cityById[a.L.cityId].detail;
      if(a.L.guide&&a.run.placed.p1)words='拖入剩下的行李，每接一条绿线，倍率升一级';
      if(a.ready)words=r.stars?'已过出发线，合盖看接力！':'还差 '+(a.L.targets[0]-r.score)+' 分，挪动邻居试试';
      if(r.penalties.length)words='红叉会断链 · '+r.penalties[0].line+' '+r.penalties[0].points+' 分';
      if(d?.moved&&d.ok){
        const touched=e=>e.from===d.it.id||e.to===d.it.id;
        const bad=r.penalties.find(touched),edge=r.events.find(touched);
        if(bad)words=bad.name+'  '+bad.points+' 分 · 红叉处停传';
        else if(edge)words=edge.name+'  '+edge.base+' × '+edge.combo+(edge.factor>1?' ×1.5':'')+' ＝ +'+edge.points;
      }
      if(d?.moved&&d.candidate&&!d.ok)words='有点挤，挪一挪再放';
      if(a.notice?.until>t)words=a.notice.text;
      if(a.sparkHint()&&Object.keys(a.run.placed).length)words='点任意行李，换个地方引爆';
      if(a.L.lesson)words=a.L.lesson.hint;
      if(s){
        words=beat?.kind==='start'?'⚡ 起点点亮':'搭扣合上了…';
        if(beat?.events.length&&s.phase>=.36){
          const names=[...new Set(beat.events.map(e=>e.name))];
          words=(beat.kind==='block'?'红叉断链 · ':beat.kind==='guard'?'防护先行 · ':beat.events.length>1?'分叉 · ':'')+names.join(' / ');
        }
        if(s.finale)words=r.bonus?'跳跳糖收尾  +'+r.bonus+' 分':'本箱得分';
      }
      box(46,stripTop,658,56,17,r.penalties.length&&!s?'#f9e2d6':'#e6efdc','#d9c3a0');
      label(words,375,stripTop+28,25,ink,'center',750,615);
    }
    function comboCounter(s){
      const tier=Math.min(3,Math.floor(s.combo/5));
      const pop=Math.max(0,1-(s.time-s.comboAt)/340),flash=Math.max(0,1-(s.time-s.tierAt)/580);
      const colors=['#226a52','#b86512','#a74113','#934361'];
      c.save();c.translate(375,194);c.scale(1+pop*.23+flash*.12,1+pop*.23+flash*.12);
      if(flash){
        c.save();c.globalAlpha*=flash;
        for(let i=0;i<12;i++){
          const ang=i*tau/12,away=1-flash;
          star(Math.cos(ang)*(64+away*94),Math.sin(ang)*(24+away*26),7+flash*7,i%2?gold:coral,ang,4);
        }
        c.restore();
      }
      floatingLabel('×'+s.combo,0,0,58+4*tier,colors[tier],1);
      c.restore();
    }
    function observation(a){
      const {it,x:tapX,y:tapY}=a.observe,canTurn=!a.L.fixed[it.id]&&!a.L.lesson;
      const canSpark=Boolean(a.run.placed[it.id])&&(a.L.station>=3||a.slot===1)&&
        a.run.starts[a.slot]!==it.id&&!(a.slot===1&&a.run.starts[0]===it.id);
      const hasActions=canTurn||canSpark;
      const pool=a.L.lesson?C.reactions.slice(0,15):C.reactions;
      const reactions=pool.filter(r=>r.a===it.type||r.b===it.type||r.b==='*');
      const w=560,row=57,h=58+row*reactions.length+(hasActions?65:12);
      const x=Math.max(28,Math.min(722-w,tapX-w/2));
      const y=Math.max(244,Math.min(tapY-18,stripTop-20)-h);
      if(tapY-y-h>=12&&tapY-y-h<=38){
        polygon([[tapX-10,y+h-4],[tapX+10,y+h-4],[tapX,y+h+12]],'#c5ad8b');
      }
      box(x,y,w,h,21,cream,'#c5ad8b',3);
      label('观察 · '+a.name(it),x+22,y+29,27,ink,'left',850);
      icon('close',x+w-30,y+29,31);a.hit('observe-close',x+w-58,y+4,56,50);
      for(const [i,r] of reactions.entries()){
        const py=y+58+row*(i+.5),positive=r.points>0,color=positive?green:'#ad352d';
        const partner=r.a===it.type?r.b:r.a;
        box(x+14,py-row/2+3,w-28,row-6,11,i%2?'#f8ecd5':'#fbf1df');
        if(partner==='*'){
          label('任意邻居',x+27,py-12,20,ink);
          Object.keys(C.items).forEach((type,n)=>sticker(type,x+30+n*21,py+12,20,20));
        }else{
          sticker(partner,x+46,py,40,42);
          label(C.items[partner].name,x+78,py,23,ink);
        }
        dot(x+205,py,16,positive?'#e1efdd':'#f7ded6');
        label(positive?'+':'−',x+205,py,27,color,'center',900);
        if(a.save.found.includes(r.id)){
          label(r.name,x+236,py-12,22,ink,'left',850,w-258);
          label(C.reactionEffects[r.id],x+236,py+12,20,muted,'left',600,w-258);
        }else label('？',x+236,py,26,muted,'left',850);
      }
      if(canTurn)button(a,'rotate',x+20,y+h-54,canSpark?254:w-40,42,'↻ 旋转行李','paper');
      if(canSpark)button(a,'observe-spark:'+it.id,x+(canTurn?286:20),y+h-54,canTurn?254:w-40,42,'⚡ 设为起爆点','gold');
    }
    function play(a,t){
      const s=a.show,beat=s?.beats[s.index];
      if(a.L.cityId){
        for(const side of [23,727])for(let i=0;i<8;i++){
          const y=320+i*75;
          if(a.L.cityId==='snow')icon('snow',side,y,19,'#bfdce3');
          if(a.L.cityId==='bay')path([[side-11,y+3],[side-5,y+5],[side+2,y-3],[side+8,y-4]],'#a9cfd1',2);
          if(a.L.cityId==='market'){box(side-7,y-9,14,16,6,'#e5aa84');path([[side,y+6],[side,y+14]],'#bc9067',2);}
        }
      }
      header(a);
      c.save();
      if(beat&&s.time<s.rushAt){
        const hit=Math.max(0,1-Math.abs(s.phase-.38)*8);
        const tier=Math.max(0,1-(s.time-s.tierAt)/380);
        const strength=(beat.events.length?5+Math.min(4,s.combo*.3):2)*hit+7*tier;
        c.translate(Math.sin(t*.065)*strength,Math.cos(t*.083)*strength*.65);
      }
      board(a,t);c.restore();
      strip(a,t);
      if(s){
        if(!s.finale)label('轻点屏幕，快进到总分',375,1210,23,muted,'center');
        return;
      }
      tray(a,t);
      if(a.trip.goldOffers&&a.save.meta.dailyJournal.goldTicketCount)button(a,'gold',284,146,177,38,'选开局金贴纸','gold');
      const sealText=a.ready?'💥 合盖引爆':a.L.lesson?'合盖引爆':'合盖 · 还差 '+a.loose().length+' 件';
      button(a,'seal',46,1171,658,79,sealText,a.ready?'gold':'quiet','bag');
      if(!a.L.lesson){
        const nav=[['journey','bag','行程贴纸'],['album','book','反应图鉴'],['daily','sun','今日旅程']];
        nav.forEach(([key,ic,title],i)=>{const x=58+i*225;icon(ic,x+23,1294,32,green);label(title,x+48,1294,24,ink);a.hit(key,x-12,1264,214,62);});
      }
      if(!a.drag&&!a.panel&&!a.observe){
        if(a.L.lesson&&!a.ready){
          const it=a.L.pieces.find(it=>it.id===a.L.lesson.piece),end=position(a.L,it,a.lessonTarget());
          const p=a.run.placed[it.id],start=p?position(a.L,it,p):{x:375,y:1080};
          const k=Math.max(0,Math.min(1,((t%2500)-250)/1500)),ease=k*k*(3-2*k);
          hand(start.x+(end.x-start.x)*ease,start.y+(end.y-start.y)*ease+20);
        }else if(a.L.guide&&!a.run.placed.p1&&!a.L.lesson){
          const ice=a.L.pieces.find(it=>it.type==='ice'),[u,v]=a.L.guide.ice[0];
          const end=position(a.L,ice,{x:u,y:v,r:0}),k=Math.max(0,Math.min(1,((t%3000)-400)/1500)),ease=k*k*(3-2*k);
          const x=375-(a.loose().length-1)*75.5;hand(x+(end.x-x)*ease,1090+(end.y-1090)*ease);
        }
      }
      if(a.observe)observation(a);
    }
    function ticket(a,y,h,title,close=true){
      box(51,y+12,648,h,32,'rgba(62,40,27,.22)');box(51,y,648,h,32,cream,'#a38364',3);
      dashBox(63,y+12,624,h-24,24,'#d9c5a3',[7,8]);
      label(title,94,y+67,43,ink,'left',850,488);
      if(close){box(606,y+34,57,57,19,'#f5e9d2');icon('close',635,y+62,34);a.hit('close',594,y+22,80,80);}
      c.save();c.setLineDash([7,7]);path([[86,y+116],[664,y+116]],'#cfb998',2);c.restore();
    }
    function row(x,y,w,name,value){
      label(name,x,y,26,muted);label(value,x+w,y,28,ink,'right',770);path([[x,y+26],[x+w,y+26]],'#e8dac2',1.5);
    }
    function badge(id,x,y,r=28){
      const st=C.stickerById[id];
      dot(x,y+3,r+3,'#cfb997');dot(x,y,r+3,cream);dot(x,y,r,st.gold?'#ad702c':'#608978');
      dot(x,y,r-3,st.gold?'#ffdc78':'#d4ead8');label(st.icon,x,y,Math.round(r*1.1),ink,'center',900);
    }
    function record(a){
      const s=a.save,elapsed=S.dayNumber(a.day())-S.dayNumber(s.first)+1;
      ticket(a,67,1200,'试玩记录');label('试玩编号',95,235,26,muted);label('№ '+s.number,650,235,45,green,'right',850);
      const returning=s.arrivals.some(d=>S.dayNumber(d)===S.dayNumber(s.first)+1);
      const lines=[['首次试玩',s.first],['今天是第几天','第 '+Math.max(1,elapsed)+' 天'],['实际玩过 / 打开次数',s.days.length+' 天 / '+s.opens+' 次'],
        ['第二天回来过',returning?'是':'尚未记录'],['前台游玩时间',(s.seconds/60).toFixed(1)+' 分钟'],['开始 / 合盖局数',s.starts+' / '+s.finishes],
        ['旅行次数 / 最远到站',s.trips+' 趟 / 第 '+s.farthest+' 站'],['单箱最高分 / 最高连爆',s.bestScore+' / ×'+s.highest],
        ['再刷一批贴纸',s.ads.refresh+' 次'],['应急安检心',s.ads.heart+' 次'],['加开今日特快箱',s.ads.express+' 次'],
        ['包裹加小鱼干 / 手账补盖或加急',s.ads.parcel+' / '+s.ads.journal],['总里程 / 已启封城市',s.meta.totalKm+' km / '+s.meta.unlockedCities.length+' 座'],['累计日戳',s.meta.dailyJournal.stampedDates.length+' 枚'],
        ['旧版 · 换神秘物件',s.ads.mystery+' 次'],['旧版 · 本关分数 ×2',s.ads.double+' 次'],['旧版 · 加开今日箱',s.ads.extra+' 次']];
      lines.forEach(([k,v],n)=>row(95,293+n*52,558,k,v));
      label('截下这张行李单，发给邀请你试玩的人。',375,1208,23,green,'center');
    }
    function album(a){
      const s=a.save,start=a.albumPage*5;ticket(a,164,1010,'反应图鉴');
      if(a.albumPage===Math.ceil(C.reactions.length/5)){
        label('行李贴纸收藏  '+s.collection.length+' / 10',98,320,30,green);
        C.stickers.forEach((st,i)=>{
          const x=103+(i%2)*288,y=425+Math.floor(i/2)*118,owned=s.collection.includes(st.id);
          if(owned)badge(st.id,x+26,y);else dot(x+26,y,26,'#d9cdb8');
          label(owned?st.name:'未收集',x+66,y,25,owned?ink:muted);
        });
      }else{
        label('已发现 '+s.found.length+' / '+C.reactions.length,96,319,29,green);
        C.reactions.slice(start,start+5).forEach((r,i)=>{
          const y=411+i*128,found=s.found.includes(r.id),shadow=found?'':'-shadow';
          sticker(r.a+shadow,122,y,62,70,-.09);sticker((r.b==='*'?'apple':r.b)+shadow,182,y+4,62,70,.08);
          label(found?r.name:'？',241,y-19,29,ink);label(found?r.line:r.clue,241,y+22,23,muted,'left',550,400);
          path([[96,y+61],[652,y+61]],'#e2d1b3',1.5);
        });
      }
      button(a,'album-page',182,1050,386,70,'第 '+(a.albumPage+1)+' / '+(1+Math.ceil(C.reactions.length/5))+' 页　›');
    }
    function daily(a){
      const day=a.day(),L=C.daily(day);ticket(a,291,734,'今日旅程');
      icon('sun',375,493,66,'#c48842');label(day,375,570,43,ink,'center',850);
      label('同一只 5 × 4 行李箱 · 一箱定成绩',375,647,28,green,'center');
      L.initial.forEach((id,i)=>{const x=157+i*264;badge(id,x,726,22);label(C.stickerById[id].name,x+36,726,23,ink);});
      button(a,'daily-open',110,830,530,86,a.save.dailyRun?.date===day?'查看今日行李':'打开今日行李','gold','sun');
    }
    function settings(a){
      ticket(a,326,693,'设置');button(a,'sound',102,531,546,72,a.save.sound?'声音　开':'声音　关');
      button(a,'records',102,635,546,72,'试玩记录','green','book');
      button(a,'tutorial',102,739,546,72,'重新看新手教学','paper');
      button(a,'lids',102,837,546,62,'箱盖贴纸盒');
      label(a.storageOK?'进度已保存在这台设备':'本地存档暂不可用，退出前请截图',375,947,26,muted,'center');
    }
    function journey(a){
      const t=a.trip;ticket(a,205,900,t.date?'今日行李单':'环游行李单');
      label(t.date?t.date:'一趟五站 · 已到第 '+(t.index+1)+' 站',98,379,33,green);
      label('已存入 '+t.total+' 分    ·    安检心 '+t.hearts+' 颗',98,446,27,ink);
      label(t.stickers.length?'随身贴纸':'过站后，可以免费选一张贴纸。',98,536,28,muted);
      t.stickers.forEach((id,i)=>{const y=582+i*57;badge(id,126,y,21);label(C.stickerById[id].name,167,y,25);label(C.stickerById[id].desc,632,y,21,muted,'right',600,270);});
      button(a,t.date?'story':'close',108,887,534,70,t.date?'回到五站旅行':'继续这一趟','green','bag');
      if(!t.date)button(a,'restart',207,982,336,57,'重新出发');
    }
    function restart(a){
      ticket(a,415,491,'重新出发');label('这趟的贴纸和摆法会收起，图鉴会保留。',375,616,26,ink,'center');
      button(a,'new',115,714,520,75,'收起行李，另开一趟','gold');
    }
    function shop(a){
      const t=a.trip,r=t.run.end;ticket(a,145,1040,'候机小摊',false);
      label('第 '+(t.index+1)+' 站过关   '+('★'.repeat(r.stars))+'   '+r.score+' 分',375,312,31,green,'center',800);
      label('免费带走一张，后面每一站都生效',375,378,28,ink,'center');
      t.offers.forEach((id,i)=>{
        const st=C.stickerById[id],y=449+i*158;
        box(93,y+5,564,133,20,'#ceba94');box(93,y,564,133,20,st.gold?'#ffecac':'#eef4e5',st.gold?'#b9853b':'#b1c5a8');
        badge(id,155,y+65,37);label(st.name,220,y+39,33,ink,'left',850);label(st.gold?'稀有金':'普通',628,y+38,21,st.gold?'#97601a':muted,'right');
        label(st.desc,220,y+88,24,muted,'left',600,409);a.hit('pick:'+id,93,y,564,133);
      });
      if(S.canAd(t,'refresh',a.save))button(a,'ad-refresh',179,960,392,63,'再刷一批（余 '+Math.min(2-t.refreshes,S.J.remaining(a.save.meta,'refresh'))+' 次）','paper','play');
      label('下一站 · '+C.byId[t.route[t.index+1]].name,375,1100,25,green,'center');
    }
    function reason(a){
      const e=a.run.end;
      if(e.smell)return '榴莲熏晕了 '+e.smell+' 个邻居，试试给它套上袜子';
      if(e.wake)return '闹钟吓懵了胖橘，冰块和袜子都能消音';
      return '起点传得不够远，试着把好邻居接到绿线上';
    }
    function retry(a){
      ticket(a,311,698,'还差 '+(a.L.targets[0]-a.run.end.score)+' 分',false);
      label('安检心 −1　·　还剩 '+a.trip.hearts+' 颗',375,503,35,'#ad5244','center',800);
      label(reason(a),375,609,27,ink,'center',600,559);label('摆法已保留，挪一格就能再试。',375,694,25,muted,'center');
      button(a,'retry',110,807,530,87,'微调一下','green','bag');
    }
    function postcard(a){
      const t=a.trip,r=a.run.end,won=r.stars>0;
      ticket(a,128,1074,t.date?'今日登机明信片':'环游旅行明信片',false);
      box(598,161,66,60,15,'#ecdfc9');icon('gear',631,191,32);a.hit('settings',592,151,80,79);
      label(t.date?t.date+'  ·  '+a.L.name:won?'五站环游 · 抵达第 5 站':'旅途留影 · 到达第 '+(t.index+1)+' 站',375,307,29,green,'center',750);
      sticker('cat',157,418,104,105,-.14);
      c.save();c.translate(592,417);c.rotate(.15);
      box(-45,-52,90,105,9,'#e8efdd','#9cb29b',2);dashBox(-38,-45,76,91,6,'#a3b59b',[4,4]);
      icon(t.date?'sun':'bag',0,-10,43,green);label(t.date?'今日':(t.index+1)+' / 5',0,27,20,green,'center',750);c.restore();
      label(String(S.cardTotal(t)),375,417,86,ink,'center',900);label('本趟总分',375,493,26,muted,'center');
      row(106,575,538,'最高连爆','×'+t.peak);row(106,640,538,'新发现的反应',t.newFound.length+' 个');
      label('随身贴纸',107,719,26,muted);if(!t.stickers.length)label('还没领到贴纸',630,719,25,muted,'right');
      t.stickers.forEach((id,i)=>{const cols=t.stickers.length>4?3:2;const x=130+(i%cols)*(554/cols),y=780+Math.floor(i/cols)*66;
        badge(id,x,y,19);label(C.stickerById[id].name,x+28,y,23,ink,'left',700,cols===3?140:224);});
      if(!won)label('还差 '+(a.L.targets[0]-r.score)+' 分 · '+reason(a),375,904,22,'#a94d3c','center',600,572);
      const actions=[];
      if(S.canAd(t,'heart',a.save))actions.push(['ad-heart','应急安检心 +1（今日余 '+S.J.remaining(a.save.meta,'heart')+'）','play']);
      if(S.canAd(t,'express',a.save))actions.push(['ad-express','特快箱 +300 km（余 1）','play']);
      if(!actions.length&&!t.date)actions.push(['daily','打开今日旅程','sun']);
      actions.forEach(([id,name,ic],i)=>{const w=actions.length===1?520:269,x=actions.length===1?115:97+i*285;
        button(a,id,x,953,w,64,name,'paper',ic);});
      const km=t.receipt??(t.date?0:S.J.storyKm(S.cardTotal(t),won,t.gifts));
      const flight=Math.max(0,1-(a.t-(a.postcardAt||0))/950);
      label('环游 '+a.save.meta.totalKm+' km',375,249,24,green,'center',850);
      if(flight>0&&t.receipt)label('+'+km+' km',375+95*Math.sin(flight*Math.PI),249+280*flight,26,green,'center',850);
      label('+'+km+' km 旅行里程',375,531,24,green,'center',850);
      button(a,'desk',94,1060,272,76,'回到手账桌','green');
      button(a,t.date?'story':'new',380,1060,272,76,t.date?'回到五站旅行':'再出发一趟','gold');
    }
    function finale(a){
      const s=a.show,r=a.run.end,lesson=a.L.lesson;
      const roll=Math.max(0,Math.min(1,(s.time-s.rushAt-55)/(s.stampAt-s.rushAt-55)));
      const age=Math.max(0,s.time-s.stampAt),v=Math.min(1,age/(s.duration-s.stampAt));
      const score=Math.floor(r.score*(1-Math.pow(1-roll,1.55)));
      c.save();c.translate(375,575);
      const pop=age>0?Math.max(0,1-age/330)*.095:0;
      c.scale(1+pop,1+pop);
      box(-260,-173,520,346,34,cream,'#bd8a46',5);
      label(lesson||roll<1?'本箱总分':r.stars?'准予出发':'还差 '+(a.L.targets[0]-r.score)+' 分',
        0,-118,37,roll<1||r.stars?green:coral,'center',900);
      floatingLabel(String(score),0,-34,87,roll<1?ink:'#a65816',1);
      if(lesson&&roll===1)label('学会了：'+lesson.takeaway,0,58,29,green,'center',850,468);
      if(!lesson)for(let i=0;i<3;i++){
        const stamped=i<s.stamps,stampAge=age-160-i*180;
        const slam=stamped?1+.72*Math.max(0,1-stampAge/170):1;
        trophy((i-1)*74,58,26*slam,stamped);
      }
      if(s.waiting)label('轻点屏幕继续',0,122,26,green,'center',850);
      c.restore();
      if(roll===1&&r.stars&&!s.waiting)for(let i=0;i<36;i++){
        const ang=i*2.399,dist=215+v*(116+i%6*33),x=375+Math.cos(ang)*dist,y=575+Math.sin(ang)*dist+110*v*v;
        c.save();c.translate(x,y);c.rotate(ang+v*5);c.globalAlpha*=1-v*.85;
        if(lesson||i%4)box(-5,-10,10,20,2,[gold,coral,'#8fbda5','#91cbdc'][i%4]);else trophy(0,0,10);c.restore();
      }
    }
    function render(a,t,view={x:0,y:0,w:750,h:1334}){
      function shade(color){c.fillStyle=color;c.fillRect(view.x,view.y,view.w,view.h);}
      c.save();c.save();c.beginPath();c.rect(0,0,750,1334);c.clip();paper();a.hits=[];if(a.desk)pages.desk(a);else play(a,t);c.restore();
      if(a.show){
        a.hits=[];
        if(a.show.finale){shade('rgba(80,52,31,.33)');finale(a);}
      }
      if(a.panel){
        a.hits=[];shade('rgba(55,40,32,.49)');
        ({...pages,settings,records:record,journey,restart,album,daily,shop,retry,postcard}[a.panel])(a);
        if(!a.desk&&['shop','retry'].includes(a.panel))button(a,'desk',44,42,162,55,'← 手账桌');
      }
      if(a.ad){
        a.hits=[];shade('rgba(55,40,32,.49)');ticket(a,461,376,'试玩版',false);
        label('这里将来是广告',375,651,40,ink,'center',800);
        label(Math.max(1,Math.ceil((3000-a.ad.elapsed)/1000))+' 秒后领取奖励',375,744,29,green,'center');
      }
      c.restore();
    }
    return {render};
  }
  return {geometry,position,create};
});