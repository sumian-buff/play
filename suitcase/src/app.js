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
    if(save.meta.offlineParcel.lastLeaveAt===null&&Number.isFinite(save.lastSeenAt))S.apply(save,{type:'leave',now:save.lastSeenAt});
    S.apply(save,{type:'return',now:clock().getTime()});
    if(!save.tutorialDone&&!save.tutorial)S.openLesson(save);
    const a={save,day,desk:false,cardPage:0,cardOrder:'time',ceremony:null,lidAt:0,trip:null,run:null,panel:null,ad:null,show:null,drag:null,press:null,slot:0,back:[],
      trayPage:0,albumPage:0,notice:null,observe:null,hits:[],t:0,storageOK:true,foreground:true};
    const painter=D.create(port.ctx,port.images);
    const persist=()=>{save.lastSeenAt=clock().getTime();a.storageOK=port.write(save);};
    const sound=name=>{if(save.sound)port.sound(name);};
    a.hit=(id,x,y,w,h)=>a.hits.push({id,x,y,w,h});
    a.name=it=>C.items[it.type].name;
    a.loose=()=>a.L.pieces.filter(it=>!a.run.placed[it.id]);
    a.lessonTarget=()=>a.L.lesson?.wrong&&!a.run.triedWrong?a.L.lesson.wrong:a.L.lesson?.target;
    a.sparkHint=()=>!a.trip.date&&!a.trip.lesson&&a.L.station===3&&!save.sparkHintSeen;
    function predict(placed){return R.evaluate(a.L,placed,S.options(a.trip));}
    function sync(){
      a.trayPage=clamp(a.trayPage,0,Math.max(0,Math.ceil(a.loose().length/4)-1));
      a.ready=R.complete(a.L,a.run.placed);
      if(a.ready&&a.L.lesson){
        const {piece,target}=a.L.lesson,p=a.run.placed[piece];
        a.ready=p.x===target.x&&p.y===target.y&&p.r===target.r;
      }
      a.prediction=predict(a.run.placed);
    }
    function bind(t){
      a.desk=false;a.ceremony=null;a.trip=t;a.L=S.levelOf(t);a.run=t.run;a.panel=t.phase==='pack'?null:t.phase;
      a.back=[];a.drag=null;a.press=null;a.notice=null;a.observe=null;a.show=null;a.trayPage=0;
      a.slot=a.L.station<3&&t.stickers.includes('twins')?1:0;
      sync();
      if(a.run.awaitingResult){
        showResult(a.prediction);
        a.show.time=a.show.duration;
        a.show.finale=true;
        a.show.waiting=true;
        a.show.index=a.show.beats.length-1;
        a.show.combo=a.prediction.combo;
        a.show.stamps=a.L.lesson?0:a.prediction.stars;
      }
      persist();
    }
    function current(){
      if(save.tutorial&&(!save.tutorialDone||a.trip?.lesson))return save.tutorial;
      const t=save[save.active];
      if(t?.date&&t.date!==day())return S.openDaily(save,day());
      return t||save.story;
    }
    function home(){
      a.desk=true;a.trip=null;a.run=null;a.L=null;a.drag=null;a.press=null;a.show=null;a.observe=null;a.ceremony=null;
      a.panel=null;a.back=[];a.lidAt=a.t;a.newLids=save.meta.boxStickers.fresh.slice();
      if(a.newLids.length){S.apply(save,{type:'seen'});sound('stamp');}
      persist();
    }
    function selectedTrip(){
      const city=save.meta.selectedCityId,active=save.story;
      return (active?.cityId||'station')===city?active:save.cityTrips?.[city];
    }
    a.resumeTrip=()=>{const t=selectedTrip();return S.resumable(save,t)?t:null;};
    function depart(){
      const city=save.meta.selectedCityId;
      if(save.story&&(save.story.cityId||'station')!==city){
        save.cityTrips??={};save.cityTrips[save.story.cityId||'station']=save.story;
        save.story=save.cityTrips[city]||null;delete save.cityTrips[city];
      }
      save.active='story';
      if(S.resumable(save,save.story))bind(save.story);
      else bind(S.startStory(save,newSeed()));
    }
    if(!save.tutorialDone)bind(save.tutorial);else home();
    function inform(text){a.notice={text,until:a.t+2200};}
    function place(it,p){
      if(a.L.fixed[it.id]||a.run.end||!R.valid(a.L,a.run.placed,it.id,p))return false;
      a.run.placed[it.id]=p;a.run.angles[it.id]=p.r;S.markStart(save,a.trip);
      const wrong=a.L.lesson?.wrong;
      if(wrong&&wrong.x===p.x&&wrong.y===p.y)a.run.triedWrong=true;
      const score=a.prediction.score;sync();sound(a.prediction.score>score?'note0':'drop');persist();return true;
    }
    function turn(d){
      const it=d.it,old=a.run.placed[it.id],r=(d.r+1)%4;
      if(!old){
        a.run.angles[it.id]=r;sound('drop');persist();return;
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
      if(L.lesson){
        p=a.lessonTarget();
        const target=D.position(L,d.it,p);
        if(Math.hypot(target.x-d.x,target.y-d.y)>g.cell*.76){d.preview=d.base;d.last='';return;}
      }else if(L.guide)p=R.tutorialSnap(L,a.run.placed,d.it,p.x,p.y,d.r)||p;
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
      if(!a.ready){if(!a.L.lesson)inform('还有 '+a.loose().length+' 件行李在外面');return;}
      if(a.run.end)return;
      if(!S.settle(save,a.trip))return;
      if(a.sparkHint())save.sparkHintSeen=true;
      a.run.awaitingResult=true;a.observe=null;persist();
      showResult(a.prediction);
      sound('latch');
    }
    function showResult(result){
      a.panel=null;
      a.show={result,...R.timeline(result),time:0,index:-1,phase:0,finale:false,waiting:false,
        cue:0,combo:0,comboAt:-Infinity,tier:0,tierAt:-Infinity,rollingTick:0,stamps:0};
    }
    function continueAfterResult(){
      delete a.run.awaitingResult;
      if(a.trip.lesson){
        S.openLesson(save,a.trip.index+1);if(save.tutorial)bind(save.tutorial);else home();return;
      }
      a.show=null;a.panel=a.trip.phase;a.postcardAt=a.t;persist();
    }
    function beginAd(kind){
      if(a.ad||!S.canAd(a.trip,kind,save))return;
      a.ad={kind,elapsed:0,date:day()};save.ads[kind]++;persist();
    }
    function open(panel){a.observe=null;a.back.push(a.panel);a.panel=panel;}
    function ceremony(kind,city){
      a.ceremony={kind,city,time:0,beat:-1};a.panel='ceremony';a.back=[];sound('latch');
    }
    function applyStamp(event){
      const before=save.meta.dailyJournal.weeklyBoxCount;S.apply(save,event);
      if(before<save.meta.dailyJournal.weeklyBoxCount)ceremony('chest');
      else sound('stamp');persist();
    }
    function action(id){
      refreshDay();
      if(id.startsWith('city:')){S.apply(save,{type:'select',id:id.slice(5)});persist();return;}
      if(id.startsWith('unlock:')){
        const city=id.slice(7),was=save.meta.unlockedCities.includes(city);
        S.apply(save,{type:'unlock',id:city});if(!was&&save.meta.unlockedCities.includes(city))ceremony('unlock',city);
        persist();return;
      }
      if(id.startsWith('claim:')){S.apply(save,{type:'claim',id:id.slice(6)});sound('stamp');persist();return;}
      if(id.startsWith('lid:')){S.apply(save,{type:'toggle',id:id.slice(4)});persist();return;}
      if(id.startsWith('gift:')){S.apply(save,{type:'gift',id:id.slice(5)});home();return;}
      if(id.startsWith('gold:')){if(S.chooseGold(save,a.trip,id.slice(5)))bind(a.trip);return;}
      if(id.startsWith('card:')){a.cardId=Number(id.slice(5));open('card');return;}
      if(id==='seal'){seal();return;}
      if(id.startsWith('ad-')){beginAd(id.slice(3));return;}
      if(id.startsWith('pick:')){
        if(S.choose(save,a.trip,id.slice(5)))bind(a.trip);
        return;
      }
      if(id.startsWith('spark:')||id.startsWith('observe-spark:')){
        if(!S.selectStart(a.trip,id.split(':')[1],a.slot)){inform('两个闪电要贴在不同的行李上');return;}
        if(a.sparkHint())save.sparkHintSeen=true;
        a.observe=null;
        sync();persist();sound('note1');return;
      }
      switch(id){
        case 'desk':
          if(a.trip?.phase==='postcard'&&!a.trip.date){S.finishTrip(save,a.trip);a.trip.closed=true;}
          home();break;
        case 'depart':depart();break;
        case 'history':a.historyPage=0;open(id);break;
        case 'older':a.historyPage++;break;
        case 'newer':a.historyPage=Math.max(0,a.historyPage-1);break;
        case 'map':case 'journal':case 'lids':case 'rule':case 'gold':open(id);break;
        case 'cards':a.cardPage=0;open(id);break;
        case 'card-order':a.cardOrder=a.cardOrder==='time'?'score':'time';a.cardPage=0;break;
        case 'card-page':a.cardPage=(a.cardPage+1)%Math.ceil(save.meta.postcards.length/4);break;
        case 'parcel':
          S.apply(save,{type:'open',seed:newSeed()});open(save.meta.offlineParcel.opened?'parcel':'parcelWait');persist();break;
        case 'stamp':applyStamp({type:'stamp'});break;
        case 'honor':if(S.J.honors(save.meta)){S.apply(save,{type:'honor'});ceremony('honor');persist();}break;
        case 'skip':if(a.ceremony)a.ceremony.time=a.ceremony.kind==='unlock'?3500:2500;break;
        case 'slot': a.slot=1-a.slot;break;
        case 'retry': if(S.retry(a.trip))bind(a.trip);break;
        case 'new': bind(S.startStory(save,newSeed()));break;
        case 'story':if(save.story){save.active='story';bind(save.story);}else depart();break;
        case 'tutorial': S.openLesson(save);bind(save.tutorial);break;
        case 'observe-close': a.observe=null;break;
        case 'rotate':{
          const it=a.observe.it;
          turn({it,r:a.run.placed[it.id]?.r??a.run.angles[it.id]??0});
          a.observe=null;break;
        }
        case 'journey':case 'settings':case 'records':case 'daily':case 'restart':
          open(id);break;
        case 'album':a.albumPage=0;open(id);break;
        case 'daily-open':{
          const t=save.dailyRun?.date===day()?save.dailyRun:S.openDaily(save,day());
          save.active='dailyRun';bind(t);break;
        }
        case 'page': a.trayPage=(a.trayPage+1)%Math.ceil(a.loose().length/4);break;
        case 'album-page':a.albumPage=(a.albumPage+1)%(1+Math.ceil(C.reactions.length/5));break;
        case 'close':a.panel=a.back.pop()||null;if(a.desk&&!a.panel)home();break;
        case 'sound':save.sound=!save.sound;sound('note1');persist();break;
      }
    }
    function hitAt(x,y){
      for(let i=a.hits.length-1;i>=0;i--){const h=a.hits[i];if(x>=h.x&&x<h.x+h.w&&y>=h.y&&y<h.y+h.h)return h.id;}
      return null;
    }
    function input(kind,x,y){
      if(kind==='cancel'){a.drag=null;a.press=null;return;}
      if(!a.foreground||a.ad)return;
      if(a.show){
        if(kind==='down'){port.unlock();a.press={show:true,waiting:a.show.waiting};}
        if(kind==='up'&&a.press?.show){
          const {waiting}=a.press;
          a.press=null;
          if(waiting)continueAfterResult();
          else if(a.show.time<a.show.rushAt){
            a.show.time=a.show.rushAt;a.show.cue=a.show.cues.length;
            a.show.index=a.show.beats.length-1;a.show.phase=1;
            a.show.combo=a.show.result.combo;a.show.finale=true;
          }
        }
        return;
      }
      if(kind==='down'){
        port.unlock();const hit=hitAt(x,y);
        if(hit&&!hit.startsWith('piece:')){
          if(hit!=='rotate'&&hit!=='observe-close'&&!hit.startsWith('observe-spark:'))a.observe=null;
          a.press={hit,x,y};return;
        }
        if(a.desk||a.panel||a.run?.end)return;
        let it,dx=0,dy=-16;
        if(hit)it=a.L.pieces.find(p=>p.id===hit.slice(6));
        else{
          const g=D.geometry(a.L),cx=Math.floor((x-g.x)/g.cell),cy=Math.floor((y-g.y)/g.cell);
          it=a.L.pieces.find(p=>a.run.placed[p.id]&&R.cellsOf(p,a.run.placed[p.id]).some(([u,v])=>u===cx&&v===cy));
          if(it){
            const pos=D.position(a.L,it,a.run.placed[it.id]);dx=pos.x-x;dy=pos.y-y;
          }
        }
        a.observe=null;
        if(it&&a.L.fixed[it.id]){a.press={it,x,y};return;}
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
          if(!d.moved){a.observe={it:d.it,x,y};return;}
          if(d.ok){place(d.it,d.candidate);return;}
          if(a.run.placed[d.it.id]&&y>=990&&y<=1160){
            delete a.run.placed[d.it.id];if(a.run.starts[1]===d.it.id)a.run.starts.pop();sync();persist();sound('drop');
          }else inform(d.candidate?'这里装不下，再挪一点':'把行李拖进箱子里');
        }
      }else if(kind==='up'&&a.press){
        const p=a.press;a.press=null;
        if(Math.hypot(x-p.x,y-p.y)>=38)return;
        if(p.it)a.observe={it:p.it,x,y};
        else if(p.hit===hitAt(x,y))action(p.hit);
      }
    }
    function refreshDay(){
      if(save.meta.dailyJournal.date===day())return;
      S.apply(save,{type:'day',date:day()});a.ad=null;
      if(!a.desk&&a.trip?.date&&a.trip.date!==day())bind(S.openDaily(save,day()));
      persist();
    }
    let sinceSave=0;
    function tick(delta){
      if(!a.foreground)return;
      refreshDay();
      if(a.ceremony){
        const e=a.ceremony;e.time+=delta;
        const beat=e.kind==='chest'?Math.min(7,Math.floor(e.time/200)):e.kind==='unlock'?[600,1600,2800].filter(n=>e.time>=n).length:0;
        while(e.beat<beat){e.beat++;sound(e.beat===7?'finish':'note'+e.beat);}
      }
      a.t+=delta;save.seconds+=delta/1000;sinceSave+=delta;
      if(sinceSave>=5000){
        const key=day();if(!save.days.includes(key))save.days.push(key);
        persist();sinceSave=0;
      }
      if(a.ad){
        a.ad.elapsed+=delta;
        if(a.ad.elapsed>=3000){
          const kind=a.ad.kind;a.ad=null;
          const count=save.meta.dailyJournal.weeklyBoxCount;
          const t=S.reward(save,a.trip,kind);
          if(kind==='journal'){if(save.meta.dailyJournal.weeklyBoxCount>count)ceremony('chest');persist();}
          else if(kind==='parcel')home();
          else bind(t);
          sound('note2');
        }
      }
      if(!a.show||a.show.waiting)return;
      const s=a.show;s.time=Math.min(s.duration,s.time+delta);
      while(s.index+1<s.beats.length&&s.time>=s.beats[s.index+1].at)s.index++;
      while(s.cue<s.cues.length&&s.cues[s.cue].at<=s.time){
        const cue=s.cues[s.cue++];
        if(cue.effect){sound('reaction:'+cue.effect+':'+cue.combo);continue;}
        if(cue.combo>s.combo){
          const tier=Math.min(3,Math.floor(cue.combo/5));
          sound('note'+(cue.combo-1));
          if(tier>s.tier){s.tier=tier;s.tierAt=cue.at;sound('tier:'+tier);}
          s.combo=cue.combo;s.comboAt=cue.at;
        }
      }
      if(s.index>=0){
        const beat=s.beats[s.index];s.phase=clamp((s.time-beat.at)/(beat.end-beat.at),0,1);
      }
      if(s.time>=s.rushAt)s.finale=true;
      if(s.finale&&s.time<s.stampAt){
        const tick=Math.floor((s.time-s.rushAt)/100);
        if(tick>s.rollingTick){s.rollingTick=tick;sound('tick');}
      }
      if(s.time>=s.stampAt&&!s.finished){
        s.finished=true;sound('finish');
      }
      if(s.finished&&!a.L.lesson){
        const stamps=clamp(1+Math.floor((s.time-s.stampAt-160)/180),0,s.result.stars);
        if(stamps>s.stamps){s.stamps=stamps;sound('stamp');}
      }
      if(s.time>=s.duration)s.waiting=true;
    }
    let last=null;
    function visible(active){
      if(active===a.foreground)return;
      if(!active&&last!==null){tick(Math.max(0,clock().getTime()-last));}
      a.foreground=active;last=null;a.press=null;a.drag=null;
      S.apply(save,{type:active?'return':'leave',now:clock().getTime()});
      if(active){
        if(a.ad?.date!==day())a.ad=null;
        S.visit(save,day());
        const t=a.desk?null:current();
        if(!a.desk&&t&&t!==a.trip){a.ad=null;bind(t);}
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
      await port.load([...Object.keys(C.items).flatMap(id=>[id,id+'-shadow']),...['station','bay','snow','market','parcel','medal_gold'].map(id=>'sticker_'+id)]);
    }catch(err){c.fillText('贴纸未能装入，请重新打开',375,730);return;}
    const app=create(port);port.onInput(app.input);port.lifecycle(app.visible);app.frame();return app;
  }
  return {create,start};
});