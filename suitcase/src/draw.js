(function(root,make){
  if(typeof module==='object')module.exports=make(require('./content'),require('./rules'),require('./save'));
  else root.BagDraw=make(root.BagContent,root.BagRules,root.BagSave);
})(this,function(C,R,S){
  'use strict';
  const ink='#4a302b',cream='#fff9ea',muted='#876d58',green='#317b69',gold='#ffcb4d',coral='#ee8264',tau=2*Math.PI;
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
      c.save();c.translate(71,61);c.rotate(-.12);box(-26,-24,52,48,12,'#f8c55b','#795133',3);icon('bag',0,0,32);c.restore();
      label('活物收纳箱',110,63,47,ink,'left',900);
      label('♥'.repeat(t.hearts)+'♡'.repeat(2-t.hearts),601,60,34,'#be5747','right');
      box(626,33,73,60,20,cream,'#d6c4a8');icon('gear',662,62,32);a.hit('settings',620,22,88,82);
      label(t.date?L.name:'第 '+(t.index+1)+' / 5 站  ·  '+L.name,52,122,31,ink,'left',850,470);
      label(Object.keys(a.run.placed).length+' / '+L.pieces.length+' 件',694,123,24,muted,'right');
      let energy=r.score,charge=r.score,combo=r.combo;
      if(s){
        const played=s.beats.slice(0,s.index+1);
        const rolling=played.reduce((n,b)=>n+(b.kind==='start'?r.startup:0)+b.events.reduce((v,e)=>v+e.points+(e.branchBonus||0),0),0);
        combo=Math.max(0,...played.map(b=>Math.max(b.kind==='start'?1:0,...b.events.map(e=>e.combo))));
        const rush=Math.min(1,Math.max(0,(s.time-s.rushAt)/480));
        energy=s.time>=s.rushAt?r.score:Math.max(0,rolling);
        charge=Math.min(r.score,L.targets[2])*(1-(1-rush)*(1-rush));
      }
      label((s?'本箱得分  ':'预计得分  ')+energy,53,165,28,green,'left',850);
      label((s?'⚡ 连爆 ×':'⚡ 预计连爆 ×')+combo,696,165,28,green,'right',850);
      const x=56,y=193,w=635,max=L.targets[2],progress=Math.min(1,charge/max);
      box(x,y,w,16,8,'#ddceb3');if(progress)box(x,y,w*progress,16,8,grad(y,16,['#98d58f','#3c956d']));
      L.targets.forEach((v,i)=>{
        const at=x+w*v/max;path([[at,y-4],[at,y+18]],'#98703d',2);
        label('★'.repeat(i+1)+' '+v,at,y+34,19,charge>=v?'#906023':muted,i===2?'right':'center',750);
      });
    }
    function sticker(type,x,y,w,h,angle=0,scale=1,alpha=1){
      if(!images[type])return;
      // Files have identical canvases. Draw their natural ratio; rotation changes only the packing orientation.
      const aspect={soda:.315,fish:2.15,durian:.67,cat:1.05,clock:1,apple:1,sock:.90,ice:1.1}[type.split('-')[0]];
      const side=Math.min(w*Math.max(1,1/aspect),h*Math.max(1,aspect))*scale;
      c.save();c.globalAlpha*=alpha;c.translate(x,y);c.rotate(angle);c.drawImage(images[type],-side/2,-side/2,side,side);c.restore();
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
    function reactionMarks(event,pos,cell,phase,t){
      const {x,y}=pos,up=y-cell*.29,wave=Math.sin(phase*Math.PI);
      if(['chill','hush','slush','coolfish'].includes(event.id))snow(x,y,cell*(.8+wave*.2),t);
      if(['spritz','bump','ring'].includes(event.id)){
        for(let i=0;i<7;i++){
          const k=(phase+i/7)%1,px=x+Math.sin(i*3.8+k)*cell*.32,py=up-k*cell*.53;
          dot(px,py,3+(1-k)*6,'#edb457');dot(px-1,py-2,2,'#fffde1');
        }
      }
      if(event.id==='smell'||event.id==='wrap'){
        for(let i=0;i<3;i++){
          const px=x+(i-1)*14; c.beginPath();c.moveTo(px,up+10);
          c.bezierCurveTo(px-22,up-5,px+24,up-16,px+Math.sin(t*.006+i)*8,up-26-wave*14);
          c.lineWidth=5;c.strokeStyle=event.id==='smell'?'#97a56e':'#83b693';c.stroke();
        }
      }
      if(event.id==='wake'||event.id==='ring'){
        for(const sign of [-1,1])path([[x+sign*23,up],[x+sign*30,up-12],[x+sign*37,up-9],[x+sign*44,up-22]],coral,4);
      }
      if(['pillow','snack','feast'].includes(event.id)){
        label(event.id==='pillow'?'z Z':'♥',x+cell*.21,up-wave*20,27,event.id==='pillow'?muted:coral,'center',850);
      }
    }
    function hand(x,y){
      c.save();c.translate(x,y);c.rotate(-.25);
      c.beginPath();c.moveTo(-4,-2);c.lineTo(-4,-23);c.quadraticCurveTo(2,-32,7,-23);c.lineTo(8,-7);
      c.quadraticCurveTo(28,-14,29,3);c.lineTo(26,18);c.quadraticCurveTo(15,35,-1,20);c.lineTo(-15,5);c.quadraticCurveTo(-18,-5,-10,-3);c.closePath();
      c.fillStyle='#fffaf0';c.fill();c.lineWidth=3;c.strokeStyle=ink;c.stroke();c.restore();
    }
    function board(a,t){
      const L=a.L,g=geometry(L),d=a.drag,s=a.show,r=predicted(a);
      const beat=s?.beats[s.index],now=beat?.events||[],prior=s?s.beats.slice(0,s.index+1).flatMap(b=>b.events):[];
      suitcase(a);
      if(L.guide){
        for(const it of L.pieces){
          if(a.run.placed[it.id])continue;
          const p=R.tutorialSnap(L,a.run.placed,it,L.guide[it.type][0][0],L.guide[it.type][0][1],0);
          if(!p)continue;
          const sh=R.shapes[it.type][0],pos=packedPose(L,it,p);
          sticker(it.type+'-shadow',pos.x,pos.y,sh.w*g.cell*.86,sh.h*g.cell*.86,pos.angle,1,.17);
        }
      }
      if(d?.moved&&d.candidate)footprint(g,d.it,d.candidate,d.ok);
      for(const it of L.pieces){
        const moving=d?.moved&&d.it.id===it.id;
        const p=moving?(d.ok?d.candidate:null):a.run.placed[it.id];if(!p)continue;
        const eaten=prior.find(e=>e.fish===it.id);
        if(eaten&&!now.includes(eaten))continue;
        const fat=prior.some(e=>e.cat===it.id);
        const active=now.some(e=>e.to===it.id||e.from===it.id)||(beat?.kind==='start'&&r.starts.includes(it.id));
        const bounce=active?Math.sin(s.phase*Math.PI):0;
        const pos=packedPose(L,it,p),sh=R.shapes[it.type][0];
        let {x,y}=pos,zoom=(fat?1.15:1)+bounce*.13;
        if(eaten){
          const cat=L.pieces.find(q=>q.id===eaten.cat),target=packedPose(L,cat,a.run.placed[cat.id]);
          x+=(target.x-x)*s.phase;y+=(target.y-y)*s.phase;zoom*=1-s.phase;
        }
        // Mark the cat's new occupied cells so the next arrow visibly leaves the swallowed fish.
        if(fat)for(const e of prior.filter(e=>e.cat===it.id)){
          const fish=L.pieces.find(q=>q.id===e.fish);
          for(const [u,v] of R.cellsOf(fish,a.run.placed[fish.id])){
            box(g.x+u*g.cell+7,g.y+v*g.cell+7,g.cell-14,g.cell-14,24,'rgba(238,165,59,.4)');
            const px=g.x+(u+.5)*g.cell,py=g.y+(v+.5)*g.cell;
            dot(px,py+4,9,'#c3884d');
            for(let n=-1;n<=1;n++)dot(px+n*10,py-9+Math.abs(n)*4,4,'#c3884d');
          }
        }
        const angle=pos.angle+Math.sin(t*.0018+it.id.length+x)*.018;
        sticker(it.type,x,y-bounce*8,sh.w*g.cell,sh.h*g.cell,angle,zoom*packedScale,moving?.85:1);
        if(it.type==='soda'&&(s?prior:r.events).some(e=>e.id==='chill'&&(e.to===it.id||e.from===it.id))){
          frostBottle(x,y,g.cell,angle,t);snow(x,y,g.cell,t);
        }
        if(!s||beat?.kind==='start'){
          const slot=a.run.starts.indexOf(it.id),can=L.station>=3||a.slot===1;
          if(slot>=0||(can&&!s)){
            const [u,v]=R.cellsOf(it,p)[0],bx=g.x+(u+.80)*g.cell,by=g.y+(v+.21)*g.cell;
            dot(bx,by,slot>=0?19:15,slot>=0?gold:cream);label(slot===1?'ϟ₂':'ϟ',bx,by,slot>=0?31:25,slot>=0?ink:green,'center',900);
            if(can&&!s&&!moving)a.hit('spark:'+it.id,bx-24,by-24,48,48);
          }
        }
      }
      const edges=s?now:[...r.penalties,...r.events];
      for(const e of edges)connection(g,e,s?s.phase:(t%900)/900,Boolean(s));
      if(s&&s.time<300){
        const fold=Math.sin(Math.PI*s.time/300);
        box(g.x-10,g.y-10,g.w+20,Math.max(1,(g.h+20)*fold),24,grad(g.y,g.h,['#ffe08a','#eab451']),'#b68445',3);
      }
      if(s&&s.time<s.rushAt)for(const [i,e] of now.entries()){
        const it=L.pieces.find(q=>q.id===e.to),pos=packedPose(L,it,a.run.placed[it.id]);
        reactionMarks(e,pos,g.cell,s.phase,t);
        const [[u,v],[x,y]]=e.cells,xx=g.x+(u*.4+x*.6+.5)*g.cell,yy=g.y+(v*.4+y*.6+.5)*g.cell;
        const amount=e.points+(e.branchBonus||0);
        floatingLabel(amount?(amount>0?'+':'')+amount:'防护',xx,yy-23-30*s.phase-(i%2)*17,
          27+Math.min(21,e.combo*1.4),amount<0?'#b44638':green,Math.min(1,(1-s.phase)*4));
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
      }else label('轻点旋转 · 拖动装箱',388,1019,21,muted,'center');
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
      if(!left.length){icon('bag',310,1088,38,green);label('全员到齐',345,1089,31,green);}
    }
    function strip(a,t){
      const d=a.drag,s=a.show,r=predicted(a),beat=s?.beats[s.index];
      let words=a.L.station===1?'把冰块拖到汽水旁，沿绿箭头接力':a.L.station===2?'袜子贴榴莲能封住臭气，再沿绿箭头接力':'点行李上的小闪电，可以换起爆点';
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
      if(s){
        words='搭扣合上了…';
        if(beat?.kind==='guard')words='防护先行 · '+beat.events.map(e=>e.name).filter((n,i,v)=>v.indexOf(n)===i).join(' / ');
        if(beat?.kind==='block')words='红叉断链 · '+beat.events[0].name+'，扣 '+(-beat.events.reduce((n,e)=>n+e.points,0))+' 分';
        if(beat?.kind==='start')words='⚡ 起点点亮  +50';
        if(beat?.kind==='wave'){
          const e=beat.events[beat.events.length-1];
          const branch=e.branchBonus?'  分叉 +250':'';
          words=(beat.events.length>1?'同环 '+beat.events.length+' 条 · ':'')+e.name+'  '+e.base+' × '+e.combo+(e.factor>1?' ×1.5':'')+branch;
        }
        if(s.time>=s.rushAt)words=r.bonus?'跳跳糖收尾  +'+r.bonus+' 分':'出发能量正在入账';
      }
      box(46,923,658,56,17,r.penalties.length&&!s?'#f9e2d6':'#e6efdc','#d9c3a0');
      label(words,375,951,25,ink,'center',750,615);
    }
    function play(a,t){
      const s=a.show,beat=s?.beats[s.index];
      c.save();
      if(beat?.kind==='wave'&&s.time<s.rushAt){
        const strength=Math.min(11,beat.events[beat.events.length-1].combo*.72)*Math.sin(Math.PI*s.phase);
        c.translate(Math.sin(t*.065)*strength,Math.cos(t*.083)*strength*.65);
      }
      header(a);board(a,t);strip(a,t);tray(a,t);
      const sealText=s?'引爆中…':a.ready?'💥 合盖引爆':'合盖 · 还差 '+a.loose().length+' 件';
      button(a,'seal',46,1171,658,79,sealText,a.ready?'gold':'quiet','bag');
      const nav=[['journey','bag','行程贴纸'],['album','book','反应图鉴'],['daily','sun','今日旅程']];
      nav.forEach(([key,ic,title],i)=>{const x=58+i*225;icon(ic,x+23,1294,32,green);label(title,x+48,1294,24,ink);a.hit(key,x-12,1264,214,62);});
      if(a.L.guide&&!a.run.placed.p1&&!a.drag&&!a.panel&&!s){
        const ice=a.L.pieces.find(it=>it.type==='ice'),[u,v]=a.L.guide.ice[0];
        const end=position(a.L,ice,{x:u,y:v,r:0}),k=Math.max(0,Math.min(1,((t%3000)-400)/1500)),ease=k*k*(3-2*k);
        const x=375-(a.loose().length-1)*75.5;hand(x+(end.x-x)*ease,1090+(end.y-1090)*ease);
      }
      c.restore();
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
      const s=a.save,elapsed=S.dayNumber(S.dateKey())-S.dayNumber(s.first)+1;
      ticket(a,67,1200,'试玩记录');label('试玩编号',95,235,26,muted);label('№ '+s.number,650,235,45,green,'right',850);
      const returning=s.arrivals.some(d=>S.dayNumber(d)===S.dayNumber(s.first)+1);
      const lines=[['首次试玩',s.first],['今天是第几天','第 '+Math.max(1,elapsed)+' 天'],['实际玩过 / 打开次数',s.days.length+' 天 / '+s.opens+' 次'],
        ['第二天回来过',returning?'是':'尚未记录'],['前台游玩时间',(s.seconds/60).toFixed(1)+' 分钟'],['开始 / 合盖局数',s.starts+' / '+s.finishes],
        ['旅行次数 / 最远到站',s.trips+' 趟 / 第 '+s.farthest+' 站'],['单箱最高分 / 最高连爆',s.bestScore+' / ×'+s.highest],
        ['再刷一批贴纸',s.ads.refresh+' 次'],['应急安检心',s.ads.heart+' 次'],['加开今日特快箱',s.ads.express+' 次'],
        ['旧版 · 换神秘物件',s.ads.mystery+' 次'],['旧版 · 本关分数 ×2',s.ads.double+' 次'],['旧版 · 加开今日箱',s.ads.extra+' 次']];
      lines.forEach(([k,v],n)=>row(95,312+n*62,558,k,v));
      label('截下这张行李单，发给邀请你试玩的人。',375,1208,23,green,'center');
    }
    function album(a){
      const s=a.save,start=a.albumPage*5;ticket(a,164,1010,'反应图鉴');
      if(a.albumPage===3){
        label('行李贴纸收藏  '+s.collection.length+' / 10',98,320,30,green);
        C.stickers.forEach((st,i)=>{
          const x=103+(i%2)*288,y=425+Math.floor(i/2)*118,owned=s.collection.includes(st.id);
          if(owned)badge(st.id,x+26,y);else dot(x+26,y,26,'#d9cdb8');
          label(owned?st.name:'未收集',x+66,y,25,owned?ink:muted);
        });
      }else{
        label('已发现 '+s.found.length+' / 15',96,319,29,green);
        C.reactions.slice(start,start+5).forEach((r,i)=>{
          const y=411+i*128,found=s.found.includes(r.id),shadow=found?'':'-shadow';
          sticker(r.a+shadow,122,y,62,70,-.09);sticker((r.b==='*'?'apple':r.b)+shadow,182,y+4,62,70,.08);
          label(found?r.name:'？',241,y-19,29,ink);label(found?r.line:r.clue,241,y+22,23,muted,'left',550,400);
          path([[96,y+61],[652,y+61]],'#e2d1b3',1.5);
        });
      }
      button(a,'album-page',182,1050,386,70,'第 '+(a.albumPage+1)+' / 4 页　›');
    }
    function daily(a){
      const day=S.dateKey(),L=C.daily(day);ticket(a,291,734,'今日旅程');
      icon('sun',375,493,66,'#c48842');label(day,375,570,43,ink,'center',850);
      label('同一只 5 × 4 行李箱 · 一箱定成绩',375,647,28,green,'center');
      L.initial.forEach((id,i)=>{const x=157+i*264;badge(id,x,726,22);label(C.stickerById[id].name,x+36,726,23,ink);});
      button(a,'daily-open',110,830,530,86,a.save.dailyRun?.date===day?'查看今日行李':'打开今日行李','gold','sun');
    }
    function settings(a){
      ticket(a,368,587,'设置');button(a,'sound',102,531,546,72,a.save.sound?'声音　开':'声音　关');
      button(a,'records',102,635,546,72,'试玩记录','green','book');
      label(a.storageOK?'进度已保存在这台设备':'本地存档暂不可用，退出前请截图',375,813,26,muted,'center');
    }
    function journey(a){
      const t=a.trip;ticket(a,205,900,t.date?'今日行李单':'环游行李单');
      label(t.date?t.date:'一趟五站 · 已到第 '+(t.index+1)+' 站',98,379,33,green);
      label('已存入 '+t.total+' 分    ·    安检心 '+t.hearts+' 颗',98,446,27,ink);
      label(t.stickers.length?'随身贴纸':'过站后，可以免费选一张贴纸。',98,536,28,muted);
      t.stickers.forEach((id,i)=>{const y=605+i*68;badge(id,126,y,21);label(C.stickerById[id].name,167,y,25);label(C.stickerById[id].desc,632,y,21,muted,'right',600,270);});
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
      if(S.canAd(t,'refresh'))button(a,'ad-refresh',179,960,392,63,'再刷一批（余 '+(2-t.refreshes)+' 次）','paper','play');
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
      t.stickers.forEach((id,i)=>{const x=136+(i%2)*279,y=780+Math.floor(i/2)*66;
        badge(id,x,y,19);label(C.stickerById[id].name,x+31,y,24,ink);});
      if(!won)label('还差 '+(a.L.targets[0]-r.score)+' 分 · '+reason(a),375,904,22,'#a94d3c','center',600,572);
      const actions=[];
      if(S.canAd(t,'heart'))actions.push(['ad-heart','领 1 颗应急安检心','play']);
      if(S.canAd(t,'express'))actions.push(['ad-express','加开今日特快箱','play']);
      if(!actions.length&&!t.date)actions.push(['daily','打开今日旅程','sun']);
      actions.forEach(([id,name,ic],i)=>{const w=actions.length===1?520:269,x=actions.length===1?115:97+i*285;
        button(a,id,x,953,w,64,name,'paper',ic);});
      button(a,t.date?'story':'new',112,1060,526,76,t.date?'回到五站旅行':'再出发一趟','gold','bag');
    }
    function finale(a){
      const v=a.show.finishPhase,r=a.run.end;c.save();c.translate(375,575);
      const k=Math.min(1,v*4),sc=.8+.2*k+.15*Math.sin(k*Math.PI);c.scale(sc,sc);c.rotate(-.035);
      box(-207,-117,414,234,38,cream,'#bd8a46',5);
      label(r.stars?'准予出发':'还差 '+(a.L.targets[0]-r.score)+' 分',0,-65,44,r.stars?green:coral,'center',900);
      label(r.score+' 分',0,6,60,ink,'center',900);for(let i=0;i<3;i++)trophy((i-1)*53,76,23,i<r.stars);
      c.restore();
      if(r.stars)for(let i=0;i<46;i++){
        const ang=i*2.399,dist=140+v*(120+i%6*34),x=375+Math.cos(ang)*dist,y=575+Math.sin(ang)*dist+130*v*v;
        c.save();c.translate(x,y);c.rotate(ang+v*5);
        if(i%4)box(-5,-10,10,20,2,[gold,coral,'#8fbda5','#91cbdc'][i%4]);else trophy(0,0,10);c.restore();
      }
    }
    function render(a,t,view={x:0,y:0,w:750,h:1334}){
      function shade(color){c.fillStyle=color;c.fillRect(view.x,view.y,view.w,view.h);}
      c.save();c.save();c.beginPath();c.rect(0,0,750,1334);c.clip();paper();a.hits=[];play(a,t);c.restore();
      if(a.show){
        a.hits=[];
        if(a.show.finale){shade('rgba(80,52,31,'+.33*Math.min(1,a.show.finishPhase*12)+')');finale(a);}
      }
      if(a.panel){
        a.hits=[];shade('rgba(55,40,32,.49)');
        ({settings,records:record,journey,restart,album,daily,shop,retry,postcard}[a.panel])(a);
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
