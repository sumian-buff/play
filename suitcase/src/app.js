(function(root,make){
  if(typeof module==='object')module.exports=make(require('./content'),require('./rules'),require('./save'),require('./draw'));
  else root.BagApp=make(root.BagContent,root.BagRules,root.BagSave,root.BagDraw);
})(this,function(C,R,S,D){
  'use strict';
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  function create(port,clock=()=>new Date()){
    const day=()=>S.dateKey(clock()),saved=port.read();
    const save=S.restore(saved,day()),newSeed=()=>Math.floor(Math.random()*4294967296);
    S.visit(save,day());
    if(!save.story)S.startStory(save,newSeed());
    const a={save,trip:null,run:null,panel:null,ad:null,show:null,drag:null,press:null,slot:0,back:[],
      trayPage:0,albumPage:0,notice:null,hits:[],t:0,storageOK:true,foreground:true};
    const painter=D.create(port.ctx,port.images);
    const persist=()=>{a.storageOK=port.write(save);};
    const sound=name=>{if(save.sound)port.sound(name);};
    a.hit=(id,x,y,w,h)=>a.hits.push({id,x,y,w,h});
    a.name=it=>C.items[it.type].name;
    a.loose=()=>a.L.pieces.filter(it=>!a.run.placed[it.id]);
    function predict(placed){return R.evaluate(a.L,placed,S.options(a.trip));}
    function sync(){
      a.trayPage=clamp(a.trayPage,0,Math.max(0,Math.ceil(a.loose().length/4)-1));
      a.ready=R.complete(a.L,a.run.placed);a.prediction=predict(a.run.placed);
    }
    function bind(t){
      a.trip=t;a.L=S.levelOf(t);a.run=t.run;a.panel=t.phase==='pack'?null:t.phase;
      a.back=[];a.drag=null;a.press=null;a.notice=null;a.show=null;a.trayPage=0;
      a.slot=a.L.station<3&&t.stickers.includes('twins')?1:0;
      sync();persist();
    }
    function current(){
      const t=save[save.active];
      if(t?.date&&t.date!==day())return S.openDaily(save,day());
      return t||save.story;
    }
    bind(current());
    function inform(text){a.notice={text,until:a.t+2200};}
    function place(it,p){
      if(a.L.fixed[it.id]||a.run.end||!R.valid(a.L,a.run.placed,it.id,p))return false;
      a.run.placed[it.id]=p;a.run.angles[it.id]=p.r;S.markStart(save,a.trip);
      const score=a.prediction.score;sync();sound(a.prediction.score>score?'note0':'drop');persist();return true;
    }
    function turn(d){
      const it=d.it,old=a.run.placed[it.id],r=(d.r+1)%4;
      if(!old){
        a.run.angles[it.id]=r;inform(a.name(it)+' · '+C.items[it.type].habit);sound('drop');persist();return;
      }
      if(a.L.guide){inform('教学箱会把行李转到轮廓里');return;}
      const next={...old,r};
      if(place(it,next))return;
      const candidates=[[-1,0],[0,-1],[1,0],[0,1],[-1,-1],[1,-1],[-1,1],[1,1]];
      for(const [dx,dy] of candidates)if(place(it,{x:old.x+dx,y:old.y+dy,r}))return;
      inform('这里转不开，拖回待装区就能转向');
    }
    function candidate(d,x,y){
      const L=a.L,g=D.geometry(L),sh=R.shapes[d.it.type][d.r];
      d.x=x+d.dx;d.y=y+d.dy;d.candidate=null;d.ok=false;
      if(x<g.x-13||x>g.x+g.w+13||y<g.y-13||y>g.y+g.h+13){d.preview=d.base;d.last='';return;}
      let p={x:clamp(Math.round((d.x-g.x)/g.cell-sh.w/2),0,L.w-sh.w),y:clamp(Math.round((d.y-g.y)/g.cell-sh.h/2),0,L.h-sh.h),r:d.r};
      if(L.guide)p=R.tutorialSnap(L,a.run.placed,d.it,p.x,p.y,d.r)||p;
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
      d.preview=d.ok?predict({...a.run.placed,[d.it.id]:p}):d.base;
    }
    function seal(){
      if(!a.ready){inform('还有 '+a.loose().length+' 件行李在外面');return;}
      if(a.run.end)return;
      const result=a.prediction;
      S.settle(save,a.trip);persist();
      a.show={result,...R.timeline(result),time:0,index:-1,phase:0,finale:false,finishPhase:0};
      sound('latch');
    }
    function beginAd(kind){
      if(a.ad||!S.canAd(a.trip,kind))return;
      a.ad={kind,elapsed:0};save.ads[kind]++;persist();
    }
    function open(panel){a.back.push(a.panel);a.panel=panel;}
    function action(id){
      if(id==='seal'){seal();return;}
      if(id.startsWith('ad-')){beginAd(id.slice(3));return;}
      if(id.startsWith('pick:')){
        if(S.choose(save,a.trip,id.slice(5)))bind(a.trip);
        return;
      }
      if(id.startsWith('spark:')){
        if(!S.selectStart(a.trip,id.slice(6),a.slot)){inform('两个闪电要贴在不同的行李上');return;}
        sync();persist();sound('note1');return;
      }
      switch(id){
        case 'slot': a.slot=1-a.slot;break;
        case 'retry': if(S.retry(a.trip))bind(a.trip);break;
        case 'new': bind(S.startStory(save,newSeed()));break;
        case 'story': save.active='story';bind(save.story);break;
        case 'journey':case 'settings':case 'records':case 'daily':case 'restart':
          open(id);break;
        case 'album':a.albumPage=0;open(id);break;
        case 'daily-open':{
          const t=save.dailyRun?.date===day()?save.dailyRun:S.openDaily(save,day());
          save.active='dailyRun';bind(t);break;
        }
        case 'page': a.trayPage=(a.trayPage+1)%Math.ceil(a.loose().length/4);break;
        case 'album-page':a.albumPage=(a.albumPage+1)%4;break;
        case 'close':a.panel=a.back.pop()||null;break;
        case 'sound':save.sound=!save.sound;sound('note1');persist();break;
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
          const base=predict(rest);
          a.drag={it,startX:x,startY:y,x,y,dx,dy,r:a.run.placed[it.id]?.r??a.run.angles[it.id]??0,
            moved:false,base,preview:base};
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
            delete a.run.placed[d.it.id];if(a.run.starts[1]===d.it.id)a.run.starts.pop();sync();persist();sound('drop');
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
          bind(S.reward(save,a.trip,kind));sound('note2');
        }
      }
      if(!a.show)return;
      const s=a.show;s.time+=delta;
      while(s.index+1<s.beats.length&&s.time>=s.beats[s.index+1].at){
        s.index++;const beat=s.beats[s.index];
        if(beat.kind==='wave')sound('note'+s.result.waves.indexOf(beat.events));
        else sound(beat.kind==='block'?'latch':'drop');
      }
      if(s.index>=0){
        const beat=s.beats[s.index];s.phase=clamp((s.time-beat.at)/(beat.end-beat.at),0,1);
      }
      if(s.time>=s.stampAt){
        if(!s.finale){s.finale=true;sound(s.result.stars?'finish':'latch');}
        s.finishPhase=clamp((s.time-s.stampAt)/(s.duration-s.stampAt),0,1);
      }
      if(s.time>=s.duration){a.show=null;a.panel=a.trip.phase;}
    }
    let last=null;
    function visible(active){
      if(active===a.foreground)return;
      if(!active&&last!==null){tick(Math.max(0,clock().getTime()-last));}
      a.foreground=active;last=null;a.press=null;a.drag=null;
      if(active){
        S.visit(save,day());
        const t=current();
        if(t!==a.trip){a.ad=null;bind(t);}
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
