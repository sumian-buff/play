(function(root,make){
  if(typeof module==='object')module.exports=make(require('./content'),require('./rules'),require('./save'));
  else root.BagDraw=make(root.BagContent,root.BagRules,root.BagSave);
})(this,function(C,R,S){
  'use strict';
  const ink='#4a302b',cream='#fff9ea',muted='#876d58',green='#317b69',gold='#ffcb4d',coral='#ee8264',tau=2*Math.PI;
  function geometry(L){
    const cell=594/L.w;return {x:78,y:561-cell*L.h/2,cell,w:594,h:cell*L.h};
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
    function header(a){
      c.save();c.translate(68,71);c.rotate(-.12);box(-28,-25,56,51,12,'#f8c55b','#795133',3);icon('bag',0,0,34);c.restore();
      label('活物收纳箱',113,73,55,ink,'left',900);
      box(626,42,73,62,21,'#fffaf0','#d6c4a8');icon('gear',662,72,32);a.hit('settings',620,33,88,82);
      path([[48,129],[701,129]],'#d7c3a1',2);
      const L=a.L;
      box(48,157,120,45,10,green);label(L.id==='daily'?'今日行李':'第 '+String(L.id).padStart(2,'0')+' 箱',108,180,23,'#fff9dd','center',700);
      const count=Object.keys(a.run.placed).length+' / '+L.pieces.length+' 件';
      textStyle(24,650,'right');
      const countLeft=696-c.measureText(count).width,iconLeft=countLeft-14-28;
      label(L.name,186,180,40,ink,'left',850,iconLeft-186-16);
      icon('bag',iconLeft+14,180,28,muted);label(count,696,180,24,muted,'right',650);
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
    function connection(a,e,phase=1,preview=false){
      const pos=id=>{const it=a.L.pieces.find(it=>it.id===id),p=a.drag?.it.id===id&&a.drag?.candidate?a.drag.candidate:a.run.placed[id];return it&&p?packedPose(a.L,it,p):null;};
      const p=pos(e.from),q=pos(e.to);if(!p||!q)return;
      const tone=e.points<0?'#918884':preview?'#66bd91':'#ffca43';
      const cx=(p.x+q.x)/2+(q.y-p.y)*.22,cy=(p.y+q.y)/2-(q.x-p.x)*.22;
      c.save();c.lineCap='round';
      c.beginPath();c.moveTo(p.x,p.y);c.quadraticCurveTo(cx,cy,q.x,q.y);
      const golden=!preview&&e.points>0;
      if(golden){c.strokeStyle='rgba(255,204,61,.36)';c.lineWidth=22;c.stroke();}
      if(preview)c.setLineDash([6,9]);
      c.strokeStyle=tone;c.lineWidth=preview?6:10;c.stroke();
      if(golden){c.strokeStyle='#ffefaf';c.lineWidth=3;c.stroke();}
      const k=Math.min(1,phase),j=1-k,ax=j*j*p.x+2*j*k*cx+k*k*q.x,ay=j*j*p.y+2*j*k*cy+k*k*q.y;
      dot(ax,ay,preview?8:14,'#fffbdb');star(ax,ay,preview?13:23,tone,.2,4);c.restore();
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
      if(['spritz','bump','ring','lucky'].includes(event.id)){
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
      const L=a.L,g=geometry(L),d=a.drag,show=a.show;
      suitcase(a);
      if(L.id===1&&!a.run.placed.p1&&!d?.candidate){
        const s=g.cell;dashBox(g.x+s+7,g.y+8,s-14,s-16,32,'#977854',[9,9]);
        if(!d){c.save();c.globalAlpha=.24+.10*Math.sin(t*.003);sticker('ice',g.x+1.5*s,g.y+s*.5,s*.78,s*.78,-.12);c.restore();}
      }
      if(d?.moved&&d.candidate){
        footprint(g,d.it,d.candidate,d.ok);
      }
      const current=show&&show.index>=0?show.events[show.index]:null;
      const history=show?show.events.slice(0,show.index+1):[];
      const pred=d?.moved&&d.ok?d.reactions:(a.flash&&a.flash.until>t?a.flash.events:[]);
      const painted=show?history:(d?.moved?d.projected:a.idleEvents);
      for(const it of L.pieces){
        const p=a.run.placed[it.id];if(!p||(d?.moved&&d.it.id===it.id))continue;
        const pos=packedPose(L,it,p),sh=R.shapes[it.type][0];
        const eaten=history.find(e=>e.id==='feast'&&e.from===it.id);
        if(eaten&&current?.key!==eaten.key)continue;
        const isActive=current&&(current.to===it.id||current.from===it.id),beat=isActive?Math.sin(Math.PI*show.phase):0;
        const fat=history.some(e=>e.id==='feast'&&e.to===it.id);
        let x=pos.x,y=pos.y,sc=(fat?1.12:1)+beat*.11;
        if(eaten){const to=L.pieces.find(q=>q.id===eaten.to),end=packedPose(L,to,a.run.placed[to.id]);x+=(end.x-x)*show.phase;y+=(end.y-y)*show.phase;sc*=1-show.phase;}
        const isCold=painted.some(e=>e.id==='chill'&&e.to===it.id);
        if(isCold){
          const frost=c.createRadialGradient(x,y,3,x,y,g.cell*.75);frost.addColorStop(0,'#e5feff');frost.addColorStop(1,'rgba(150,225,242,0)');
          dot(x,y,g.cell*.75,frost);
        }
        const sway=Math.sin(t*.0017+Number(it.id.slice(1))*1.7);
        const nudge=pred.some(e=>e.to===it.id)&&!show?Math.sin(t*.012)*3:0;
        const angle=pos.angle+sway*.019,drawY=y+sway*1.8-beat*8;
        sticker(it.type,x+nudge,drawY,sh.w*g.cell,sh.h*g.cell,angle,packedScale*sc);
        if(isCold){frostBottle(x+nudge,drawY,g.cell*packedScale*sc,angle,t);snow(x,y,g.cell,t);}
        if(a.run.mystery?.id===it.id)star(x+g.cell*.24,y-g.cell*.26,16,gold,t*.001,4);
        if(current?.to===it.id&&current.points<0)for(let i=0;i<3;i++)dot(x-22+i*16,y-g.cell*.36-beat*12,6+i*2,'#b5bf89');
      }
      for(const e of pred.slice(0,3))if(!show){
        connection(a,e,(t%900)/900,true);
        const it=L.pieces.find(o=>o.id===e.to),p=d?.it.id===it.id&&d.ok?d.candidate:a.run.placed[it.id];
        if(p&&(d?.it.id!==it.id||!d.moved))reactionMarks(e,packedPose(L,it,p),g.cell,(t%850)/850,t);
      }
      if(current)connection(a,current,show.phase);
      if(show&&show.time<460){
        const fold=Math.sin(Math.PI*show.time/460);
        box(g.x-12,g.y-11,g.w+24,Math.max(1,(g.h+22)*fold),24,grad(g.y,g.h,['#ffe08a','#eab451']),'#b68445',3);
        if(fold>.65){dashBox(g.x+1,g.y+1,g.w-2,g.h*fold-8,18,'#aa7947');icon('bag',375,g.y+g.h*.4,62,'#b78345');}
      }
      if(current&&!show.finale){
        const intensity=Math.sin(Math.PI*show.phase),n=show.index;
        const target=L.pieces.find(it=>it.id===current.to),p=packedPose(L,target,a.run.placed[target.id]);
        reactionMarks(current,p,g.cell,show.phase,t);
        for(let i=0;i<9;i++){const angle=i*tau/9+n,rad=25+show.phase*65;star(p.x+Math.cos(angle)*rad,p.y+Math.sin(angle)*rad,Math.max(1,intensity*10),i%2?gold:'#fff4cf',angle,4);}
        floatingLabel((current.points>0?'+':'')+current.points,p.x,Math.max(g.y+22,p.y-g.cell*.35-25*show.phase),32,current.points>0?green:muted,Math.min(1,(1-show.phase)*3));
        c.save();c.translate(375,Math.max(235,g.y-16));c.rotate(-.045);
        const highCombo=current.points>0&&current.combo>=4;
        if(highCombo){const zoom=1+Math.min(6,current.combo-3)*.023+intensity*.035;c.scale(zoom,zoom);}
        const w=196+intensity*8;box(-w/2,-25,w,51,16,current.points<0?'#ddd4c8':'#ffcf58','#9c723a',3);
        if(highCombo){for(const side of [-1,1])star(side*(w/2-15),side*4,8+intensity*3,'#fff8d3',.2,4);}
        label(current.points<0?'被熏到了':'连爆 ×'+current.combo,0,1,32,ink,'center',900);c.restore();
      }
      if(!show&&a.flash?.until>t&&a.flash.events.length){
        const e=a.flash.events[0],age=1-(a.flash.until-t)/1000,at=a.L.pieces.find(o=>o.id===e.to);
        if(at&&a.run.placed[at.id]){
          const pos=packedPose(a.L,at,a.run.placed[at.id]);
          floatingLabel(e.points>0?'×'+e.combo:'唉…',pos.x,pos.y-26-Math.max(0,age)*45,46,e.points>0?green:muted,Math.min(1,(1-age)*3));
        }
      }
    }
    function tray(a,t){
      const left=a.loose(),pages=Math.max(1,Math.ceil(left.length/4));
      box(46,992,658,160,25,'#faefda','#dbc6a4',2);label('待装行李',70,1019,24,muted,'left',800);
      if(!a.run.started&&!a.run.mystery&&!a.run.end){
        box(246,998,208,42,17,'#fff8e6','#d3b986');icon('play',269,1019,20,'#926b42');
        label('换神秘物件',360,1019,23,'#805c3d','center',750);a.hit('ad-mystery',243,995,216,48);
      }
      if(pages>1){label((a.trayPage+1)+' / '+pages+'  ›',675,1019,24,green,'right');a.hit('page',560,993,130,51);}
      const visible=left.slice(a.trayPage*4,a.trayPage*4+4);
      visible.forEach((it,i)=>{
        const x=375+(i-(visible.length-1)/2)*151,y=1084+(i%2?2:-2);
        if(a.drag?.moved&&a.drag.it.id===it.id)return;
        const r=a.run.angles[it.id]||0;
        sticker(it.type,x,y,112,79,r*Math.PI/2+C.items[it.type].tilt*.014+Math.sin(t*.002+i)*.035,1);
        label(a.name(it),x,1133,20,a.run.mystery?.id===it.id?green:ink,'center',700);
        a.hit('piece:'+it.id,x-67,1041,134,110);
      });
      if(!left.length){icon('bag',310,1088,38,green);label('全员到齐',345,1089,31,green);}
    }
    function strip(a,t){
      const d=a.drag,show=a.show,cur=show&&show.index>=0&&show.events[show.index];
      const events=d?.moved?d.reactions:a.flash?.until>t?a.flash.events:[];
      const good=events.find(e=>e.points>0),bad=events.find(e=>e.points<0);
      let text=a.ready?'全员到齐，扣上搭扣吧':a.L.id===1?'把小冰块拖到汽水旁边':'轻点转向，拖到一起看反应';
      let color=ink,bg='#fff8e6';
      if(a.notice?.until>t)text=a.notice.text;
      if(d?.moved&&d.candidate&&!d.ok){text='有点挤，挪一挪再放';color='#6d6258';bg='#eee6d9';}
      else if(cur){text=cur.name+'  ·  '+cur.line;color=cur.points>0?green:muted;bg=cur.points>0?'#e2efd9':'#eae4da';}
      else if(good||bad){
        if(good&&bad){
          box(46,923,324,56,17,'#e1efdc','#bed2b8');box(380,923,324,56,17,'#ece7de','#cbc1b2');
          label('✦ '+good.name+' ×'+good.combo,208,951,25,green,'center',750,292);
          label(bad.name+' '+bad.points,542,951,25,'#716b63','center',750,292);
          return;
        }
        else {const e=good||bad;text=e.name+'  ·  '+e.line+(good?'  ×'+e.combo:'');}
        color=good?green:'#6d6258';bg=good?'#e1efdc':'#eae4da';
      }else if(d?.moved&&d.ok){text='这里放得下';color=green;}
      box(46,923,658,56,17,bg,'#d9c3a0',2);dot(72,951,6,color);label(text,94,951,26,color,'left',750,585);
    }
    function play(a,t){
      header(a);board(a,t);strip(a,t);tray(a,t);
      const bouncing=a.ready&&!a.show?1+Math.sin(t*.005)*.009:1;
      c.save();c.translate(375,1210);c.scale(bouncing,bouncing);c.translate(-375,-1210);
      let sealText=a.ready?'合上箱盖':'合盖 · 还差 '+a.loose().length+' 件';
      if(a.show&&!a.show.finale){
        const rolling=50*a.L.pieces.length+a.show.events.slice(0,a.show.index+1).reduce((n,e)=>n+e.points,0);
        sealText='连爆中　'+rolling+' 分';
      }else if(a.run.end)sealText='整箱签收';
      button(a,'seal',46,1171,658,79,sealText,a.ready?'gold':'quiet','bag');c.restore();
      const nav=[['levels','bag','选关'],['album','book','反应图鉴'],['daily','sun','今日箱子']];
      nav.forEach(([key,ic,title],i)=>{const x=65+i*222;icon(ic,x+28,1294,33,green);label(title,x+56,1294,25,ink);a.hit(key,x-12,1264,214,62);});
      if(a.L.id===1&&!a.run.placed.p1&&!a.drag&&!a.panel&&!a.show){
        const g=geometry(a.L),k=Math.max(0,Math.min(1,((t%3000)-450)/1350)),ease=k*k*(3-2*k);
        c.save();c.globalAlpha=.8;hand(402+(g.x+g.cell*1.5-387)*ease,1097+(g.y+g.cell*.55-1082)*ease);c.restore();
      }
      const d=a.drag;
      if(d?.moved){
        const shape=R.shapes[d.it.type][0],g=geometry(a.L);
        const coord=d.candidate&&d.ok?packedPose(a.L,d.it,d.candidate):{x:d.x,y:d.y,angle:d.r*Math.PI/2+C.items[d.it.type].tilt*Math.PI/180};
        sticker(d.it.type,coord.x,coord.y,shape.w*g.cell,shape.h*g.cell,coord.angle,packedScale,.90);
        if(d.ok&&d.projected.some(e=>e.id==='chill'&&e.to===d.it.id))frostBottle(coord.x,coord.y,g.cell*packedScale,coord.angle,t);
        if(d.ok)for(const e of d.reactions.filter(e=>e.to===d.it.id).slice(0,2))reactionMarks(e,coord,g.cell,(t%850)/850,t);
      }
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
    function record(a){
      const s=a.save,day=S.dateKey(),elapsed=S.dayNumber(day)-S.dayNumber(s.first)+1;
      ticket(a,146,1030,'试玩记录');label('试玩编号',95,309,26,muted);label('№ '+s.number,653,310,50,green,'right',850);
      const best=Math.max(0,...Object.values(s.best).map(b=>b.score));
      const returning=s.arrivals.some(d=>S.dayNumber(d)===S.dayNumber(s.first)+1);
      const lines=[['首次试玩',s.first],['今天是第几天','第 '+Math.max(1,elapsed)+' 天'],['实际玩过 / 打开次数',s.days.length+' 天 / '+s.opens+' 次'],
        ['第二天回来过',returning?'是':'尚未记录'],['前台游玩时间',(s.seconds/60).toFixed(1)+' 分钟'],['开始 / 合盖局数',s.starts+' / '+s.finishes],
        ['进度 / 最高分','第 '+s.unlocked+' 箱 / '+best+' 分'],['换神秘物件',s.ads.mystery+' 次'],['本关分数 ×2',s.ads.double+' 次'],['加开今日箱',s.ads.extra+' 次']];
      lines.forEach(([k,v],i)=>row(97,383+i*66,556,k,v));label('截下这张行李单，发给邀请你试玩的人。',375,1091,25,green,'center');
    }
    function levels(a){
      ticket(a,159,1008,'我的行程');
      C.levels.forEach((L,i)=>{
        const y=307+i*99,locked=L.id>a.save.unlocked,b=a.save.best[L.id];
        box(87,y,576,78,16,locked?'#f0e7d7':'#fff5dc',locked?'#e2d6c4':'#d3b588');
        label(String(i+1).padStart(2,'0'),111,y+38,29,locked?'#ae9f88':green);
        label(L.name,182,y+38,29,locked?'#a69880':ink);
        if(locked)icon('lock',624,y+38,28,'#aa9d87');else{
          for(let n=0;n<3;n++)trophy(529+n*33,y+37,13,n<(b?.stars||0));
          icon('next',633,y+39,24);a.hit('level:'+L.id,87,y,576,78);
        }
      });
    }
    function album(a){
      const s=a.save,per=7,start=a.albumPage*per;ticket(a,151,1034,'反应图鉴');
      label('已发现 '+s.found.length+' / '+C.reactions.length,96,300,27,green);
      C.reactions.slice(start,start+per).forEach((rule,i)=>{
        const y=359+i*98,found=s.found.includes(rule.id);
        const one=rule.a==='*'?'ice':rule.a,two=rule.b==='*'?'apple':rule.b;
        sticker(one+(found?'':'-shadow'),129,y,70,75,-.1);
        sticker(two+(found?'':'-shadow'),192,y+4,65,70,.12);
        label(found?rule.name:'？',253,y-12,29,found?ink:muted,'left',800);
        label(found?rule.line:'还没撞见这一幕',253,y+23,23,muted);
        path([[96,y+48],[651,y+48]],'#e2d1b3',1.5);
      });
      button(a,'album-page',189,1065,372,66,'第 '+(a.albumPage+1)+' / 2 页　›');
    }
    function daily(a){
      const day=S.dateKey(),entry=a.save.daily[day],base=C.daily(day);
      ticket(a,328,658,'今日箱子');icon('sun',375,527,86,'#c48842');
      label(day.replace(/-/g,' / '),375,608,39,ink,'center',800);
      label('今天的行李 · '+base.pieces.length+' 件',375,680,31,green,'center');
      label(entry?'今日已领 '+entry.stars+' 星，重玩可以刷分':'大家装同一箱，当天星星只领一次',375,753,26,muted,'center');
      button(a,'daily-open',108,821,534,89,entry?'查看今日行李':'打开今日箱子','gold','sun');
    }
    function settings(a){
      ticket(a,368,587,'设置');
      button(a,'sound',102,531,546,72,a.save.sound?'声音　开':'声音　关');
      button(a,'records',102,635,546,72,'试玩记录','green','book');
      label(a.storageOK?'进度已保存在这台设备':'本地存档暂不可用，退出前请截图',375,813,26,muted,'center');
    }
    function result(a){
      const r=a.run.end,L=a.L,b=a.save.best[L.id==='daily'?'d'+L.date:L.id];
      ticket(a,193,948,L.id==='daily'?'今日行李已签收':'行李已签收',false);
      box(603,225,60,60,18,'#f5e9d2');icon('gear',633,255,32);a.hit('settings',592,214,82,82);
      const center=375;
      label(L.name+'  ·  '+L.pieces.length+' 件行李',center,348,26,muted,'center');
      for(let i=0;i<3;i++)trophy(center+(i-1)*86,i===1?435:453,i===1?53:42,i<r.stars);
      label(String(r.score*(r.bonus?2:1)),center,563,89,ink,'center',900);
      label(r.bonus?'本箱总分 · 已翻倍':'本箱总分',center,636,25,muted,'center');
      box(108,688,534,86,18,'#e7efdc');
      label('本次 ×'+r.combo,135,731,28,green);label('本关最佳连爆 ×'+b.combo,615,731,27,green,'right');
      const note=L.id==='daily'?((r.awarded?'今日领取 '+r.awarded+' 颗星':'今天的星星已领取')+' · 明天换新箱'):
        r.stars<3?'三星目标 '+L.targets[1]+' 分':'图鉴已发现 '+a.save.found.length+' / '+C.reactions.length+' 种反应';
      label(note,center,817,26,muted,'center');
      if(!r.bonus)button(a,'ad-double',193,857,364,58,'本关分数 ×2','paper','play');
      else label('翻倍奖励已领取',center,888,24,green,'center');
      button(a,L.id==='daily'?'ad-extra':L.id===8?'daily':'next',101,953,548,81,L.id==='daily'?(a.run.nextExtra?'继续加开的今日箱':'再来一个今日箱子'):L.id===8?'打开今日箱子':'打开下一箱','gold',L.id==='daily'?'play':'bag');
      label('重新装这箱',239,1082,26,green,'center');a.hit('replay',111,1045,247,76);
      label('返回行程',507,1082,26,green,'center');a.hit('levels',381,1045,252,76);
    }
    function finale(a){
      const v=a.show.finishPhase,r=a.run.end;
      c.save();c.translate(375,590);
      const pop=Math.min(1,v*4),scale=1-.14*(1-pop)+.12*Math.sin(pop*Math.PI);c.scale(scale,scale);
      for(let i=0;i<18;i++){const ang=i*tau/18+v*.1;polygon([[Math.cos(ang)*103,Math.sin(ang)*103],[Math.cos(ang-.04)*222,Math.sin(ang-.04)*222],[Math.cos(ang+.04)*222,Math.sin(ang+.04)*222]],'#ffdc77');}
      box(-201,-115,402,230,49,cream,'#c79045',5);label('整箱签收！',0,-58,46,ink,'center',900);
      label(r.score+' 分',0,16,65,green,'center',900);
      for(let i=0;i<r.stars;i++)trophy((i-(r.stars-1)/2)*40,81,18);
      c.restore();
      for(let i=0;i<32;i++){
        const ang=i*2.399,dist=130+v*(130+i%6*25);
        star(375+Math.cos(ang)*dist,590+Math.sin(ang)*dist+100*v*v,6+i%5*2,[gold,coral,'#a8d3b4',cream][i%4],ang+v*3,4);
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
        ({settings,records:record,levels,album,daily,result}[a.panel])(a);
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
