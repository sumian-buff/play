(function(root,make){
  if(typeof module==='object')module.exports=make(require('../../data/cities'),require('../engine/rules'),require('../ui/packing-input'),require('../ui/reaction-show'));
  else root.TravelCaseArt=make(root.TravelData,root.TravelRules,root.TravelGesture,root.TravelShow);
})(this,function(C,R,P,Show){
  'use strict';
  const {grid,shapes,position}=P;
  const ink='#4a302b',cream='#fff9ea',muted='#876d58',green='#317b69',gold='#ffcb4d',coral='#ee8264',tau=2*Math.PI;
  // Percent coordinates traced from the cutout alpha. They use the same frame as the image.
  const frostOutlines={
    soda:[[48,1],[56,2],[59,5],[60,9],[58,15],[58,19],[65,42],[64,48],[65,60],[62,75],[64,91],[61,96],
      [53,98],[46,98],[40,97],[37,94],[35,91],[37,75],[35,59],[36,52],[35,43],[42,17],[39,8],[42,3]],
    apple:[[68,1],[77,2],[82,4],[88,8],[92,14],[92,18],[91,20],[86,21],[82,23],[86,27],[90,33],
      [94,43],[96,54],[92,70],[87,79],[82,86],[76,91],[68,96],[60,98],[52,98],[48,96],[37,98],[31,96],
      [26,93],[16,85],[8,72],[4,58],[4,48],[7,40],[14,27],[22,20],[33,16],[44,17],[46,8],[50,3],[55,2],[60,5]],
    durian:[[51,1],[56,2],[58,5],[58,8],[55,13],[58,14],[59,17],[62,18],[63,22],[65,23],[67,24],[66,29],
      [69,31],[69,36],[71,38],[72,40],[71,43],[75,46],[75,51],[79,53],[79,56],[77,60],[80,63],[81,66],
      [77,70],[79,72],[79,75],[75,78],[75,83],[70,85],[70,90],[68,91],[64,92],[61,96],[57,96],[55,98],
      [50,98],[48,99],[46,98],[43,98],[40,95],[36,95],[34,92],[31,91],[29,88],[26,86],[26,82],[23,81],
      [22,79],[22,75],[19,72],[21,68],[20,65],[20,63],[22,61],[20,56],[23,52],[21,50],[21,47],[25,42],
      [24,38],[29,33],[28,28],[33,24],[33,19],[38,18],[39,14],[44,14],[45,4]],
    milk:[[74,0],[82,1],[86,3],[86,7],[81,17],[94,24],[100,32],[99,35],[95,38],[91,47],[82,88],[78,94],
      [69,98],[53,100],[30,99],[21,95],[16,87],[8,44],[5,42],[4,38],[1,36],[1,31],[6,24],[21,16],
      [47,12],[52,8],[57,9],[64,14],[70,1]]
  };
  const iceLooks={soda:'frostSoda',apple:'frozenApple',durian:'frozenDurian',milk:'iceMilk'};
  const legacyAspect={soda:.315,fish:2.15,durian:.67,cat:1.05,clock:1,apple:1,sock:.90,ice:1.1};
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

    function frameSize(type,w,h){
      const image=images[type];if(!image)return;
      const aspect=legacyAspect[type];
      const scale=aspect?Math.min(w*Math.max(1,1/aspect),h*Math.max(1,aspect))/image.width:Math.min(w/image.width,h/image.height);
      return [image.width*scale,image.height*scale];
    }
    function sticker(type,x,y,w,h,angle=0,zoom=1,alpha=1,sx=1,sy=1){
      const size=frameSize(type,w,h);if(!size)return;
      const width=size[0]*zoom,height=size[1]*zoom;
      c.save();c.globalAlpha*=alpha;c.translate(x,y);c.rotate(angle);c.scale(sx,sy);
      c.drawImage(images[type],-width/2,-height/2,width,height);c.restore();
    }
    function snowflake(x,y,r,color){
      c.save();c.translate(x,y);
      for(let i=0;i<6;i++){
        c.rotate(tau/6);path([[0,0],[0,-r]],color,r*.14);
        path([[-r*.24,-r*.64],[0,-r*.44],[r*.24,-r*.64]],color,r*.12);
      }
      c.restore();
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
        box(x,y,w,w,6,'#846b55','#745c46',4);
        box(x+7,y+7,w-14,w-14,3,'#b79471','#705d4a',2);
        const r=w*.19;
        for(const [dx,dy] of [[0,-1],[-1,0],[1,0],[0,1]]){
          const cx=x+w/2+dx*w*.21,cy=y+w/2+dy*w*.21;
          const pane=[[cx,cy-r],[cx+r,cy],[cx,cy+r],[cx-r,cy]];
          polygon(pane,grad(cy-r,2*r,['#d3e6e7','#91b7c5','#608a9f']));
          path(pane,'#705d4a',3,true);
          path([[cx-r*.61,cy-r*.15],[cx-r*.15,cy-r*.61]],'rgba(255,250,225,.68)',2);
        }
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
      c.strokeStyle=ok?'rgba(255,249,206,.92)':'rgba(174,103,101,.52)';c.lineWidth=3;c.stroke();c.restore();
    }
    function heart(x,y,r){
      c.save();c.translate(x,y);c.scale(r,r);
      c.beginPath();c.moveTo(0,1);c.bezierCurveTo(-1.6,0,-1.1,-1.18,0,-.55);
      c.bezierCurveTo(1.1,-1.18,1.6,0,0,1);c.closePath();
      c.lineWidth=.18;c.strokeStyle='#fff7e6';c.stroke();c.fillStyle='#ec8c8b';c.fill();c.restore();
    }
    function frown(x,y,size,alpha=1){
      c.save();c.globalAlpha*=alpha;c.translate(x,y);c.scale(size,size);
      dot(-.68,.21,.26,'#dcecf0');dot(.66,.05,.24,'#dcecf0');
      box(-.64,-.46,1.28,.97,.37,'#fff5ed');
      path([[-.39,-.15],[-.15,-.06]],'#895664',.10);path([[.15,-.06],[.39,-.15]],'#895664',.10);
      dot(-.23,.03,.07,'#895664');dot(.23,.03,.07,'#895664');
      path([[-.15,.31],[0,.22],[.15,.31]],'#895664',.09);c.restore();
    }
    function previewEdges(ui,r,t){
      const focus=ui.drag?.it.id??(t-ui.pulseAt<1650?ui.previewId:null);
      const edges=[...r.penalties,...r.guards,...r.events],seen=new Set();
      if(ui.drag?.conflict)edges.unshift(ui.drag.conflict);
      const active=[],quiet=[];
      for(const e of edges){
        const key=e.cells.map(p=>p.join(',')).sort().join('/')+'|'+(e.points<0);
        if(seen.has(key))continue;
        seen.add(key);
        const touches=e===ui.drag?.conflict||(focus!=null&&(e.from===focus||e.to===focus));
        (touches?active:quiet).push(e);
      }
      const bright=ui.drag?1:Math.max(.25,1-(t-ui.pulseAt)/1950);
      return [...quiet.slice(0,Math.max(0,5-active.length)).map(e=>({e,alpha:.23})),
        ...active.slice(0,3).map(e=>({e,alpha:bright}))];
    }
    function connection(g,e,phase,alpha){
      const [[u,v],[x,y]]=e.cells,dx=x-u,dy=y-v;
      const mx=g.x+(u+.5+dx*.5)*g.cell,my=g.y+(v+.5+dy*.5)*g.cell;
      const bad=e.points<0,length=g.cell*(e.window?.85:.36);
      c.save();c.globalAlpha*=alpha;c.translate(mx,my);
      if(bad){
        const lift=-6-3*Math.sin(phase*tau),scale=alpha>.4?1:.76;
        c.scale(scale,scale);
        dot(-11,lift+1,10,'#dfedf0');dot(0,lift-5,15,'#eef8f6');dot(12,lift+2,10,'#dfedf0');
        dot(-20,lift+9,3.2,'#d3e5ec');dot(20,lift+8,3.2,'#d3e5ec');
        path([[-4,lift-7],[4,lift+1]],'#9c6273',2.5);path([[-4,lift+1],[4,lift-7]],'#9c6273',2.5);
      }else{
        c.rotate(Math.atan2(dy,dx));
        const count=alpha>.4?5:3;
        for(let i=0;i<count;i++){
          const f=(phase+i/count)%1,px=(2*f-1)*length,py=-11*Math.sin(f*Math.PI)+Math.sin(f*tau)*3;
          const radius=(2+4*Math.sin(f*Math.PI))*(alpha>.4?1:.75);
          if(i===0||i===3){
            dot(px,py,radius*1.45,'rgba(255,234,143,.56)');
            star(px,py,radius*1.5,'#fff6bf',.11,4);
          }else dot(px,py,radius,i%2?'#ffd567':'#9fdec0');
        }
      }
      c.restore();
    }
    function frostEdge(points){
      path(points,'rgba(130,194,211,.56)',.059,true);
      path(points,'#f5fcfd',.041,true);
    }
    function frostGlints(points){
      const n=points.length,stride=Math.max(2,Math.round(n/18));
      path(points,'rgba(151,211,228,.34)',.016,true);
      for(let i=1;i<n;i+=stride){
        const [x,y]=points[i],r=i%3===0?.012:.007;
        dot(x*1.013,y*1.013,r,'#f7ffff');
      }
      for(const [at,r] of [[.26,.047],[.76,.038]]){
        const i=Math.floor(n*at),[x,y]=points[i],a=points[(i+n-1)%n],b=points[(i+1)%n];
        const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;
        const sx=x+dy/l*.042,sy=y-dx/l*.042;
        snowflake(sx,sy,r,'#97c5d4');
        snowflake(sx-.004,sy-.005,r*.83,'#fbffff');
      }
    }
    function oval(x,y,rx,ry,fill,stroke){
      c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);
      if(fill){c.fillStyle=fill;c.fill();}
      if(stroke){c.lineWidth=.014;c.strokeStyle=stroke;c.stroke();}
    }
    function appleSlice(x,y,size){
      c.save();c.translate(x,y);c.rotate(-.43);c.scale(size,size);
      c.beginPath();c.moveTo(-.47,-.02);c.quadraticCurveTo(.04,-.65,.49,-.12);
      c.quadraticCurveTo(.25,.19,-.37,.29);c.closePath();
      c.lineWidth=.049;c.strokeStyle='#fff0d0';c.stroke();c.fillStyle=grad(-.32,.61,['#ed9a62','#bc5748']);c.fill();
      oval(-.018,-.029,.39,.145,grad(-.17,.28,['#fff0c6','#eac487']));
      oval(.10,.00,.037,.016,'#ae6e40');c.restore();
    }
    function sockWrap(type,withHeadphones){
      const clock=type==='clock',scale=clock?.83:1;
      c.save();c.translate(clock?-.023:0,clock?.238:0);c.scale(scale,scale);
      sticker('sock',0,0,1,1);
      // Clip the inserted item at the actual front edge of the knitted cuff.
      c.save();
      c.beginPath();c.moveTo(-.43,-.95);c.lineTo(.43,-.95);c.lineTo(.245,-.399);
      c.bezierCurveTo(.148,-.34,-.107,-.256,-.217,-.293);c.closePath();c.clip();
      if(clock){
        c.translate(.018,-.528);c.scale(.75,.75);
        sticker('clock',0,0,1,1);
        if(withHeadphones)headphones();
      }else sticker('durian',.033,-.448,.43,.57,-.13);
      c.restore();
      c.beginPath();c.moveTo(-.217,-.293);
      c.bezierCurveTo(-.107,-.256,.148,-.34,.245,-.399);
      c.lineCap='round';c.strokeStyle='rgba(79,49,78,.38)';c.lineWidth=.022;c.stroke();
      c.restore();
    }
    function headphones(){
      c.beginPath();c.moveTo(-.34,.07);c.bezierCurveTo(-.42,-.52,.42,-.52,.34,.07);
      c.lineWidth=.093;c.strokeStyle='#f9ebd1';c.stroke();
      c.lineWidth=.066;c.strokeStyle='#665467';c.stroke();
      c.lineWidth=.036;c.strokeStyle=grad(-.38,.51,['#bc91a8','#8b657e','#735966']);c.stroke();
      for(const side of [-1,1]){
        c.save();c.translate(side*.332,.079);c.rotate(side*.14);
        box(-.059,-.081,.118,.170,.038,grad(-.08,.17,['#ac8299','#69546b']),'#f8e6ce',.020);
        box(-.032,-.054,.064,.099,.025,grad(-.056,.107,['#efc0be','#bd889d']));
        c.restore();
      }
    }
    function glaze(){
      oval(-.02,-.137,.392,.157,grad(-.285,.28,['rgba(215,119,37,.12)','rgba(230,134,35,.34)','rgba(175,83,27,.18)']));
      for(let i=0;i<6;i++){
        const y=-.17+i*.028,x=-.36+(i%3)*.083;
        c.beginPath();c.moveTo(x,y+.032);
        c.bezierCurveTo(x+.092,y-.055,x+.24,y-.11,x+.40,y-.105);
        c.strokeStyle=i%2?'rgba(255,215,116,.69)':'rgba(216,132,39,.62)';c.lineWidth=.007+i%2*.004;c.stroke();
      }
      for(let i=0;i<21;i++){
        const a=i*2.4,f=.86-(i%4)*.16,x=Math.cos(a)*.36*f,y=-.13+Math.sin(a)*.14*f;
        dot(x,y,i%4?.006:.010,i%2?'#f7c665':'#c47b33');
        if(i%3===0)dot(x-.002,y-.004,.003,'#ffecad');
        if(i%5===0)oval(x+.016,y-.001,.016,.009,'rgba(255,237,199,.84)');
      }
    }
    // Trace the food on each cutout in image-relative coordinates, inside the porcelain rim.
    const foodCrops={
      pork:{crop:[.06,.135,.89,.655],cut:[
        [.065,.545],[.107,.445],[.18,.302],[.219,.148],[.282,.144],[.388,.17],[.515,.22],
        [.669,.26],[.796,.304],[.892,.345],[.936,.391],[.939,.426],[.906,.518],[.87,.632],
        [.819,.713],[.766,.752],[.669,.78],[.581,.775],[.394,.729],[.245,.68],[.102,.608],[.068,.575]
      ]},
      friedfish:{crop:[.075,.025,.84,.77],cut:[
        [.085,.363],[.107,.285],[.18,.208],[.23,.178],[.277,.08],[.355,.043],[.486,.032],
        [.552,.048],[.612,.107],[.648,.17],[.66,.277],[.735,.244],[.786,.266],[.836,.33],
        [.88,.413],[.907,.531],[.908,.625],[.862,.689],[.79,.734],[.692,.769],[.535,.782],
        [.412,.773],[.305,.751],[.256,.717],[.258,.642],[.295,.546],[.345,.475],[.266,.506],
        [.229,.54],[.205,.59],[.171,.606],[.117,.603],[.09,.56],[.081,.488]
      ]},
      shrimp:{crop:[.08,.11,.84,.71],cut:[
        [.09,.51],[.103,.407],[.145,.325],[.194,.273],[.268,.182],[.356,.142],[.417,.128],
        [.49,.137],[.53,.117],[.608,.142],[.683,.165],[.755,.221],[.806,.302],[.854,.375],
        [.891,.448],[.904,.55],[.875,.634],[.839,.7],[.767,.744],[.675,.776],[.584,.803],
        [.466,.801],[.358,.78],[.274,.738],[.188,.69],[.127,.622],[.093,.557]
      ]}
    };
    const toppingLayouts=[
      [],[[0,-.143,.56]],
      [[-.193,-.173,.38],[.193,-.088,.38]],
      [[-.254,-.121,.32],[0,-.184,.36],[.245,-.079,.33]]
    ];
    function topping(type,x,y,w){
      const image=images[type];if(!image)return;
      const {crop:[u,v,n,m],cut}=foodCrops[type],h=w*image.height*m/(image.width*n);
      c.save();c.translate(x,y);c.rotate(type==='pork'?-.09:.055);c.scale(w,h);
      oval(0,.13,.48,.40,'rgba(116,63,31,.22)');
      c.beginPath();
      cut.forEach(([a,b],i)=>{
        const px=(a-u)/n-.5,py=(b-v)/m-.5;
        if(i)c.lineTo(px,py);else c.moveTo(px,py);
      });
      c.closePath();c.clip();
      c.drawImage(image,u*image.width,v*image.height,n*image.width,m*image.height,-.50,-.50,1,1);
      c.restore();
    }
    function dressBowl(size,looks){
      const food=Object.keys(foodCrops).filter(type=>looks.has(type));
      c.save();c.scale(...size);
      c.beginPath();c.moveTo(-.446,-.147);
      c.bezierCurveTo(-.426,-.284,-.208,-.355,.012,-.347);
      c.bezierCurveTo(.212,-.341,.434,-.27,.445,-.139);
      c.bezierCurveTo(.437,.025,.220,.102,0,.104);
      c.bezierCurveTo(-.247,.102,-.434,.021,-.446,-.147);c.closePath();c.clip();
      if(looks.has('roe'))glaze();
      food.forEach((type,i)=>topping(type,...toppingLayouts[food.length][i]));
      c.restore();
    }
    function durianGarnish(){
      c.save();c.translate(.198,-.238);c.rotate(.26);
      oval(.023,.058,.104,.069,'rgba(162,98,46,.28)');
      oval(.003,-.014,.061,.090,grad(-.11,.18,['#ffedaf','#f0c166','#d79049']),'#e5a454');
      oval(.051,.014,.042,.058,grad(-.043,.11,['#ffe9a5','#ebaf52']));
      oval(-.013,-.046,.025,.038,'rgba(255,245,198,.77)');
      c.restore();
    }
    function scent(){
      for(const side of [-1,1]){
        const x=side*.22,y=side===1?-.41:-.49;
        c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+.09,y-.055,x-.084,y-.092,x+.02,y-.165);
        c.strokeStyle='rgba(115,128,66,.60)';c.lineWidth=.018;c.lineCap='round';c.stroke();
      }
    }
    function changedSticker(p,cell,angle,y,zoom,t){
      const type=p.it.type,art=p.it.art||type,sh=shapes[type][0],looks=p.looks;
      if(!looks?.size){sticker(art,p.x,y,sh.w*cell,sh.h*cell,angle,zoom,p.alpha,p.sx,p.sy);return;}
      const size=frameSize(art,sh.w,sh.h);if(!size)return;
      c.save();c.globalAlpha*=p.alpha;c.translate(p.x,y);c.rotate(angle);c.scale(cell*zoom*p.sx,cell*zoom*p.sy);
      const frost=looks.has(iceLooks[type])?frostOutlines[type].map(([x,y])=>[(x/100-.5)*size[0],(y/100-.5)*size[1]]):null;
      const sockClock=looks.has('sockClock');
      if(frost)frostEdge(frost);
      if(sockClock)sockWrap('clock',looks.has('headphones'));
      else if(looks.has('sockDurian')){sockWrap('durian',false);scent();}
      else sticker(art,0,0,sh.w,sh.h);
      if(looks.has('headphones')&&!sockClock)headphones();
      if(looks.has('durianMilk'))durianGarnish();
      if(looks.has('appleMilk'))appleSlice(-.183,-.235,.25);
      if(looks.has('frozenApple'))appleSlice(.204,.318,.41);
      if(looks.has('appleSoda')){
        appleSlice(.184,-.57,.30);
        for(let i=0;i<3;i++)oval(.22+i*.051,-.68-i*.079,.025-i*.003,.032-i*.005,'#fff0bd','#e1a74f');
      }
      if(looks.has('fullCat')){
        heart(-.25,-.42,.052);heart(.26,-.39,.038);
        star(-.31,.12,.037,'#fff2bd',.1,4);
      }
      if(looks.has('drunkCrab')){
        for(const side of [-1,1]){
          const x=side*size[0]*.206,y=-size[1]*.112;
          oval(x,y,.056,.030,grad(y-.031,.066,['rgba(238,109,78,.24)','rgba(213,67,65,.78)','rgba(220,79,57,.28)']));
          path([[x-.012,y+.004],[x-.006,y-.010]],'#ffc09a',.008);
          path([[x+.008,y+.008],[x+.014,y-.006]],'#ffc09a',.008);
        }
        for(let i=0;i<2;i++)star((i?1:-1)*.19,-size[1]*.54+Math.sin(t*.007+i*2)*.024,.030,'#ffdb7d',.1,4);
      }
      if(type==='noodles')dressBowl(size,looks);
      if(frost)frostGlints(frost);
      c.restore();
      if(looks.has('upset')||looks.has('sockDurian'))frown(p.x+cell*.32,y-cell*.27,13);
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
      c.save();c.translate(375,1045);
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
        const ang=i*2.399,dist=215+v*(116+i%6*33),x=375+Math.cos(ang)*dist,y=1045+Math.sin(ang)*dist+110*v*v;
        c.save();c.translate(x,y);c.rotate(ang+v*5);c.globalAlpha*=1-v*.85;
        if(i%4)box(-5,-10,10,20,2,[gold,coral,'#8fbda5','#91cbdc'][i%4]);else trophy(0,0,10);c.restore();
      }
    }

    function packedPose(L,it,p){
      const pos=position(L,it,p),id=parseInt(it.id,16),copy=L.pieces.slice(0,L.pieces.indexOf(it)).filter(o=>o.type===it.type).length;
      const tilt=({ice:-9,soda:7,cat:-3,fish:-6,apple:-8,sock:13,durian:-9,clock:9})[it.type]??(id%2?8:-7);
      return {it,p,x:pos.x+Math.sign(tilt)*(3+id%3),y:pos.y+(id*5%9)-4,
        angle:p.r*Math.PI/2+(copy%2?-1:1)*tilt*Math.PI/180,sx:1,sy:1,zoom:1,alpha:1};
    }
    function musicNote(x,y,r){
      c.save();c.translate(x,y);c.rotate(-.14);c.scale(r,r);
      oval(-.04,.29,.31,.21,'#895e83');
      path([[.21,.26],[.21,-.58],[.55,-.34]],'#895e83',.16);c.restore();
    }
    function marks(e,actor,target,contact,k,cell,t){
      const [,kind]=Show.style(e);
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
        star(contact.x,contact.y,10+19*f,kind==='frost'?'#e9fafb':'#ffedb0',f*.45,4);c.restore();
      }
      if((actor.it.id===e.from||k>=.35)&&['pour','drunk','frost','smell','bubble'].includes(kind)){
        for(let i=0;i<6;i++){
          const f=Math.max(0,Math.min(1,(k-.19)*2.3-i*.083));
          if(f===0||f===1)continue;
          const px=actor.x+(x-actor.x)*f,py=actor.y+(y-actor.y)*f-22*Math.sin(f*Math.PI)+Math.sin(i*4)*5;
          const tone=kind==='frost'?'#c5f6ff':kind==='smell'?'#abc375':kind==='pour'?'#c9b86d':'#eaaa55';
          dot(px,py,kind==='smell'?10+8*f:4+i%3*2,tone);
        }
      }
      if(k<.35)return;
      if(kind==='drunk'){
        const f=Math.sin(reply*Math.PI);star(contact.x,contact.y-12*f,4+3*f,'#ffe4a1',0,4);
      }else if(kind==='topping'){
        c.save();c.globalAlpha*=1-reply*.63;
        for(let i=0;i<2;i++){
          const side=i?1:-1,px=contact.x+side*(9+11*reply),py=contact.y-7-24*reply-i*9;
          star(px,py,5+i*2,'#ffe6ad',.1,4);dot(px-side*8,py+4,2.2,'#d29854');
        }
        c.restore();
      }else if(['pluck','fan','canopy'].includes(kind)){
        for(let i=0;i<3;i++){
          const f=(reply+i/3)%1,px=actor.x+(x-actor.x)*f,py=actor.y+(y-actor.y)*f-30*Math.sin(f*Math.PI);
          if(kind==='pluck')musicNote(px,py,14+i*2);
          else path([[px-9,py+8],[px,py+3],[px+8,py-6]],'#91b59a',3);
        }
      }else if(kind==='frost'){
        c.save();c.globalAlpha*=1-reply;
        for(const side of [-1,1])snowflake(contact.x+side*(12+12*reply),contact.y-11-22*reply,5,'#97c5d4');
        c.restore();
      }else if(kind==='claw'){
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
    }
    function actors(L,b,ui,r,t){
      const g=grid(L),s=ui.show,drag=ui.drag,beat=s?.beats[s.index],e=beat&&s.time<beat.end?beat.e:null;
      const poses=new Map();
      for(const it of L.pieces){
        const moving=drag?.it.id===it.id,p=moving?(drag.ok?drag.candidate:null):b.placed[it.id];
        if(p){const pose=packedPose(L,it,p);if(moving)pose.alpha=.85;poses.set(it.id,pose);}
      }
      const preview=s?[]:previewEdges(ui,r,t),looks=new Map();
      for(const {e,alpha} of preview.filter(v=>v.alpha>.33)){
        const a=poses.get(e.from),b=poses.get(e.to);
        if(!a||!b)continue;
        if(e.points<0){looks.set(e.to,{other:a,bad:true,alpha});continue;}
        if(!looks.has(e.from))looks.set(e.from,{other:b,alpha});
        if(!looks.has(e.to))looks.set(e.to,{other:a,alpha});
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
      const lit=new Set(),blocked=new Set();
      if(s)for(const fired of s.beats){
        const age=s.still?Infinity:s.time-fired.impactAt;
        if(age<0)break;
        if(fired.kind==='start')lit.add(b.start);
        if(fired.kind==='wave'){lit.add(fired.e.from);lit.add(fired.e.to);}
        if(fired.kind==='block')blocked.add(fired.e.to);
        const change=Show.appearance(fired.e,L.pieces),pose=change&&poses.get(change.id);
        if(pose){
          pose.looks??=new Map();
          if(!pose.looks.has(change.look))pose.looks.set(change.look,age);
        }
        const growth=fired.e?.growth;if(!growth)continue;
        const cat=poses.get(growth.cat),fish=poses.get(growth.fish),k=s.still?1:Math.min(1,age/(fired.end-fired.at)/.35);
        if(!cat||!fish)continue;
        const dx=fish.x-cat.x,dy=fish.y-cat.y;
        cat.x+=dx*k*.31;cat.y+=dy*k*.31;cat.zoom*=1+.22*k;cat.sx*=1+.13*k;
        fish.x-=dx*k;fish.y-=dy*k;fish.zoom*=1-k;fish.alpha*=1-k;
        for(const [u,v] of R.cellsOf(fish.it,fish.p)){
          const px=g.x+(u+.5)*g.cell,py=g.y+(v+.5)*g.cell;
          dot(px,py+4,10,'#c3884d');for(let i=-1;i<=1;i++)dot(px+i*11,py-9+Math.abs(i)*4,4,'#c3884d');
        }
      }
      for(const p of poses.values()){
        if(p.alpha<=0)continue;
        const look=looks.get(p.it.id),direction=look?Math.sign(look.other.x-p.x)||1:0;
        const lean=direction*(look?.bad?-.08:.065)*(.70+.30*Math.sin(t*.008));
        const idle=p.looks?.has('drunkCrab')?Math.sin(t*.010)*.10:s?0:Math.sin(t*.0018+p.x)*.016;
        const angle=p.angle+lean+idle,started=beat?.kind==='start'&&p.it.id===b.start;
        const newest=p.looks?Math.min(...p.looks.values()):Infinity;
        const bounce=started?Math.sin(s.phase*Math.PI):newest<320?Math.sin(newest*Math.PI/320)*.65:0;
        if(lit.has(p.it.id)&&!blocked.has(p.it.id))dot(p.x,p.y,g.cell*.46,'rgba(252,211,98,.28)');
        changedSticker(p,g.cell,angle,p.y-bounce*10,p.zoom*(p.it.type==='cat'?.92:1.055)*(1+bounce*.15),t);
        if(!s){
          for(const [x,y] of R.cellsOf(p.it,p.p))d.hit('piece',g.x+x*g.cell,g.y+y*g.cell,g.cell,g.cell,p.it.id);
          const [x,y]=R.cellsOf(p.it,p.p)[0],bx=g.x+(x+.8)*g.cell,by=g.y+(y+.18)*g.cell;
          if(p.it.id===b.start){dot(bx,by,16,gold);label('ϟ',bx,by,28,ink,'center',900);}
          else if(L.fixed[p.it.id]){dot(bx,by,6,'#b89766');dot(bx-1,by-1,2,'#f8dfad');}
          if(look){
            const x=p.x+direction*g.cell*.24,y=p.y-g.cell*.34+3*Math.sin(t*.007);
            if(look.bad)frown(x,y,17,look.alpha);
            else{c.save();c.globalAlpha*=look.alpha;heart(x,y,7);c.restore();}
          }
        }
      }
      if(s&&!s.still){
        if(e&&s.phase>=.35)connection(g,e,s.phase,.9);
        if(e)marks(e,actor,target,contact,s.phase,g.cell,t);
        floatScores(s,g,poses);
      }else for(const {e,alpha} of preview)connection(g,e,(t%940)/940,alpha);
    }
    function board(L,b,ui,r,t,guide){
      const g=grid(L),s=ui.show,dg=ui.drag;
      suitcase(L,d);
      if(guide&&!dg&&!ui.observe&&!s)footprint(g,guide.it,guide.p,true);
      if(dg?.candidate)footprint(g,dg.it,dg.candidate,dg.ok);
      actors(L,b,ui,r,t);
      if(dg&&!dg.ok){const sh=shapes[dg.it.type][0];sticker(dg.it.art||dg.it.type,dg.x,dg.y,sh.w*g.cell,sh.h*g.cell,dg.r*Math.PI/2,1,.78);}
      if(s&&s.time<300){const fold=Math.sin(Math.PI*s.time/300);box(g.x-10,g.y-10,g.w+20,Math.max(1,(g.h+20)*fold),24,grad(g.y,g.h,['#ffe08a','#eab451']),'#b68445',3);}
    }
    function resultBox(L,b,show,t){
      c.save();c.translate(375,580);c.scale(.66,.66);c.translate(-375,-569);
      board(L,b,{show},b.result,t,null);
      c.restore();
    }
    return {board,resultBox,hand,sticker,comboCounter,finale};
  }
  return {create};
});
