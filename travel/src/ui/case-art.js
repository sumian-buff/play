(function(root,make){
  if(typeof module==='object')module.exports=make(require('../../data/cities'),require('../engine/rules'),require('../ui/packing-input'),require('../ui/reaction-show'));
  else root.TravelCaseArt=make(root.TravelData,root.TravelRules,root.TravelGesture,root.TravelShow);
})(this,function(C,R,P,Show){
  'use strict';
  const {grid,shapes,position}=P;
  const ink='#4a302b',cream='#fff9ea',muted='#876d58',green='#317b69',gold='#ffcb4d',coral='#ee8264',tau=2*Math.PI;
  const pockets=new WeakMap();
  function stitchedPockets(L){
    if(pockets.has(L))return pockets.get(L);
    const tiles=new Set(L.pockets.map(([x,y])=>x+','+y));
    for(const p of L.windows||[])tiles.delete(p.join(','));
    const patches=[];
    for(let y=0;y<L.h;y++)for(let x=0;x<L.w;x++){
      if(!tiles.has(x+','+y))continue;
      let w=1,h=1;
      while(tiles.has((x+w)+','+y))w++;
      while(Array.from({length:w},(_,i)=>tiles.has((x+i)+','+(y+h))).every(Boolean))h++;
      for(let j=0;j<h;j++)for(let i=0;i<w;i++)tiles.delete((x+i)+','+(y+j));
      patches.push([x,y,w,h]);
    }
    pockets.set(L,patches);return patches;
  }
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
  const outlines=Object.fromEntries(Object.entries(shapes).map(([type,rotations])=>[type,outlineOf(rotations[0])]));

  function create(d,images){
    const c=d.c;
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

    function sticker(type,x,y,w,h,angle=0,zoom=1,alpha=1,sx=1,sy=1){
      const image=images[type];if(!image)return;
      const legacy={soda:.315,fish:2.15,durian:.67,cat:1.05,clock:1,apple:1,sock:.90,ice:1.1};
      const aspect=legacy[type];
      const scale=aspect?Math.min(w*Math.max(1,1/aspect),h*Math.max(1,aspect))/image.width:Math.min(w/image.width,h/image.height);
      const width=image.width*scale*zoom,height=image.height*scale*zoom;
      c.save();c.globalAlpha*=alpha;c.translate(x,y);c.rotate(angle);c.scale(sx,sy);
      c.drawImage(image,-width/2,-height/2,width,height);c.restore();
    }
    function icon(type,x,y,size,color){
      c.save();c.translate(x,y);for(let i=0;i<6;i++){c.rotate(tau/6);path([[0,0],[0,-size*.42]],color,2);path([[-size*.12,-size*.27],[0,-size*.15],[size*.12,-size*.27]],color,2);}c.restore();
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
    function suitcase(L,d){
      const g=grid(L),x=g.x-36,y=g.y-33,w=g.w+72,h=g.h+66;
      box(x+3,y+13,w,h,51,'rgba(103,69,46,.17)');
      box(x,y,w,h,49,grad(y,h,L.city==='suzhou'?['#ffd39a','#efa759','#bf7046']:['#ffe498','#ffd15d','#f3ab3b']),'#9f6533',5);
      box(x+8,y+7,w-16,h-16,43,null,'#ffe8a0',4);
      box(g.x-9,g.y-9,g.w+18,g.h+18,25,'#bb833d','#b47a3a',3);
      box(g.x-3,g.y-3,g.w+6,g.h+6,22,grad(g.y,g.h,L.city==='suzhou'?['#abb4a4','#e1decd','#b4b9a9']:['#e6cba2','#f8e7c8','#edd5af']),'#a37c50',2);
      c.save();box(g.x-2,g.y-2,g.w+4,g.h+4,22);c.clip();
      for(let i=0;i<64;i++)path([[g.x-20,g.y+i*14],[g.x+g.w+10,g.y+i*14-115]],'rgba(252,247,222,.24)',1.5);
      c.setLineDash([3,9]);
      for(let u=1;u<L.w;u++)path([[g.x+u*g.cell,g.y],[g.x+u*g.cell,g.y+g.h]],'rgba(142,107,69,.28)',1.7);
      for(let v=1;v<L.h;v++)path([[g.x,g.y+v*g.cell],[g.x+g.w,g.y+v*g.cell]],'rgba(142,107,69,.28)',1.7);
      c.restore();
      for(const [u,v] of L.sun)box(g.x+u*g.cell+3,g.y+v*g.cell+3,g.cell-6,g.cell-6,12,'rgba(255,200,90,.33)');
      stitchedPockets(L).forEach((p,i)=>pocketPatch(g,p,i));
      for(const [u,v] of L.windows||[]){
        const x=g.x+u*g.cell+3,y=g.y+v*g.cell+3,w=g.cell-6;
        box(x,y,w,w,6,'#b79471','#745c46',4);
        for(let i=0;i<3;i++){
          const a=(i+1)*w/4;path([[x+a,y+7],[x+a,y+w-7]],'#705d4a',3);
          path([[x+7,y+a],[x+w-7,y+a]],'#705d4a',3);
        }
        d.leaf(x+w/2,y+w/2,1.35,.3);
      }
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
      const base=shapes[it.type][0],rotated=shapes[it.type][p.r],cell=g.cell;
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
      const length=g.cell*(e.window ? .88 : .28),bad=e.points<0,color=bad?'#be463b':live?'#ffa70d':'#228760';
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
    function hand(x,y){
      c.save();c.translate(x,y);c.rotate(-.25);
      c.beginPath();c.moveTo(-4,-2);c.lineTo(-4,-23);c.quadraticCurveTo(2,-32,7,-23);c.lineTo(8,-7);
      c.quadraticCurveTo(28,-14,29,3);c.lineTo(26,18);c.quadraticCurveTo(15,35,-1,20);c.lineTo(-15,5);c.quadraticCurveTo(-18,-5,-10,-3);c.closePath();
      c.fillStyle='#fffaf0';c.fill();c.lineWidth=3;c.strokeStyle=ink;c.stroke();c.restore();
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
    function comboCounter(s){
      const tier=Math.min(3,Math.floor(s.combo/5));
      const pop=Math.max(0,1-(s.time-s.comboAt)/340),flash=Math.max(0,1-(s.time-s.tierAt)/580);
      const colors=['#226a52','#b86512','#a74113','#934361'];
      c.save();c.translate(375,181);c.scale(1+pop*.23+flash*.12,1+pop*.23+flash*.12);
      if(flash){
        c.save();c.globalAlpha*=flash;
        for(let i=0;i<12;i++){
          const ang=i*tau/12,away=1-flash;
          star(Math.cos(ang)*(64+away*94),Math.sin(ang)*(24+away*26),7+flash*7,i%2?gold:coral,ang,4);
        }
        c.restore();
      }
      floatingLabel('×'+s.combo,0,0,53+3*s.combo+3*tier,colors[tier],1);
      c.restore();
    }

    function trophy(x,y,r,on=true){star(x,y+2,r,'#b78b4a');star(x,y,r,on?gold:'#ddd0b9');if(on)dot(x-r*.15,y-r*.27,r*.12,'#fff7ce');}
    function finale(s){
      const r=s.result;
      const roll=Math.max(0,Math.min(1,(s.time-s.rushAt-55)/(s.stampAt-s.rushAt-55)));
      const age=Math.max(0,s.time-s.stampAt),v=Math.min(1,age/(s.duration-s.stampAt));
      const score=Math.floor(r.score*(1-Math.pow(1-roll,1.55)));
      c.save();c.translate(375,575);
      const pop=age>0?Math.max(0,1-age/330)*.095:0;
      c.scale(1+pop,1+pop);
      box(-260,-173,520,346,34,cream,'#bd8a46',5);
      label(roll<1?'本箱总分':r.stars?'装箱盖章':'本箱成绩',
        0,-118,37,roll<1||r.stars?green:coral,'center',900);
      floatingLabel(String(score),0,-34,87,roll<1?ink:'#a65816',1);
      for(let i=0;i<3;i++){
        const stamped=i<s.stamps,stampAge=age-160-i*180;
        const slam=stamped?1+.72*Math.max(0,1-stampAge/170):1;
        trophy((i-1)*74,58,26*slam,stamped);
      }
      if(s.waiting)label('轻点屏幕继续',0,122,26,green,'center',850);
      c.restore();
      if(roll===1&&r.stars&&!s.waiting)for(let i=0;i<36;i++){
        const ang=i*2.399,dist=215+v*(116+i%6*33),x=375+Math.cos(ang)*dist,y=575+Math.sin(ang)*dist+110*v*v;
        c.save();c.translate(x,y);c.rotate(ang+v*5);c.globalAlpha*=1-v*.85;
        if(i%4)box(-5,-10,10,20,2,[gold,coral,'#8fbda5','#91cbdc'][i%4]);else trophy(0,0,10);c.restore();
      }
    }

    function packedPose(L,it,p){
      const pos=position(L,it,p),id=parseInt(it.id,16),copy=L.pieces.slice(0,id).filter(o=>o.type===it.type).length;
      const tilt=({ice:-9,soda:7,cat:-3,fish:-6,apple:-8,sock:13,durian:-9,clock:9})[it.type]??(id%2?8:-7);
      return {it,p,x:pos.x+Math.sign(tilt)*(3+id%3),y:pos.y+(id*5%9)-4,
        angle:p.r*Math.PI/2+(copy%2?-1:1)*tilt*Math.PI/180,sx:1,sy:1,zoom:1,alpha:1};
    }
    function marks(e,actor,target,contact,k,cell,t){
      const [,kind,,,,,accent]=Show.style(e);
      const reply=Math.max(0,(k-.35)/.65),x=target.x,y=target.y;
      if(e.window){
        const [u,v]=e.cells,dx=v[0]-u[0],dy=v[1]-u[1],travel=Math.min(1,k/.52);
        for(let i=0;i<4;i++){
          const f=Math.max(0,travel-i*.085);
          star(contact.x+(f-.5)*dx*cell,contact.y+(f-.5)*dy*cell-8*Math.sin(f*Math.PI),10-i*1.5,'#fff0a5',0,4);
        }
        if(k>.22&&k<.8)d.leaf(contact.x,contact.y-12,1.3,k*2);
      }
      if(k<.19)return;
      if(k>.29&&k<.54){
        const f=(k-.29)/.25;c.save();c.globalAlpha*=1-f;
        star(contact.x,contact.y,15+39*f,kind==='frost'?'#e2fbff':'#ffe8a0',f*.45,7);c.restore();
      }
      if((actor.it.id===e.from||k>=.35)&&['pour','drunk','frost','smell','bubble'].includes(kind)){
        for(let i=0;i<8;i++){
          const f=Math.max(0,Math.min(1,(k-.19)*2.3-i*.055));
          if(f===0||f===1)continue;
          const px=actor.x+(x-actor.x)*f,py=actor.y+(y-actor.y)*f-22*Math.sin(f*Math.PI)+Math.sin(i*4)*5;
          const tone=kind==='frost'?'#c5f6ff':kind==='smell'?'#abc375':kind==='pour'?'#c9b86d':'#eaaa55';
          dot(px,py,kind==='smell'?10+8*f:4+i%3*2,tone);
        }
      }
      if(k<.35)return;
      if(kind==='drunk'){
        for(const sign of [-1,1]){
          dot(x+sign*cell*.20,y+cell*.08,cell*.083,'rgba(214,100,77,.68)');
          path([[x+sign*cell*.30,y+cell*.06],[x+sign*cell*.49,y+cell*(.05+.20*reply)]],'#bd7242',5);
        }
        for(let i=0;i<3;i++)star(x+Math.cos(t*.007+i*2)*cell*.35,y-cell*.40+Math.sin(t*.007+i*2)*8,6,gold,0,4);
      }else if(kind==='topping'){
        for(let i=0;i<3;i++){
          const f=(reply+i/3)%1,px=x+(i-1)*cell*.18,py=y-cell*(.1+.4*f);
          path([[px,py],[px-5,py-9],[px+4,py-17],[px,py-28]],'#fff5db',3);
        }
        c.save();c.translate(x,y+cell*.08);c.scale(1,.25);c.beginPath();c.arc(0,0,cell*(.13+.32*reply),0,tau);c.strokeStyle='#d29b52';c.lineWidth=4;c.stroke();c.restore();
      }else if(['pluck','fan','canopy'].includes(kind)){
        for(let i=0;i<3;i++){
          const f=(reply+i/3)%1,px=actor.x+(x-actor.x)*f,py=actor.y+(y-actor.y)*f-30*Math.sin(f*Math.PI);
          if(kind==='pluck')label(i%2?'♪':'♫',px,py,23+i*3,'#865a83','center',800);
          else path([[px-9,py+8],[px,py+3],[px+8,py-6]],'#91b59a',3);
        }
      }else if(kind==='frost'){
        if(target.it.type==='soda')frostBottle(x,y,cell,target.angle,t);
        for(let i=0;i<4;i++){const a=i*tau/4+reply*.6;icon('snow',x+Math.cos(a)*cell*.38,y+Math.sin(a)*cell*.38,22,'#ecffff');}
      }else if(kind==='wrap')sticker('sock',x,y-cell*.18,cell*.76,cell*.86,.2,1,.80);
      else if(kind==='claw'){
        for(const sign of [-1,1])path([[x+sign*28,y-21],[x+sign*(10+12*reply),y],[x+sign*27,y+9]],'#ba5945',5);
      }else if(kind==='smell'){
        for(const sign of [-1,1]){const pts=[];for(let i=0;i<24;i++)pts.push([x+sign*17+Math.cos(i*.5)*i*.4,y+Math.sin(i*.5)*i*.4]);path(pts,'#5a743f',3);}
      }else if(kind==='ring'){
        for(const side of [-1,1])path([[actor.x+side*31,actor.y-18],[actor.x+side*47,actor.y-31],[actor.x+side*42,actor.y-10],[actor.x+side*58,actor.y-22]],coral,4);
      }else if(kind==='knead'){
        for(let i=0;i<2;i++){const px=x+(i?1:-1)*15,py=y+8*Math.sin(k*32+i*3);dot(px,py,7,'#bd926e');for(let j=-1;j<=1;j++)dot(px+j*6,py-8,3,'#bd926e');}
      }else if(kind==='eat'){
        for(let i=0;i<4;i++)dot(contact.x+Math.cos(i*2)*22*reply,contact.y-12-Math.sin(i+1)*18*reply,4,'#dfa662');
      }else if(kind==='bubble'){
        for(let i=0;i<5;i++){const f=(i/5+reply)%1;dot(x+Math.sin(i*3)*cell*.29,y-f*cell*.65,3+5*(1-f),'#f6be64');}
      }else if(kind==='game'||kind==='petal'){
        for(let i=0;i<4;i++){
          const a=i*tau/4+reply*.9;
          if(kind==='game')star(x+Math.cos(a)*cell*.37,y+Math.sin(a)*cell*.37,9,'#e4b65d',a,4);
          else d.leaf(x+Math.cos(a)*cell*.32,y+Math.sin(a)*cell*.32,.7,a);
        }
      }
      if(reply<.86)label(accent,x+cell*.28,y-cell*(.32+.12*reply),23,kind==='frost'?'#41879a':'#935634','center',850);
    }
    function actors(L,b,ui,r,t){
      const g=grid(L),s=ui.show,drag=ui.drag,beat=s?.beats[s.index],e=beat&&s.time<beat.end?beat.e:null;
      const poses=new Map();
      for(const it of L.pieces){
        const moving=drag?.it.id===it.id,p=moving?(drag.ok?drag.candidate:null):b.placed[it.id];
        if(p){const pose=packedPose(L,it,p);if(moving)pose.alpha=.85;poses.set(it.id,pose);}
      }
      let actor,target,contact;
      if(e){
        actor=poses.get(e.from);target=poses.get(e.to);
        if(actor.it.type!==Show.style(e)[0])[actor,target]=[target,actor];
        const [[u,v],[x,y]]=e.cells;contact={x:g.x+(u+x+1)*g.cell/2,y:g.y+(v+y+1)*g.cell/2};
        for(const pose of [actor,target]){
          const dx=contact.x-pose.x,dy=contact.y-pose.y,dist=Math.hypot(dx,dy)||1;
          const m=Show.movement(e,pose===actor,s.phase,[dx/dist,dy/dist],pose.it.id===e.from);
          pose.x+=m.x;pose.y+=m.y;pose.sx*=m.sx;pose.sy*=m.sy;pose.angle+=m.angle;
        }
        if(s.phase<.35){const source=poses.get(e.from);dot(source.x,source.y,g.cell*(.43+.08*Math.sin(s.phase/.35*Math.PI)),'rgba(255,217,88,.53)');}
      }
      const lit=new Set(),protectedIds=new Set(),blocked=new Set();
      if(s)for(const fired of s.beats){
        if(fired.impactAt>s.time)break;
        if(fired.kind==='start')lit.add(b.start);
        if(fired.kind==='wave'){lit.add(fired.e.from);lit.add(fired.e.to);}
        if(fired.kind==='guard')protectedIds.add(fired.e.to);
        if(fired.kind==='block')blocked.add(fired.e.to);
        const growth=fired.e?.growth;if(!growth)continue;
        const cat=poses.get(growth.cat),fish=poses.get(growth.fish),k=Math.min(1,(s.time-fired.impactAt)/(fired.end-fired.at)/.35);
        const dx=fish.x-cat.x,dy=fish.y-cat.y;
        cat.x+=dx*k*.24;cat.y+=dy*k*.24;cat.zoom*=1+.21*k;
        fish.x-=dx*k;fish.y-=dy*k;fish.zoom*=1-k;fish.alpha*=1-k;
        for(const [u,v] of R.cellsOf(fish.it,fish.p)){
          const px=g.x+(u+.5)*g.cell,py=g.y+(v+.5)*g.cell;
          dot(px,py+4,10,'#c3884d');for(let i=-1;i<=1;i++)dot(px+i*11,py-9+Math.abs(i)*4,4,'#c3884d');
        }
      }
      for(const p of poses.values()){
        if(p.alpha<=0)continue;
        const sh=shapes[p.it.type][0],angle=p.angle+(s?0:Math.sin(t*.0018+p.x)*.016);
        const start=beat?.kind==='start'&&p.it.id===b.start,bounce=start?Math.sin(s.phase*Math.PI):0;
        if(lit.has(p.it.id)&&!blocked.has(p.it.id))dot(p.x,p.y,g.cell*.46,'rgba(252,211,98,.28)');
        sticker(p.it.type,p.x,p.y-bounce*10,sh.w*g.cell,sh.h*g.cell,angle,p.zoom*(p.it.type==='cat'?.92:1.055)*(1+bounce*.15),p.alpha,p.sx,p.sy);
        if(protectedIds.has(p.it.id)||blocked.has(p.it.id)){
          const bad=blocked.has(p.it.id),x=p.x+g.cell*.27,y=p.y-g.cell*.27;
          dot(x,y,13,bad?'#b04d40':green);label(bad?'×':'护',x,y,19,cream,'center',800);
        }
        if(!s){
          for(const [x,y] of R.cellsOf(p.it,p.p))d.hit('piece',g.x+x*g.cell,g.y+y*g.cell,g.cell,g.cell,p.it.id);
          const [x,y]=R.cellsOf(p.it,p.p)[0],bx=g.x+(x+.8)*g.cell,by=g.y+(y+.18)*g.cell;
          if(p.it.id===b.start){dot(bx,by,16,gold);label('ϟ',bx,by,28,ink,'center',900);}
          else if(L.fixed[p.it.id]){dot(bx,by,6,'#b89766');dot(bx-1,by-1,2,'#f8dfad');}
        }
      }
      if(s){
        if(e&&s.phase>=.35)connection(g,e,s.phase,true);
        if(e)marks(e,actor,target,contact,s.phase,g.cell,t);
        floatScores(s,g,poses);
      }else{
        const edges=[...r.events,...r.guards,...r.penalties];
        if(drag?.conflict)edges.push(drag.conflict);
        for(const event of edges)connection(g,event,(t%900)/900,false);
      }
    }
    function board(L,b,ui,r,t,guide){
      const g=grid(L),s=ui.show,dg=ui.drag;
      suitcase(L,d);
      if(guide&&!dg&&!ui.observe&&!s)footprint(g,guide.it,guide.p,true);
      if(dg?.candidate)footprint(g,dg.it,dg.candidate,dg.ok);
      actors(L,b,ui,r,t);
      if(dg&&!dg.ok){const sh=shapes[dg.it.type][0];sticker(dg.it.type,dg.x,dg.y,sh.w*g.cell,sh.h*g.cell,dg.r*Math.PI/2,1,.78);}
      if(s&&s.time<300){const fold=Math.sin(Math.PI*s.time/300);box(g.x-10,g.y-10,g.w+20,Math.max(1,(g.h+20)*fold),24,grad(g.y,g.h,['#ffe08a','#eab451']),'#b68445',3);}
    }
    return {board,hand,sticker,comboCounter,finale};
  }
  return {create};
});
