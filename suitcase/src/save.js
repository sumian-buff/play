(function(root,make){
  if(typeof module==='object')module.exports=make(require('./content'),require('./rules'));
  else root.BagSave=make(root.BagContent,root.BagRules);
})(this,function(C,R){
  'use strict';
  const dateKey=(date=new Date())=>[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
  const dayNumber=key=>Math.floor(Date.parse(key+'T00:00:00Z')/86400000);
  function fresh(day,rand=Math.random){
    return {v:2,number:String(Math.floor(rand()*10000)).padStart(4,'0'),first:day,days:[],arrivals:[],opens:0,seconds:0,
      starts:0,finishes:0,ads:{mystery:0,double:0,extra:0,refresh:0,heart:0,express:0},sound:true,
      trips:0,farthest:0,highest:0,bestScore:0,found:[],collection:[],daily:{},active:'story',story:null,dailyRun:null,
      tutorialDone:false,tutorial:null,sparkHintSeen:false};
  }
  function restore(old,day){
    if(old?.v===2){
      old.tutorialDone??=Boolean(old.trips||old.story?.entered||old.starts||old.finishes);
      old.sparkHintSeen??=Boolean(old.story?.index>2);
      return old;
    }
    const s=fresh(day);
    if(old?.v===1){
      for(const k of ['number','first','days','arrivals','opens','seconds','starts','finishes','sound']){
        if(old[k]!==undefined)s[k]=old[k];
      }
      s.arrivals=old.arrivals||[old.first];Object.assign(s.ads,old.ads);
      s.bestScore=Math.max(0,...Object.values(old.best||{}).map(b=>b.score));
    }
    return s;
  }
  function visit(s,day){
    s.opens++;if(!s.days.includes(day))s.days.push(day);
    if(!s.arrivals.includes(day))s.arrivals.push(day);
  }
  function newBox(L){
    return {levelId:L.id,placed:{...L.fixed},angles:{},starts:[L.starter],started:false,end:null};
  }
  function journey(route,seed,day='',extra=0){
    const L=day?C.daily(day,extra):C.byId[route[0]];
    return {route,seed,date:day,extra,index:0,hearts:2,revived:false,refreshes:0,stickers:[...(L.initial||[])],
      total:0,peak:0,newFound:[],entered:false,phase:'pack',offers:[],run:newBox(L)};
  }
  function startStory(s,seed){
    s.story=journey(C.itinerary(seed),seed);s.active='story';return s.story;
  }
  function openDaily(s,day,extra=0){
    if(s.dailyRun?.date!==day||s.dailyRun.extra!==extra){
      const L=C.daily(day,extra);s.dailyRun=journey(['daily'],L.seed,day,extra);
      for(const id of L.initial)if(!s.collection.includes(id))s.collection.push(id);
    }
    s.active='dailyRun';return s.dailyRun;
  }
  function openLesson(s,index=0){
    if(index===C.lessons.length){s.tutorialDone=true;s.tutorial=null;return;}
    s.tutorial={index,lesson:true,phase:'pack',stickers:[],run:newBox(C.lessons[index])};
  }
  const levelOf=t=>t.lesson?C.lessons[t.index]:t.date?C.daily(t.date,t.extra):C.byId[t.route[t.index]];
  const options=t=>({starts:t.run.starts,stickers:t.stickers});
  function markStart(s,t){
    if(t.lesson)return;
    if(!t.entered){t.entered=true;if(!t.date)s.trips++;}
    if(!t.date)s.farthest=Math.max(s.farthest,t.index+1);
    if(!t.run.started){t.run.started=true;s.starts++;}
  }
  function offer(t){
    return C.offers(t.stickers,t.run.end.stars,(t.seed+Math.imul(t.index+1,2654435761)+t.refreshes*104729)>>>0,t.offers);
  }
  function settle(s,t){
    const L=levelOf(t),run=t.run;
    if(run.end)return run.end;
    if(t.phase!=='pack'||!R.complete(L,run.placed))return null;
    const r=R.evaluate(L,run.placed,options(t));
    if(t.lesson){
      const p=run.placed[L.lesson.piece],target=L.lesson.target;
      if(p.x!==target.x||p.y!==target.y||p.r!==target.r||!r.stars)return null;
      for(const id of r.discoveries)if(!s.found.includes(id))s.found.push(id);
      run.end={score:r.score,combo:r.combo,stars:r.stars};
      return run.end;
    }
    markStart(s,t);s.finishes++;
    Object.assign(t,R.arrival(t,r));
    s.highest=Math.max(s.highest,r.combo);s.bestScore=Math.max(s.bestScore,r.score);
    for(const id of r.discoveries)if(!s.found.includes(id)){s.found.push(id);t.newFound.push(id);}
    run.end={score:r.score,combo:r.combo,stars:r.stars,blocked:r.blocked.length,
      smell:new Set(r.penalties.filter(e=>e.id==='smell').map(e=>e.to)).size,
      wake:new Set(r.penalties.filter(e=>e.id==='wake').map(e=>e.to)).size};
    if(t.phase==='shop')t.offers=offer(t);
    if(t.date&&t.phase==='postcard'){
      const prev=s.daily[t.date]||{score:0,stars:0,extra:0};
      s.daily[t.date]={score:Math.max(prev.score,r.score),stars:Math.max(prev.stars,r.stars),extra:t.extra};
    }
    return run.end;
  }
  function choose(s,t,id){
    if(t.phase!=='shop'||!t.offers.includes(id))return false;
    t.stickers.push(id);if(!s.collection.includes(id))s.collection.push(id);
    t.index++;s.farthest=Math.max(s.farthest,t.index+1);t.run=newBox(levelOf(t));
    t.phase='pack';t.offers=[];return true;
  }
  function retry(t){
    if(t.phase!=='retry')return false;
    t.run.end=null;t.run.started=false;t.phase='pack';return true;
  }
  function canAd(t,kind){
    switch(kind){
      case 'refresh':return t.phase==='shop'&&t.refreshes<2;
      case 'heart':return t.phase==='postcard'&&t.hearts===0&&!t.revived;
      case 'express':return Boolean(t.date)&&!t.extra&&t.phase==='postcard';
      default:return false;
    }
  }
  function reward(s,t,kind){
    if(!canAd(t,kind))return t;
    if(kind==='refresh'){t.refreshes++;t.offers=offer(t);}
    if(kind==='heart'){t.revived=true;t.hearts=1;t.phase='retry';retry(t);}
    if(kind==='express')return openDaily(s,t.date,1);
    return t;
  }
  function selectStart(t,id,slot){
    if(t.phase!=='pack'||!t.run.placed[id])return false;
    if(slot===1&&!t.stickers.includes('twins'))return false;
    const L=levelOf(t);
    if(slot===0&&L.station<3)return false;
    if(slot===1&&id===t.run.starts[0])return false;
    if(slot===0&&t.run.starts[1]===id)t.run.starts.pop();
    t.run.starts[slot]=id;return true;
  }
  function cardTotal(t){return t.total+(!t.run.end?.stars?(t.run.end?.score||0):0);}
  return {dateKey,dayNumber,fresh,restore,visit,startStory,openDaily,openLesson,levelOf,options,markStart,settle,choose,retry,
    canAd,reward,selectStart,cardTotal};
});
