(function(root,make){
  if(typeof module==='object')module.exports=make(require('./content'),require('./rules'),require('./save'),require('./draw'));
  else root.BagApp=make(root.BagContent,root.BagRules,root.BagSave,root.BagDraw);
})(this,function(C,R,S,D){
  'use strict';
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  function create(port,clock=()=>new Date()){
    const day=()=>S.dateKey(clock()),saved=port.read();
    const save=saved?.v===1?saved:S.fresh(day());
    S.visit(save,day());
    const a={save,run:save.runs[save.active]||S.enter(save,C.levels[0]),panel:null,ad:null,show:null,drag:null,press:null,
      trayPage:0,albumPage:0,flash:null,notice:null,hits:[],t:0,storageOK:true,foreground:true};
    const painter=D.create(port.ctx,port.images);
    const persist=()=>{a.storageOK=port.write(save);};
    const sound=name=>{if(save.sound)port.sound(name);};
    a.hit=(id,x,y,w,h)=>a.hits.push({id,x,y,w,h});
    a.name=it=>a.run.mystery?.id===it.id?a.run.mystery.name:C.items[it.type].name;
    a.loose=()=>a.L.pieces.filter(it=>!a.run.placed[it.id]);
    function sync(){
      a.L=S.levelOf(a.run);
      a.trayPage=clamp(a.trayPage,0,Math.max(0,Math.ceil(a.loose().length/4)-1));
      a.ready=R.complete(a.L,a.run.placed);
      a.idleEvents=R.evaluate(a.L,a.run.placed,a.run.mystery).events;
    }
    function bindRun(run){
      a.run=run;a.drag=null;a.press=null;a.flash=null;a.notice=null;a.show=null;a.trayPage=0;
      a.panel=run.end?'result':null;sync();persist();
    }
    function currentDaily(){
      if(a.run.levelId==='daily'&&a.run.date!==day()){
        const today=day();
        return S.enter(save,C.daily(today,save.daily[today]?.extra||0));
      }
      return a.run;
    }
    bindRun(currentDaily());
    function inform(text){a.notice={text,until:a.t+2100};}
    function audition(it,p){
      const events=R.preview(a.L,a.run.placed,it.id,p,a.run.mystery)||[];
      a.flash={events,until:a.t+1000};sound(events.length?'note0':'drop');
    }
    function place(it,p){
      if(a.L.fixed[it.id]||a.run.end||!R.valid(a.L,a.run.placed,it.id,p))return false;
      audition(it,p);a.run.placed[it.id]=p;a.run.angles[it.id]=p.r;S.markStart(save,a.run);
      sync();persist();return true;
    }
    function turn(d){
      const it=d.it,old=a.run.placed[it.id],r=(d.r+1)%4;
      if(!old){
        a.run.angles[it.id]=r;inform(a.name(it)+' · '+C.items[it.type].habit);sound('drop');persist();return;
      }
      const next={...old,r};
      if(place(it,next))return;
      const candidates=[[-1,0],[0,-1],[1,0],[0,1],[-1,-1],[1,-1],[-1,1],[1,1]];
      for(const [dx,dy] of candidates)if(place(it,{x:old.x+dx,y:old.y+dy,r}))return;
      inform('这里转不开，拖回待装区就能转向');
    }
    function candidate(d,x,y){
      const L=a.L,g=D.geometry(L),sh=R.shapes[d.it.type][d.r];
      d.x=x+d.dx;d.y=y+d.dy;d.candidate=null;d.ok=false;
      if(x<g.x-13||x>g.x+g.w+13||y<g.y-13||y>g.y+g.h+13){d.reactions=[];d.projected=d.baseEvents;d.last='';return;}
      let p={x:clamp(Math.round((d.x-g.x)/g.cell-sh.w/2),0,L.w-sh.w),y:clamp(Math.round((d.y-g.y)/g.cell-sh.h/2),0,L.h-sh.h),r:d.r};
      if(L.id===1&&d.it.type==='ice')p={x:1,y:0,r:d.r};
      if(!R.valid(L,a.run.placed,d.it.id,p)){
        let best=null,dist=g.cell*.74;
        for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
          const q={x:p.x+dx,y:p.y+dy,r:p.r};
          if(!R.valid(L,a.run.placed,d.it.id,q))continue;
          const at=D.position(L,d.it,q),away=Math.hypot(at.x-d.x,at.y-d.y);
          if(away<dist){best=q;dist=away;}
        }
        if(best)p=best;
      }
      d.candidate=p;d.ok=R.valid(L,a.run.placed,d.it.id,p);
      const key=[p.x,p.y,p.r].join('/');if(d.last===key)return;
      d.last=key;
      d.projected=d.ok?R.evaluate(L,{...a.run.placed,[d.it.id]:p},a.run.mystery).events:d.baseEvents;
      d.reactions=d.ok?R.affected(d.projected,d.it.id,d.baseKeys):[];
    }
    function seal(){
      if(!a.ready){inform('还有 '+a.loose().length+' 件行李在外面');return;}
      if(a.run.end)return;
      const events=R.evaluate(a.L,a.run.placed,a.run.mystery).events;
      S.settle(save,a.L,a.run);persist();
      const beats=[];let endAt=460;
      events.forEach((e,i)=>{beats.push(endAt);endAt+=Math.max(430,850-i*53)+(e.points<0?50:0);});
      a.flash=null;a.show={events,beats,endAt,time:0,index:-1,phase:0,finale:false,finishPhase:0};sound('latch');
    }
    function beginAd(kind){
      if(a.ad)return;
      if(kind==='mystery'&&(a.run.started||a.run.mystery||a.run.end))return;
      if(kind==='double'&&(!a.run.end||a.run.end.bonus))return;
      if(kind==='extra'&&(a.L.id!=='daily'||!a.run.end))return;
      if(kind==='extra'&&a.run.nextExtra){bindRun(S.enter(save,C.daily(a.L.date,a.run.nextExtra)));return;}
      a.ad={kind,elapsed:0};save.ads[kind]++;persist();
    }
    function action(id){
      if(id==='seal'){seal();return;}
      if(id.startsWith('ad-')){beginAd(id.slice(3));return;}
      if(id.startsWith('level:')){
        const L=C.levels[Number(id.slice(6))-1];
        if(L&&L.id<=save.unlocked){const key=S.keyOf(L);bindRun(S.enter(save,L,Boolean(save.runs[key]?.end)));}
        return;
      }
      switch(id){
        case 'next': if(a.L.id<8&&save.unlocked>a.L.id)bindRun(S.enter(save,C.levels[a.L.id]));break;
        case 'replay': bindRun(S.enter(save,a.L,true));break;
        case 'levels':case 'settings':case 'records':case 'album':case 'daily':
          a.panel=id;a.albumPage=0;break;
        case 'daily-open':{
          const today=day(),extra=save.daily[today]?.extra||0;bindRun(S.enter(save,C.daily(today,extra)));break;
        }
        case 'page': a.trayPage=(a.trayPage+1)%Math.ceil(a.loose().length/4);break;
        case 'album-page': a.albumPage=1-a.albumPage;break;
        case 'close': a.panel=a.panel==='records'?'settings':a.run.end?'result':null;break;
        case 'sound': save.sound=!save.sound;sound('note1');persist();break;
      }
    }
    function hitAt(x,y){
      for(let i=a.hits.length-1;i>=0;i--){const h=a.hits[i];if(x>=h.x&&x<h.x+h.w&&y>=h.y&&y<h.y+h.h)return h.id;}
      return null;
    }
    function input(kind,x,y){
      if(kind==='cancel'){a.drag=null;a.press=null;return;}
      if(!a.foreground||a.ad||a.show)return;
      if(kind==='down'){
        port.unlock();const hit=hitAt(x,y);
        if(hit&&!hit.startsWith('piece:')){a.press={hit,x,y};return;}
        if(a.panel||a.run.end)return;
        let it,dx=0,dy=-16;
        if(hit)it=a.L.pieces.find(p=>p.id===hit.slice(6));
        else{
          const g=D.geometry(a.L),cx=Math.floor((x-g.x)/g.cell),cy=Math.floor((y-g.y)/g.cell);
          it=a.L.pieces.find(p=>a.run.placed[p.id]&&R.cellsOf(p,a.run.placed[p.id]).some(([u,v])=>u===cx&&v===cy));
          if(it){
            if(a.L.fixed[it.id]){inform(a.name(it)+' · '+C.items[it.type].habit);return;}
            const pos=D.position(a.L,it,a.run.placed[it.id]);dx=pos.x-x;dy=pos.y-y;
          }
        }
        if(it){
          const rest={...a.run.placed};delete rest[it.id];
          const baseEvents=R.evaluate(a.L,rest,a.run.mystery).events;
          a.drag={it,startX:x,startY:y,x,y,dx,dy,r:a.run.placed[it.id]?.r??a.run.angles[it.id]??0,
            moved:false,reactions:[],baseEvents,baseKeys:new Set(baseEvents.map(e=>e.key)),projected:baseEvents};
        }
        return;
      }
      const d=a.drag;
      if(d&&(kind==='move'||kind==='up')){
        if(Math.hypot(x-d.startX,y-d.startY)>8)d.moved=true;
        if(d.moved)candidate(d,x,y);
        if(kind==='up'){
          a.drag=null;
          if(!d.moved){turn(d);return;}
          if(d.ok){place(d.it,d.candidate);return;}
          if(a.run.placed[d.it.id]&&y>=990&&y<=1160){
            delete a.run.placed[d.it.id];a.flash=null;sync();persist();sound('drop');
          }else inform(d.candidate?'这里装不下，再挪一点':'把行李拖进箱子里');
        }
      }else if(kind==='up'&&a.press){
        const p=a.press;a.press=null;if(p.hit===hitAt(x,y)&&Math.hypot(x-p.x,y-p.y)<38)action(p.hit);
      }
    }
    let sinceSave=0;
    function tick(delta){
      if(!a.foreground)return;
      a.t+=delta;save.seconds+=delta/1000;sinceSave+=delta;
      if(sinceSave>=5000){
        const key=day();if(!save.days.includes(key))save.days.push(key);
        persist();sinceSave=0;
      }
      if(a.ad){
        a.ad.elapsed+=delta;
        if(a.ad.elapsed>=3000){
          const kind=a.ad.kind;a.ad=null;
          const run=S.reward(save,a.L,a.run,kind);
          if(kind==='extra')bindRun(run);
          else{sync();if(kind==='mystery'){a.trayPage=Math.max(0,Math.floor(a.loose().findIndex(it=>it.id===a.run.mystery.id)/4));inform('换到了'+a.run.mystery.name+'，贴住邻居有惊喜');}persist();}
          sound('note2');
        }
      }
      if(!a.show)return;
      const s=a.show;s.time+=Math.min(delta,100);
      const next=s.index+1;
      if(next<s.beats.length&&s.time>=s.beats[next]){
        s.index=next;const event=s.events[next];sound(event.points<0?'latch':'note'+Math.min(6,event.combo-2));
      }
      if(s.index>=0){const start=s.beats[s.index],end=s.beats[s.index+1]??s.endAt;s.phase=clamp((s.time-start)/(end-start),0,1);}
      if(s.time>=s.endAt){
        if(!s.finale){s.finale=true;sound('finish');}
        s.finishPhase=clamp((s.time-s.endAt)/1350,0,1);
        if(s.finishPhase===1){a.show=null;a.panel='result';}
      }
    }
    let last=null;
    function visible(active){
      if(active===a.foreground)return;
      if(!active&&last!==null){tick(Math.max(0,clock().getTime()-last));}
      a.foreground=active;last=null;a.press=null;a.drag=null;
      if(active){
        S.visit(save,day());
        const run=currentDaily();
        if(run!==a.run){a.ad=null;bindRun(run);}
      }
      persist();
    }
    function render(){const view=port.begin();painter.render(a,a.t,view);}
    function frame(){
      const now=clock().getTime();
      if(a.foreground&&(last===null||now-last>=29)){
        tick(last===null?0:Math.max(0,now-last));last=now;render();
      }
      port.frame(frame);
    }
    return {state:a,input,tick,render,visible,frame};
  }
  async function start(port){
    port.begin();const c=port.ctx;
    c.fillStyle='#604335';c.textAlign='center';c.font='bold 34px sans-serif';c.fillText('正在打开行李箱…',375,650);
    try{
      await port.load(Object.keys(C.items).flatMap(id=>[id,id+'-shadow']));
    }catch(err){c.fillText('贴纸未能装入，请重新打开',375,730);return;}
    const app=create(port);port.onInput(app.input);port.lifecycle(app.visible);app.frame();return app;
  }
  return {create,start};
});
