(function () {
  'use strict';
  const data=typeof module==='object' ? require('./data') : globalThis.GridData;
  const rules=typeof module==='object' ? require('./rules') : globalThis.GridRules;
  const layout=typeof module==='object' ? require('./layout') : globalThis.GridLayout;
  const T=typeof module==='object' ? require('./timing') : globalThis.GridTiming;
  const ferry=typeof module==='object' ? require('./ferry-view') : globalThis.FerryView;
  const ink='#263e43',paper='#f6f2e8',teal='#316c66';
  const paths=new WeakMap();
  // Trace only exposed edges. Long runs become one stroke; concave notches stay pickable.
  function outline(rows) {
    const key=rows;
    if (paths.has(key)) return paths.get(key);
    const edges=new Map(),dirs=[[1,0],[0,1],[-1,0],[0,-1]];
    const add=(x,y,d)=>{const k=x+','+y; if (!edges.has(k)) edges.set(k,new Set()); edges.get(k).add(d);};
    rows.forEach((row,y)=>[...row].forEach((v,x)=>{
      if(v!=='#') return;
      if(!rules.inside(rows,x,y-1)) add(x,y,0);
      if(!rules.inside(rows,x+1,y)) add(x+1,y,1);
      if(!rules.inside(rows,x,y+1)) add(x+1,y+1,2);
      if(!rules.inside(rows,x-1,y)) add(x,y+1,3);
    }));
    const loops=[];
    while(edges.size) {
      const start=edges.keys().next().value, points=[];
      let [x,y]=start.split(',').map(Number), d=edges.get(start).values().next().value;
      do {
        points.push([x,y,d]);
        const k=x+','+y, options=edges.get(k);
        options.delete(d); if (!options.size) edges.delete(k);
        x+=dirs[d][0]; y+=dirs[d][1];
        if(x+','+y===start) break;
        const next=edges.get(x+','+y);
        d=[(d+1)%4,d,(d+3)%4].find(v=>next.has(v));
      } while(true);
      const corners=points.filter((p,i)=>p[2]!==points[(i+points.length-1)%points.length][2]);
      loops.push(corners.map(([x,y,d],i)=>{
        const prev=dirs[corners[(i+corners.length-1)%corners.length][2]],next=dirs[d],r=0.34;
        return [x-prev[0]*r,y-prev[1]*r,x,y,x+next[0]*r,y+next[1]*r];
      }));
    }
    paths.set(key,loops); return loops;
  }
  function path(ctx,rows) {
    ctx.beginPath();
    for(const loop of outline(rows)) {
      ctx.moveTo(loop[0][0],loop[0][1]);
      for(const [ax,ay,x,y,bx,by] of loop) {ctx.lineTo(ax,ay);ctx.quadraticCurveTo(x,y,bx,by);}
      ctx.closePath();
    }
  }
  function box(c,x,y,w,h,r,color,edge) {
    r=Math.min(w/2,h/2,r);
    c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);
    c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();
    if(color){c.fillStyle=color;c.fill();} if(edge){c.strokeStyle=edge;c.stroke();}
  }
  function line(c,points,color,width=1) {
    c.beginPath();c.moveTo(...points[0]);for(const p of points.slice(1))c.lineTo(...p);
    c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  function disk(c,x,y,r,color) {
    c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fillStyle=color;c.fill();
  }
  function label(c,str,x,y,size,color=ink,align='left',weight=500) {
    c.font=weight+' '+size+'px system-ui, "PingFang SC", "Microsoft YaHei", sans-serif';
    c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;c.fillText(str,x,y);
  }
  function motif(c,key,w,h) {
    const dark='rgba(39,62,64,.62)',light='rgba(255,252,226,.78)';
    const stripe=(x,y,a,b,color=dark,width=.13)=>line(c,[[x,y],[a,b]],color,width);
    if(key==='lens'||key==='loaded'){
      box(c,.65,1.4,1.4,.56,.12,light);
      disk(c,4.6,3.5,1.85,dark);disk(c,4.6,3.5,1.46,'#d8d8b9');disk(c,4.6,3.5,1.12,'#354f59');
      disk(c,4.25,3.15,.31,light);disk(c,7,1.8,.26,key==='loaded'?'#ffcf65':dark);
    } else if(key==='nori') {
      box(c,w*.35,h*.64,w*.30,h*.49,.15,'#446455');
      for(const [x,y] of [[3.3,1.7],[4.7,2.5],[2.4,3.2],[5.7,3.8]]) stripe(x,y,x+.3,y-.2,'#ab9375');
    } else if(key==='photo'||key==='boatPhoto'){
      box(c,.35,.25,w-.7,h-.53,.10,key==='photo'?'#659198':'#769aaf');
      line(c,[[.6,h*.72],[w*.30,h*.47],[w*.50,h*.7],[w*.70,h*.37],[w-.5,h*.7]],light,.16);
      disk(c,w*.75,h*.32,.20,'#f6d88a');
    } else if(key==='book'||key==='album'){
      stripe(.65,.25,.65,h-.25);box(c,1.15,1.1,w-1.65,1.65,.1,light);
      stripe(1.55,1.8,w-.85,1.8);if(key==='album') box(c,w-1.5,h-2,1,1.3,.1,'#ae6f57');
    } else if(key==='shell'||key==='citrus'){
      for(let i=0;i<4;i++){
        const x=key==='shell'?1:w-1;
        stripe(x,h-.8,(i+.6)*w/4,.7,key==='shell'?dark:light,.17);
      }
    } else if(key==='sticks') {
      stripe(w/2,.2,w/2,h-.2,paper,.23);
      for(const y of [1,1.5,2]) stripe(.1,y,w-.1,y,light,.21);
    } else if(key==='brim') stripe(.5,h-.8,w-.5,h-.8,dark,.21);
    else if(key==='tower'){
      for(const y of [5,9,13]) box(c,1,y,w-2,1.1,0,'#eee0ba');
      box(c,w*.45,1.6,1,1.3,.12,'#4c6765');
    } else if(key==='sail'){stripe(.6,h-2,w-.6,h-2,light,.42);stripe(w*.51,1,w*.51,h-2,dark,.17);}
    else if(key==='film'){box(c,1,1,w-2,h-2,.2,dark);stripe(1.5,2,w-1.5,2,light,.2);}
    else if(key==='purse'){stripe(.5,1,w-.5,1);disk(c,w-1.3,1.4,.3,light);}
    else if(key==='mail'){line(c,[[.4,.5],[w/2,h*.66],[w-.4,.5]],dark,.14);}
    else if(key==='leaf'){stripe(.7,h-.7,w-.8,.8,light,.16);}
    else if(key==='fish'){disk(c,1.3,2.25,.32,ink);stripe(3,1.4,2.8,2.8,dark,.14);}
    else if(key==='grains'){for(const [x,y] of [[.3,.4],[.5,.6],[.7,.38]])stripe(x*w,y*h,x*w+.45,y*h-.20,dark);}
    else {c.setLineDash([.28,.24]);stripe(.3,1.35,w-.3,1.35,dark,.11);c.setLineDash([]);}
  }
  function piece(c,p,x,y,k,{fill,edge,art=true,width=1.25,images}={}) {
    const s=rules.shape(p.type,p.turn,p.art),item=data.items[p.type];
    c.save();c.translate(x,y);c.scale(k,k);
    if (p.art && art) {
      const base=rules.shape(p.type,0,p.art);
      if(p.turn===1)c.translate(base.h,0);
      if(p.turn===2)c.translate(base.w,base.h);
      if(p.turn===3)c.translate(0,base.w);
      c.rotate(p.turn*Math.PI/2);
      c.drawImage(images[p.type],0,0,base.w,base.h);
      c.restore();return;
    }
    path(c,s.rows);c.fillStyle=fill||item[2];c.fill();c.lineWidth=width/k;c.strokeStyle=edge||'#4b5d59';c.stroke();
    if(art){
      c.clip();
      const base=rules.shape(p.type);
      if(p.turn===1)c.translate(base.h,0);
      if(p.turn===2)c.translate(base.w,base.h);
      if(p.turn===3)c.translate(0,base.w);
      c.rotate(p.turn*Math.PI/2);motif(c,item[3],base.w,base.h);
    }
    c.restore();
  }
  function mini(c,p,cx,cy,w,h,opts) {
    const s=rules.shape(p.type,p.turn,p.art),k=Math.min(w/s.w,h/s.h);
    piece(c,p,cx-s.w*k/2,cy-s.h*k/2,k,opts);
  }
  function shake(app,id) {
    if(app.shake?.id!==id) return 0;
    const dt=app.now()-app.shake.at;
    return dt<240 ? Math.sin(dt/18)*3*(1-dt/240) : 0;
  }
  function reveal(c,app,id,cx,cy) {
    if(app.message?.target!==id)return;
    const elapsed=T.nameHold-(app.message.until-app.now());
    if(elapsed<0||elapsed>=T.merge)return;
    const scale=1+.07*Math.sin(Math.PI*elapsed/T.merge);
    c.translate(cx,cy);c.scale(scale,scale);c.translate(-cx,-cy);
  }
  function header(c,app,u) {
    box(c,18,13,24,17,4,teal);box(c,24,9,12,7,3,null,teal);
    line(c,[[24,15],[24,27]],paper,1.4);line(c,[[35,15],[35,27]],paper,1.4);
    label(c,'晴湾装箱',51,21,16,ink,'left',700);
    u.levels.forEach((b,i)=>{
      const selected=i===app.index;
      box(c,b.x,b.y,b.w,b.h,10,selected?teal:'#e7e5d9');
      label(c,String(i+1),b.x+b.w/2,b.y+b.h/2,17,selected?paper:ink,'center',650);
      if(i===3)label(c,'精',b.x+b.w-6,b.y+7,9,'#914f32','center',700);
    });
    box(c,u.reset.x,u.reset.y,u.reset.w,u.reset.h,10,'#ede9de');
    label(c,'重装本关',327,61,14,ink,'center');
    label(c,app.state.level.name,17,109,24,ink,'left',700);
    const chars=[...app.state.level.hint];let lines=[''];
    for(const ch of chars){
      c.font='13px system-ui, sans-serif';
      if(c.measureText(lines[lines.length-1]+ch).width>353) lines.push('');
      lines[lines.length-1]+=ch;
    }
    lines.forEach((s,i)=>label(c,s,18,137+i*18,13,'#526760'));
  }
  function suitcase(c,app,u,progress) {
    const f=u.frame,b=u.board,dt=app.flash===null?Infinity:app.now()-app.flash;
    c.save();
    if(dt<350) c.translate(Math.sin(dt/24)*2.8*(1-dt/350),0);
    box(c,163,f.y-8,64,13,6,'#927957');box(c,172,f.y-5,46,8,3,paper);
    box(c,f.x,f.y+3,f.w,f.h,18,'#b4aa93');
    box(c,f.x,f.y,f.w,f.h,18,'#cbbfa5','#797d6a');
    c.setLineDash([3,4]);box(c,f.x+5,f.y+5,f.w-10,f.h-10,14,null,'#9f957d');c.setLineDash([]);
    c.save();c.translate(b.x,b.y);c.scale(b.cell,b.cell);path(c,app.state.level.box);
    c.fillStyle='#eae5d6';c.fill();c.strokeStyle='#867e67';c.lineWidth=2.8/b.cell;c.stroke();c.restore();
    contents(c,app,u,dt);
    const g=app.gesture;
    const z=u.zip;
    const pull=g?.mode==='zip' && progress.all ? Math.max(0,Math.min(.95,(g.x-g.sx)/(z.w-40))) : 0;
    const closed=app.zipAt!==null ? Math.min(1,(app.now()-app.zipAt)/T.zip) : pull;
    const seam=f.y+f.h-6,start=f.x+16,length=f.w-32,slider=start+closed*length;
    if(closed>0)line(c,[[start,seam],[slider,seam]],teal,2.2);
    box(c,slider-4,seam-3,9,6,2,'#786948');
    box(c,slider-2,seam-1,11,4,1.6,'#efdb9a','#85744f');
    c.restore();
    const empty=Math.ceil((progress.capacity-progress.used)*100/progress.capacity);
    const y=u.bag.y-19;
    label(c,empty?'还空着 '+empty+'%':'严丝合缝',18,y,13,teal,'left',650);
    box(c,115,y-4,257,8,4,'#dedbcf');
    if(progress.used)box(c,115,y-4,257*progress.used/progress.capacity,8,4,'#6a9688');
  }
  function contents(c,app,u,dt) {
    const v=app.preview,g=app.gesture,b=u.board;
    for(const p of app.state.pieces){
      if(p.x===null)continue;
      c.save();if(g?.mode==='drag' && g.p===p)c.globalAlpha=.20;
      const s=rules.shape(p.type,p.turn,p.art);
      reveal(c,app,p.id,b.x+(p.x+s.w/2)*b.cell,b.y+(p.y+s.h/2)*b.cell);
      const glow=v?.kind==='merge'&&p.id===v.target;
      if(glow){c.shadowColor='#f3be49';c.shadowBlur=15;}
      else if(p.art){c.shadowColor='rgba(6,18,14,.74)';c.shadowBlur=2.4;c.shadowOffsetY=1.6;}
      if(p.art && app.idleGlow(p)){c.shadowColor='#ffe398';c.shadowBlur=app.idleGlow(p);c.shadowOffsetY=0;}
      const landing=app.clue.landing;
      const lift=landing?.id===p.id ? 14*(1-Math.min(1,(app.now()-landing.at)/T.assistedDrop))**3 : 0;
      piece(c,p,b.x+p.x*b.cell+shake(app,p.id),b.y+p.y*b.cell-lift,b.cell,
        {images:app.images,edge:glow?'#ba851e':undefined,width:glow?4:1.25});
      c.restore();
    }
    clues(c,app,b);
    if(v?.dest){
      const good=v.kind==='valid';
      piece(c,g.p,b.x+v.dest.x*b.cell,b.y+v.dest.y*b.cell,b.cell,{
        fill:good?'rgba(75,179,115,.46)':'rgba(209,76,71,.42)',edge:g.p.art?(good?'#b4f9bf':'#ffae99'):(good?'#308252':'#bf4841'),width:3,art:false});
    }
    if(dt<750){
      c.save();c.translate(b.x,b.y);c.scale(b.cell,b.cell);path(c,app.state.level.box);
      if(!app.state.level.art){c.fillStyle='rgba(255,243,169,'+(.48*(1-dt/750))+')';c.fill();}
      c.strokeStyle='rgba(255,252,212,'+(1-dt/750)+')';c.lineWidth=5/b.cell;c.stroke();c.restore();
    }
  }
  function clues(c,app,b) {
    const {pose,whole}=app.clue,level=app.state.level;
    if(!pose && !whole)return;
    const gold=level.art?'#ffe3a9':'#755438';
    for(const [type,x,y,turn] of whole ? level.finish : [pose]){
      const piecePose={type,turn,art:level.art},s=rules.shape(type,turn,level.art);
      if(!whole && level.art){
        c.save();c.globalAlpha=.43;
        piece(c,piecePose,b.x+x*b.cell,b.y+y*b.cell,b.cell,{images:app.images});
        c.restore();
      }
      c.save();c.translate(b.x+x*b.cell,b.y+y*b.cell);c.scale(b.cell,b.cell);
      path(c,s.rows);
      if(!whole){
        c.fillStyle=level.art?'rgba(250,224,158,.18)':'rgba(164,114,58,.22)';c.fill();
      } else c.setLineDash([4/b.cell,3/b.cell]);
      c.strokeStyle=level.art?'rgba(20,29,21,.72)':'rgba(255,251,229,.88)';
      c.lineWidth=(whole?3.4:3.8)/b.cell;c.stroke();
      c.strokeStyle=gold;c.lineWidth=(whole?1.6:1.9)/b.cell;c.stroke();
      c.restore();
    }
  }
  function bag(c,app,u) {
    const b=u.bag;
    box(c,b.x,b.y+2,b.w,b.h,12,'#c8b28f');
    box(c,b.x,b.y,b.w,b.h,12,'#ebd9b9','#c3a981');
    label(c,'纸袋',b.x+12,b.y+13,13,'#735d3e','left',700);
    label(c,u.maxScroll?'空白处左右滑动':'轻点物件旋转',b.x+b.w-12,b.y+13,11,'#725e45','right');
    c.save();c.beginPath();c.rect(u.inner.x,u.inner.y,u.inner.w,u.inner.h);c.clip();
    for(const t of u.tiles){
      const p=app.state.pieces.find(p=>p.id===t.id),glow=app.preview?.kind==='merge'&&app.preview.target===p.id;
      c.save();
      if(app.gesture?.mode==='drag' && app.gesture.p===p)c.globalAlpha=.25;
      if(glow){box(c,t.x+2,t.y+1,t.w-4,t.h-2,8,'#fff3c6','#c49134');c.shadowColor='#e3ad49';c.shadowBlur=7;}
      const cx=t.x+t.w/2+shake(app,p.id);
      reveal(c,app,p.id,cx,t.y+17);
      mini(c,p,cx,t.y+17,t.w-16,29);
      c.shadowBlur=0;label(c,data.items[p.type][0],cx,t.y+40,12,ink,'center',600);c.restore();
    }
    c.restore();
    if(u.maxScroll){
      const w=86,track=w*u.inner.w/(u.inner.w+u.maxScroll);
      box(c,195-w/2,b.y+b.h-13,w,4,2,'#d1b991');
      box(c,195-w/2+(w-track)*app.scroll/u.maxScroll,b.y+b.h-13,track,4,2,'#887759');
    }
  }
  function controls(c,app,u,progress) {
    const z=u.zip,closed=app.state.zipped;
    box(c,z.x,z.y,z.w,z.h,12,progress.all?teal:'#e1e2d7');
    const color=progress.all?paper:'#637369';
    line(c,[[32,z.y+23],[66,z.y+23]],color,2);
    for(let x=35;x<=65;x+=5)line(c,[[x,z.y+19],[x,z.y+26]],color,1.3);
    const time=closed?Math.min(1,(app.now()-app.zipAt)/T.zip):0;
    box(c,31+time*31,z.y+15,8,16,3,color);
    const next=app.index===data.levels.length-1?'再玩一轮':'下一关';
    label(c,closed?'已装箱  '+ '★'.repeat(progress.stars)+'    '+next+' ›':'拉上拉链',205,z.y+23,16,color,'center',650);
    if(app.clueButtonVisible()){
      const b=u.clueButton,text=app.state.level.hints.adLabel.split('，');
      box(c,b.x,b.y,b.w,b.h,8,'#f0ddad','#94724c');
      if(app.clue.adAt!==null || app.clue.landing)
        label(c,app.clue.landing?'正在摆放…':'正在打开…',b.x+b.w/2,b.y+20,13,ink,'center');
      else {
        label(c,text[0]+'，',b.x+b.w/2,b.y+12,13,ink,'center');
        label(c,text[1],b.x+b.w/2,b.y+27,13,ink,'center');
      }
    }
  }
  function overlay(c,app,u) {
    const g=app.gesture,v=app.preview,b=u.board;
    if(g?.mode==='drag' || g?.mode==='held' || (g?.mode==='press' && g.p.x===null)){
      const anchor=layout.anchor(g.p);
      const age=app.now()-(g.pickedAt??-Infinity);
      const scale=b.cell*(age>=0 && age<T.pickup ? 1+.05*Math.sin(Math.PI*age/T.pickup) : 1);
      const tipY=g.y-layout.lift;
      line(c,[[g.x,tipY],[g.x,g.y-5]],'rgba(47,70,65,.40)',1.5);
      c.save();c.globalAlpha=v?.dest ? (g.p.art ? .72 : .25) : .93;
      if(g.p.art){c.shadowColor='rgba(63,39,23,.5)';c.shadowBlur=7;c.shadowOffsetY=4;}
      piece(c,g.p,g.x-anchor.x*scale,tipY-anchor.y*scale,scale,{images:app.images});
      c.restore();
      disk(c,g.x,tipY,2.6,'#fff7df');
      if(v?.kind==='merge'){
        const cx=Math.max(28,Math.min(362,g.x+25)),cy=Math.max(38,Math.min(app.height-30,g.y-62));
        disk(c,cx,cy,21,'#ae8739');disk(c,cx,cy,18.5,'#fff5cf');
        if(v.known)mini(c,{type:v.product,turn:0,art:g.p.art},cx,cy,27,24,{images:app.images});
        else label(c,'?',cx,cy,24,'#7b5c27','center',700);
      }
    }
    if(app.message){
      if(app.state.level.art){ferry.note(c,app,u,mini);return;}
      const {text,product}=app.message;
      const y=u.bag.y-(text===app.state.level.hints.adMessage?23:47);
      const width=product?182:Math.max(157,[...text].length*14+28);
      box(c,195-width/2,y-18,width,36,14,'#2c4847');
      if(product)mini(c,{type:product,turn:0},130,y,30,23);
      label(c,text,product?207:195,y,14,paper,'center',650);
    }
  }
  function draw(c,app) {
    const u=app.ui(),progress=rules.progress(app.state);
    c.save();c.lineJoin='round';c.lineCap='round';c.lineWidth=1;
    if(app.state.level.art){
      if(app.artReady){ferry.draw(c,app,u,progress,{contents,piece,mini,reveal,shake});overlay(c,app,u);}
      else label(c,app.artError?'行李插画未能打开':'正在打开行李箱…',195,app.height/2,18,ink,'center');
    } else {
      c.fillStyle=paper;c.fillRect(0,0,390,app.height);
      header(c,app,u);suitcase(c,app,u,progress);bag(c,app,u);controls(c,app,u,progress);overlay(c,app,u);
    }
    c.restore();
  }
  const api={draw,outline};
  if(typeof module==='object')module.exports=api;
  else globalThis.GridView=api;
})();
