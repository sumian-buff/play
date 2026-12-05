(function () {
  'use strict';
  const data=typeof module==='object' ? require('./data') : globalThis.GridData;
  const rules=typeof module==='object' ? require('./rules') : globalThis.GridRules;
  const L=typeof module==='object' ? require('./layout') : globalThis.GridLayout;
  const T=typeof module==='object' ? require('./timing') : globalThis.GridTiming;
  function create({now=Date.now, click=()=>{}, drop=()=>{}, finish=()=>{}, vibrate=()=>{}, discoveries=[],remember=()=>{}}={}) {
    const app={known:new Set(discoveries),height:740,scroll:0};
    const recipeKey=r=>r.source+'/'+r.target;
    function open(index) {
      Object.assign(app,{index,state:rules.create(data.levels[index]),gesture:null,preview:null,
        message:null,shake:null,flash:null,zipAt:null,finishPlayed:false,menu:false,parcelsOpen:false,
        lastInput:now(),scroll:0,lastFrame:now()});
    }
    function ui() { return L.layout(app.state,app.height,app.scroll,app.menu); }
    function hint(text,span=T.nameHold,product=null,target=null) { app.message={text,until:now()+span,product,target}; }
    function feedback(before) {
      const after=rules.progress(app.state);
      const full=progress=>app.state.level.postage ? progress.all : progress.used===progress.capacity;
      if (full(after) && !full(before)) {
        if(app.state.level.postage && !app.message?.product)app.message=null;
        app.flash=now(); click(); vibrate();
      } else if(app.state.level.postage && !after.all)app.flash=null;
    }
    function preview() {
      const g=app.gesture,u=ui(),p=g.p,b=u.board,raw=L.rawPose(p,b,g.x,g.y);
      if(u.post && L.inRect(u.post,g.x,g.y))return {kind:'post',raw};
      const bag=L.inRect(u.bag,g.x,g.y);
      // A bag label and the lifted silhouette can both point at a tile. In the case,
      // only the lifted aiming point counts so a neighbour never triggers on contact.
      const aims=bag ? [g.y,g.y-L.lift] : [g.y-L.lift];
      for(const y of aims){
        const target=L.at(app.state,u,g.x,y,p.id);
        const r=target && rules.recipe(p.type,target.type);
        if(r)return {kind:'merge',target:target.id,product:r.product,known:app.known.has(recipeKey(r)),raw};
      }
      if (bag) return {kind:'bag',raw};
      const zone={x:u.frame.x-8,y:u.frame.y-8,w:u.frame.w+16,h:u.frame.h+16};
      if (!L.inRect(zone,g.x,g.y-L.lift)) return {kind:'outside',raw};
      const dest=rules.snap(app.state,p,raw.x,raw.y);
      return {kind:dest?'valid':'invalid',raw,dest:dest || {x:Math.round(raw.x),y:Math.round(raw.y)}};
    }
    function tick() {
      const time=now(),elapsed=Math.min(40,Math.max(0,time-app.lastFrame));
      app.lastFrame=time;
      if (app.message && time>=app.message.until) app.message=null;
      if (app.zipAt!==null && !app.finishPlayed && time-app.zipAt>=zipDuration()) {
        app.finishPlayed=true; finish();
      }
      const g=app.gesture;
      if (g?.mode!=='drag') return;
      const u=ui();
      if (u.maxScroll && L.inRect(u.bag,g.x,g.y)) {
        const edge=g.x<u.inner.x+16 ? -1 : g.x>u.inner.x+u.inner.w-16 ? 1 : 0;
        const next=Math.max(0,Math.min(u.maxScroll,app.scroll+edge*elapsed*0.25));
        if (next!==app.scroll) { app.scroll=next; app.preview=preview(); }
      }
    }
    function closeBag() {
      const progress=rules.progress(app.state);
      if (!progress.all) return hint('纸袋里还有东西');
      app.state.zipped=true;
      app.message=null;
      const g=app.gesture,travel=Math.max(0,Math.min(.95,(g.x-g.sx)/(ui().zip.w-40)));
      app.zipAt=now()-travel*zipDuration();
    }
    function zipDuration() { return app.state.level.art ? T.ferryZip : T.zip; }
    function down(x,y) {
      const u=ui(), index=u.levels.findIndex(rect=>L.inRect(rect,x,y));
      if (index>=0) { open(index); return; }
      if(u.selector && L.inRect(u.selector,x,y)){app.menu=!app.menu;app.parcelsOpen=false;return;}
      if(app.menu){app.menu=false;return;}
      if (L.inRect(u.reset,x,y)) { open(app.index); return; }
      if(!app.state.zipped && u.post && L.inRect(u.post,x,y)){
        app.parcelsOpen=u.parcels.length>0 && !app.parcelsOpen;
        if(!u.parcels.length)hint('拖到邮戳寄回家',1000);
        return;
      }
      if(app.parcelsOpen){
        const tile=u.parcels.find(rect=>L.inRect(rect,x,y));
        if(tile){
          const before=rules.progress(app.state);
          rules.mail(app.state,app.state.pieces.find(p=>p.id===tile.id),false);
          feedback(before);
        }
        app.parcelsOpen=false;return;
      }
      if (app.message?.product) {
        app.message=null;
        if(!u.post || !L.inRect(u.zip,x,y) || !rules.progress(app.state).all)return;
      }
      if (app.state.level.art && app.zipAt!==null && !app.finishPlayed) return;
      if (L.inRect(u.zip,x,y)) {
        if (app.state.zipped) { open((app.index+1)%data.levels.length); return; }
        if (u.post && !rules.progress(app.state).all) {hint('纸袋里还有东西');return;}
        app.gesture={mode:'zip',sx:x,sy:y,x,y};
        return;
      }
      if (app.state.zipped) return;
      const p=L.at(app.state,u,x,y);
      if (p) app.gesture={mode:'press',p,sx:x,sy:y,x,y};
      else if (L.inRect(u.bag,x,y)) app.gesture={mode:'scroll',sx:x,x,y,initial:app.scroll};
    }
    function move(x,y) {
      const g=app.gesture;
      if (!g) return;
      g.x=x; g.y=y;
      if (g.mode==='scroll') {
        app.scroll=Math.max(0,Math.min(ui().maxScroll,g.initial+g.sx-x));
        return;
      }
      if (g.mode==='press' && Math.hypot(x-g.sx,y-g.sy)>=6) g.mode='drag';
      if (g.mode==='drag') app.preview=preview();
    }
    function up(x,y) {
      move(x,y);
      const g=app.gesture;
      if (!g) return;
      const p=g.p, before=rules.progress(app.state), v=app.preview;
      if (g.mode==='press' && !rules.turnPiece(app.state,p)) {
        app.shake={id:p.id,at:now()}; hint('转不过去，碰到边了',650);
      } else if (g.mode==='drag') {
        if (v.kind==='merge') {
          const target=app.state.pieces.find(t=>t.id===v.target);
          const r=rules.merge(app.state,p,target);
          app.known.add(recipeKey(r)); remember([...app.known]);
          hint(data.items[r.product][0],T.nameHold,r.product,target.id);
        } else if (v.kind==='valid') { if(rules.place(app.state,p,v.dest.x,v.dest.y)) drop(); }
        else if (v.kind==='post') {rules.mail(app.state,p);hint('已寄回家 · 点邮戳取回',900);}
        else if (v.kind==='bag') { p.x=null; p.y=null; }
        else if (v.kind==='invalid') hint('这里放不下',600);
      } else if (g.mode==='zip' && L.inRect(ui().zip,x,y)) closeBag();
      app.gesture=null; app.preview=null;
      feedback(before);
    }
    function input(kind,x,y) {
      tick();
      app.lastInput=now();
      if (kind==='cancel') { app.gesture=null; app.preview=null; }
      else if (kind==='down') down(x,y);
      else if (kind==='move') move(x,y);
      else if (kind==='up') up(x,y);
    }
    function idleGlow(p) {
      const elapsed=now()-app.lastInput;
      if(app.gesture || app.state.zipped || elapsed<15000 || elapsed>=16600 || !['camera','film'].includes(p.type))return 0;
      if(!['camera','film'].every(type=>app.state.pieces.some(item=>item.type===type && !item.mailed)))return 0;
      return 12*Math.sin(Math.PI*(elapsed-15000)/1600)**2;
    }
    Object.assign(app,{ui,input,tick,open,now,idleGlow});
    open(3);
    return app;
  }
  const api={create};
  if (typeof module==='object') module.exports=api;
  else globalThis.GridPlay=api;
})();
