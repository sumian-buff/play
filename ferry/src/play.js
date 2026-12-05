(function () {
  'use strict';
  const data=typeof module==='object' ? require('./data') : globalThis.GridData;
  const rules=typeof module==='object' ? require('./rules') : globalThis.GridRules;
  const L=typeof module==='object' ? require('./layout') : globalThis.GridLayout;
  const T=typeof module==='object' ? require('./timing') : globalThis.GridTiming;
  const bagSlop=8, swipeRatio=1.35, glideTime=100, maxGlideSpeed=.85;
  const zipCommit=.70,zipPulseTeeth=4;
  const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
  function create({now=Date.now, click=()=>{}, pickup=()=>{}, drop=()=>{}, finish=()=>{}, vibrate=()=>{}, zipTick=()=>{},
    discoveries=[],remember=()=>{}}={}) {
    const app={known:new Set(discoveries),height:740,scroll:0};
    const recipeKey=r=>r.source+'/'+r.target;
    function open(index) {
      Object.assign(app,{index,state:rules.create(data.levels[index]),gesture:null,preview:null,
        message:null,shake:null,flash:null,zipAt:null,zipFrom:0,zipBack:null,finishPlayed:false,menu:false,parcelsOpen:false,
        lastInput:now(),scroll:0,scrollSpeed:0,scrollPull:0,lastFrame:now(),
        clue:{failures:0,lastProgress:now(),pose:null,offered:false,adAt:null,landing:null,whole:false}});
    }
    function ui() { return L.layout(app.state,app.height,app.scroll,app.menu,app.scrollPull); }
    function hint(text,span=T.nameHold,product=null,target=null) { app.message={text,until:now()+span,product,target}; }
    function unfinished() {
      return !app.state.zipped && app.state.pieces.some(p=>p.x===null && !p.mailed);
    }
    function needsPose([type,x,y,turn]) {
      const {pieces,level}=app.state;
      return rules.planProduct(app.state,type) && !pieces.some(p=>p.type===type && p.x===x && p.y===y &&
        (p.turn===turn || (!level.art &&
          rules.shape(type,p.turn).rows.join()===rules.shape(type,turn).rows.join())));
    }
    function nextPose() {
      const {finish,hints}=app.state.level;
      const order=[...hints.priority,...finish.map(([type])=>type)];
      return [...new Set(order)].map(type=>finish.find(row=>row[0]===type)).find(pose=>pose && needsPose(pose));
    }
    function learnRecipes(recipes) {
      if(!recipes.length)return;
      for(const r of recipes)app.known.add(recipeKey(r));
      remember([...app.known]);
    }
    function updateClue(time,allowOffer=true) {
      const {clue,state}=app,config=state.level.hints;
      if (clue.landing) {
        if(time-clue.landing.at<T.assistedDrop)return false;
        const {before}=clue.landing;
        clue.landing=null;
        drop();
        feedback(before,true);
        return true;
      }
      if (!config || !unfinished()) return false;
      if (clue.adAt!==null && time>=clue.adAt) {
        clue.adAt=null;
        const pose=nextPose(),before=rules.progress(state);
        const placed=pose && rules.placeAnswer(state,pose);
        hint(config.adMessage,config.adMessageMs);
        if(placed){
          learnRecipes(placed.recipes);
          if(clue.pose && (!unfinished() || !needsPose(clue.pose)))clue.pose=null;
          Object.assign(clue,{landing:{id:placed.piece.id,at:time,before},failures:0,lastProgress:time});
          app.scroll=ui().bagScroll;
        }
        return true;
      }
      const stalled=time-clue.lastProgress>=config.idleMs;
      if (!allowOffer || clue.pose || clue.whole || (clue.failures<config.failures && !stalled))return false;
      clue.lastProgress=time;
      const pose=nextPose();
      if(!pose)return false;
      Object.assign(clue,{pose,offered:true,failures:0});
      return true;
    }
    function clueButtonVisible() {
      return app.clue.offered && !app.clue.whole && unfinished() && !app.menu && !app.parcelsOpen &&
        Boolean(app.clue.adAt!==null || app.clue.landing || nextPose());
    }
    function feedback(before,keepMessage=false) {
      const after=rules.progress(app.state);
      const full=progress=>app.state.level.postage ? progress.all : progress.used===progress.capacity;
      if (full(after) && !full(before)) {
        if(app.state.level.postage && !keepMessage && !app.message?.product)app.message=null;
        app.flash=now(); click(); vibrate();
      } else if(app.state.level.postage && !after.all)app.flash=null;
      app.scroll=ui().bagScroll;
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
      const pose=app.clue.pose;
      const precise=Math.hypot(raw.x-Math.round(raw.x),raw.y-Math.round(raw.y))<=.00001;
      let dest;
      if (!precise && pose?.[0]===p.type && pose[3]===p.turn && Math.hypot(raw.x-pose[1],raw.y-pose[2])<=2 &&
          rules.fits(rules.freeMap(app.state,p.id),rules.shape(p.type,p.turn,p.art),pose[1],pose[2])) {
        dest={x:pose[1],y:pose[2]};
      } else dest=rules.snap(app.state,p,raw.x,raw.y);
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
      let changed=updateClue(time,!g);
      if(g?.mode==='press' && g.fromBag && time-g.at>=app.state.level.bagHoldMs &&
        Math.hypot(g.x-g.sx,g.y-g.sy)<bagSlop){
        pickUp(g,'held',time);
        changed=true;
      }
      if(g?.pickedAt!==undefined){
        if(time-g.pickedAt>=T.pickup)delete g.pickedAt;
        changed=true;
      }
      if(app.zipBack){
        if(time-app.zipBack.at>=T.zipBack)app.zipBack=null;
        changed=true;
      }
      if (!g && app.scrollPull && elapsed) {
        app.scrollPull*=Math.exp(-elapsed/48);
        if(Math.abs(app.scrollPull)<.25)app.scrollPull=0;
        changed=true;
      }
      if (app.scrollSpeed && elapsed) {
        const end=ui().maxScroll,decay=Math.exp(-elapsed/glideTime);
        const before=app.scroll;
        shiftBag(app.scroll+app.scrollSpeed*glideTime*(1-decay),end);
        app.scrollSpeed*=decay;
        if(app.scroll===0 || app.scroll===end || Math.abs(app.scrollSpeed)<.02)app.scrollSpeed=0;
        changed=changed || before!==app.scroll || !!app.scrollPull;
      }
      if (g?.mode!=='drag') return changed;
      const u=ui();
      if (u.maxScroll && L.inRect(u.bag,g.x,g.y)) {
        const edge=g.x<u.inner.x+16 ? -1 : g.x>u.inner.x+u.inner.w-16 ? 1 : 0;
        const next=clamp(u.bagScroll+edge*elapsed*.24,0,u.maxScroll);
        if (next!==app.scroll) { app.scroll=next; app.preview=preview(); changed=true; }
      }
      return changed;
    }
    function closeBag() {
      const progress=rules.progress(app.state);
      if (!progress.all) return hint('纸袋里还有东西');
      app.state.zipped=true;
      app.message=null;
      Object.assign(app.clue,{pose:null,whole:false,adAt:null,landing:null});
      const g=app.gesture;
      if(app.state.level.art){
        app.zipFrom=g.travel;
        app.zipAt=now();
      } else {
        const travel=clamp((g.x-g.sx)/(ui().zip.w-40),0,.95);
        app.zipAt=now()-travel*zipDuration();
      }
    }
    function zipDuration() { return app.state.level.art ? T.ferryZip : T.zip; }
    function zipProgress() {
      if(app.zipAt!==null)return app.zipFrom+(1-app.zipFrom)*clamp((now()-app.zipAt)/T.zipPull,0,1);
      if(app.gesture?.mode==='zip')return app.gesture.travel;
      if(app.zipBack)return app.zipBack.from*(1-clamp((now()-app.zipBack.at)/T.zipBack,0,1))**3;
      return 0;
    }
    function releaseZip(g,x,y) {
      const u=ui();
      if(!u.zipTrack) {
        if(L.inRect(u.zip,x,y))closeBag();
        return;
      }
      if(g.moved ? g.travel>=zipCommit : L.inRect(u.zip,x,y))closeBag();
      else if(g.travel>0)app.zipBack={from:g.travel,at:now()};
    }
    function down(x,y) {
      const u=ui(), index=u.levels.findIndex(rect=>L.inRect(rect,x,y));
      if (index>=0) { open(index); return; }
      if(u.selector && L.inRect(u.selector,x,y)){app.menu=!app.menu;app.parcelsOpen=false;return;}
      if(app.menu){app.menu=false;return;}
      if (L.inRect(u.reset,x,y)) { open(app.index); return; }
      if(app.clue.adAt!==null || app.clue.landing)return;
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
          app.clue.lastProgress=now();
          feedback(before);
        }
        app.parcelsOpen=false;return;
      }
      if (L.inRect(u.clueButton,x,y) && clueButtonVisible()) {
        app.gesture={mode:'ad',sx:x,sy:y,x,y};
        return;
      }
      if (app.message?.product) {
        app.message=null;
        if(!u.post)return;
      }
      if (app.state.level.art && app.zipAt!==null && !app.finishPlayed) return;
      if (L.inRect(u.zip,x,y)) {
        if (app.state.zipped) { open((app.index+1)%data.levels.length); return; }
        if (u.post && !rules.progress(app.state).all) {hint('纸袋里还有东西');return;}
        app.zipBack=null;
        const pull=Boolean(u.zipTrack && Math.abs(x-u.zipTrack.start)<=24);
        app.gesture={mode:'zip',sx:x,sy:y,x,y,pull,travel:0,notch:0,pulsedAt:-Infinity,moved:false};
        return;
      }
      if (app.state.zipped) return;
      const p=L.at(app.state,u,x,y);
      const fromBag=Boolean(app.state.level.bagHoldMs && p?.x===null);
      if (p) app.gesture={mode:'press',p,sx:x,sy:y,x,y,fromBag,at:now(),
        initial:u.bagScroll,movedAt:now(),speed:0};
      else if (L.inRect(u.bag,x,y)) app.gesture={mode:'scroll',sx:x,x,y,initial:u.bagScroll,movedAt:now(),speed:0};
    }
    function shiftBag(raw,end) {
      app.scroll=clamp(raw,0,end);
      app.scrollPull=app.state.level.art && end ? clamp((app.scroll-raw)*.22,-12,12) : 0;
    }
    function scrollByTouch(g,x) {
      const before=app.scroll;
      shiftBag(g.initial+g.sx-x,ui().maxScroll);
      const time=now();
      if(x!==g.x){
        g.speed=clamp((app.scroll-before)/Math.max(8,time-g.movedAt),-maxGlideSpeed,maxGlideSpeed);
        g.movedAt=time;
      }
    }
    function pickUp(g,mode,time) {
      g.mode=mode;g.pickedAt=time;
      pickup();
    }
    function move(x,y) {
      const g=app.gesture;
      if (!g) return;
      const dx=x-g.sx,dy=y-g.sy;
      if(g.mode==='zip' && app.state.level.art){
        g.moved=g.moved || Math.hypot(dx,dy)>=bagSlop;
        if(g.moved && g.pull){
          const track=ui().zipTrack;
          g.travel=clamp(dx/(track.end-track.start),0,1);
          const notch=Math.floor(g.travel*track.teeth/zipPulseTeeth);
          if(notch>g.notch){
            g.notch=notch;
            if(now()-g.pulsedAt>=55){g.pulsedAt=now();zipTick();}
          }
        }
      }
      if(g.mode==='held' && Math.hypot(dx,dy)>=bagSlop)g.mode='drag';
      if (g.mode==='press'){
        if(!g.fromBag && Math.hypot(dx,dy)>=6)g.mode='drag';
        if(g.fromBag){
          if(Math.abs(dx)>=bagSlop && Math.abs(dx)>Math.abs(dy)*swipeRatio)g.mode='scroll';
          else if(dy<=-bagSlop && -dy>Math.abs(dx)/swipeRatio)pickUp(g,'drag',now());
          else if(dy>=bagSlop && dy>Math.abs(dx)/swipeRatio)g.mode='ignore';
        }
      }
      if (g.mode==='scroll')scrollByTouch(g,x);
      g.x=x;g.y=y;
      if (g.mode==='drag') app.preview=preview();
    }
    function up(x,y) {
      move(x,y);
      const g=app.gesture;
      if (!g) return;
      if (g.mode==='scroll'){
        if(app.state.level.art && now()-g.movedAt<=90)app.scrollSpeed=g.speed;
        app.gesture=null;
        return;
      }
      const p=g.p, before=rules.progress(app.state), v=app.preview,clue=app.clue;
      let advanced=false;
      if (g.mode==='press' && (!g.fromBag || now()-g.at<app.state.level.bagHoldMs) && !rules.turnPiece(app.state,p)) {
        app.shake={id:p.id,at:now()}; hint('转不过去，碰到边了',650);clue.failures++;
      } else if (g.mode==='drag') {
        if (v.kind==='merge') {
          const target=app.state.pieces.find(t=>t.id===v.target);
          const r=rules.merge(app.state,p,target);
          learnRecipes([r]);
          hint(data.items[r.product][0],T.nameHold,r.product,target.id);
          advanced=true;
        } else if (v.kind==='valid') {
          advanced=p.x===null;
          if(rules.place(app.state,p,v.dest.x,v.dest.y)) drop();
        }
        else if (v.kind==='post') {rules.mail(app.state,p);hint('已寄回家 · 点邮戳取回',900);}
        else if (v.kind==='bag' && p.x!==null) { p.x=null; p.y=null;clue.failures++; }
        else if (v.kind==='invalid') {hint('这里放不下',600);clue.failures++;}
      } else if (g.mode==='zip') releaseZip(g,x,y);
      else if (g.mode==='ad' && L.inRect(ui().clueButton,x,y))clue.adAt=now()+app.state.level.hints.adMs;
      app.gesture=null; app.preview=null;
      if(clue.pose && !needsPose(clue.pose)){
        clue.pose=null;advanced=true;
      }
      if(advanced)Object.assign(clue,{failures:0,lastProgress:now()});
      if(!unfinished())Object.assign(clue,{pose:null,whole:false,adAt:null,failures:0,lastProgress:now()});
      updateClue(now());
      feedback(before);
    }
    function input(kind,x,y) {
      tick();
      app.lastInput=now();
      if (kind==='cancel') {
        const g=app.gesture;
        if(g?.mode==='zip' && g.travel>0)app.zipBack={from:g.travel,at:now()};
        app.gesture=null; app.preview=null;app.scrollSpeed=0;app.scrollPull=0;
      }
      else if (kind==='down') { app.scrollSpeed=0;down(x,y);app.scrollPull=0; }
      else if (kind==='move') move(x,y);
      else if (kind==='up') up(x,y);
    }
    function idleGlow(p) {
      const elapsed=now()-app.lastInput;
      if(app.gesture || app.state.zipped || elapsed<15000 || elapsed>=16600 || !['camera','film'].includes(p.type))return 0;
      if(!['camera','film'].every(type=>app.state.pieces.some(item=>item.type===type && !item.mailed)))return 0;
      return 12*Math.sin(Math.PI*(elapsed-15000)/1600)**2;
    }
    Object.assign(app,{ui,input,tick,open,now,idleGlow,clueButtonVisible,zipProgress});
    open(3);
    return app;
  }
  const api={create};
  if (typeof module==='object') module.exports=api;
  else globalThis.GridPlay=api;
})();
