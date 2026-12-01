(function(root,make){
  if(typeof module==='object')module.exports=make(require('./content'),require('./rules'),require('./journal'));
  else root.BagSave=make(root.BagContent,root.BagRules,root.BagJournal);
})(this,function(C,R,J){
  'use strict';
  const dateKey=(date=new Date())=>[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
  const dayNumber=key=>Math.floor(Date.parse(key+'T00:00:00Z')/86400000);
  function fresh(day,rand=Math.random){
    return {v:3,meta:J.fresh(day),number:String(Math.floor(rand()*10000)).padStart(4,'0'),first:day,days:[],arrivals:[],opens:0,seconds:0,
      starts:0,finishes:0,ads:{mystery:0,double:0,extra:0,refresh:0,heart:0,express:0,parcel:0,journal:0},sound:true,
      trips:0,farthest:0,highest:0,bestScore:0,found:[],collection:[],daily:{},active:'story',story:null,dailyRun:null,
      tutorialDone:false,tutorial:null,sparkHintSeen:false};
  }
  function restore(old,day){
    const s=fresh(day);
    if(!old||![1,2,3].includes(old.v))return s;
    const raw=JSON.parse(JSON.stringify(old));
    const defaults=s.ads;
    Object.assign(s,raw);s.v=3;s.ads={...defaults,...raw.ads};
    s.arrivals=raw.arrivals||[s.first];
    if(raw.v===1){
      s.bestScore=Math.max(s.bestScore||0,...Object.values(raw.best||{}).map(b=>b.score||0));
      // V1 discoveries used a different vocabulary. Preserve their original IDs as well.
      s.legacyFound=raw.found||[];s.found=s.legacyFound.filter(id=>C.reactions.some(r=>r.id===id));
    }
    s.tutorialDone=raw.tutorialDone??Boolean(s.trips||s.story?.entered||s.starts||s.finishes);
    s.sparkHintSeen=raw.sparkHintSeen??Boolean(s.story?.index>2);
    if(raw.v<3){
      s.meta=J.fresh(day);
      if(s.dailyRun)s.dailyRun.classicDaily=true;
      if(s.trips>0)apply(s,{type:'legacy',km:Math.max(500,Math.min(1500,Math.ceil(s.bestScore/5))),score:s.bestScore,combo:s.highest,stations:s.farthest});
    }
    return s;
  }
  function apply(s,event){s.meta=J.update(s.meta,event);return s.meta;}
  function visit(s,day){
    apply(s,{type:'day',date:day});s.opens++;if(!s.days.includes(day))s.days.push(day);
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
    if(s.story?.phase==='postcard')finishTrip(s,s.story);
    const city=s.meta.selectedCityId,t=journey(C.itinerary(seed,city),seed);
    t.cityId=city;t.gifts=s.meta.offlineParcel.activeGifts.slice();t.stars=0;
    if(t.gifts.includes('heart'))t.hearts=3;
    for(const id of t.gifts.filter(id=>C.stickerById[id]))if(!s.collection.includes(id))s.collection.push(id);
    if(s.meta.dailyJournal.goldTicketCount){
      t.goldOffers=C.shuffle(C.stickers.filter(st=>st.gold),C.random(seed)).slice(0,3).map(st=>st.id);
      // The offer sits beside the first box so returning players can immediately pack.
    }
    apply(s,{type:'depart'});s.story=t;s.active='story';return t;
  }
  function openDaily(s,day,extra=0){
    if(s.dailyRun?.date!==day||s.dailyRun.extra!==extra){
      const L=C.daily(day,extra);s.dailyRun=journey(['daily'],L.seed,day,extra);
      for(const id of L.initial)if(!s.collection.includes(id))s.collection.push(id);
    }
    s.active='dailyRun';return s.dailyRun;
  }
  function openLesson(s,index=0){
    if(index===C.lessons.length){if(!s.tutorialDone)apply(s,{type:'lesson'});s.tutorialDone=true;s.tutorial=null;return;}
    s.tutorial={index,lesson:true,phase:'pack',stickers:[],run:newBox(C.lessons[index])};
  }
  const levelOf=t=>t.lesson?C.lessons[t.index]:t.date?C.daily(t.date,t.extra,t.classicDaily):C.byId[t.route[t.index]];
  const options=t=>({starts:t.run.starts,stickers:[...new Set([...t.stickers,...(t.gifts||[]).filter(id=>C.stickerById[id])])],
    startup:t.gifts?.includes('battery')&&t.index<3?200:50});
  function chooseGold(s,t,id){
    if(t.phase!=='pack'||!t.goldOffers?.includes(id)||!s.meta.dailyJournal.goldTicketCount)return false;
    apply(s,{type:'ticket'});
    t.stickers.push(id);if(!s.collection.includes(id))s.collection.push(id);
    t.phase='pack';delete t.goldOffers;return true;
  }
  function finishTrip(s,t){
    if(t.date||t.phase!=='postcard'||!t.run.end||t.run.end.booked)return;
    const cleared=t.index===4&&t.run.end.stars>0,score=Math.max(t.recordScore||0,cardTotal(t));
    const km=J.storyKm(score,cleared,t.gifts),added=Math.max(0,km-(t.receipt||0));
    const card={cityId:t.cityId||'station',date:s.meta.dailyJournal.date,score,maxCombo:t.peak,stationsReached:t.index+1,
      stickers:t.stickers.slice(),newReactions:t.newFound.slice()};
    apply(s,{type:'finish',card,cardId:t.cardId,stars:t.stars??(t.index+t.run.end.stars),km:added,cleared});
    t.cardId??=s.meta.cardSerial;t.recordScore=score;t.receipt=km;t.run.end.booked=true;
  }
  function markStart(s,t){
    if(t.lesson)return;
    if(!t.entered){t.entered=true;if(!t.date)s.trips++;}
    if(!t.date)s.farthest=Math.max(s.farthest,t.index+1);
    if(!t.run.started){t.run.started=true;s.starts++;}
  }
  function offer(t){
    return C.offers(options(t).stickers,t.run.end.stars,(t.seed+Math.imul(t.index+1,2654435761)+t.refreshes*104729)>>>0,t.offers);
  }
  function settle(s,t){
    const L=levelOf(t),run=t.run;
    if(run.end)return run.end;
    if(t.phase!=='pack'||!R.complete(L,run.placed))return null;
    const r=R.evaluate(L,run.placed,options(t));
    if(!t.lesson)delete t.goldOffers;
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
    // V2 kept the station number but no running star total. Each passed station guarantees one star.
    if(r.stars)t.stars=(t.stars??t.index)+r.stars;
    apply(s,{type:'box',result:r,spark:!!run.sparkChanged,frostMuted:L.pieces.some(it=>it.type==='clock'&&L.frost?.some(([x,y])=>R.cellsOf(it,run.placed[it.id]).some(([u,v])=>u===x&&v===y)))});
    if(t.phase==='shop')t.offers=offer(t);
    if(t.phase==='postcard'&&!t.date)finishTrip(s,t);
    if(t.date&&t.phase==='postcard'){
      const prev=s.daily[t.date]||{score:0,stars:0,extra:0};
      const paid=prev.paid||{},key=t.extra?'express':'normal';
      if(r.stars&&!paid[key]){apply(s,{type:'daily',extra:t.extra,date:t.date});paid[key]=true;t.receipt=t.extra?300:400;}
      s.daily[t.date]={paid,score:Math.max(prev.score,r.score),stars:Math.max(prev.stars,r.stars),extra:t.extra};
    }
    return run.end;
  }
  function choose(s,t,id){
    if(t.phase!=='shop'||!t.offers.includes(id))return false;
    t.stars??=t.index+t.run.end.stars;
    apply(s,{type:'shop'});
    t.stickers.push(id);if(!s.collection.includes(id))s.collection.push(id);
    t.index++;s.farthest=Math.max(s.farthest,t.index+1);t.run=newBox(levelOf(t));
    t.phase='pack';t.offers=[];return true;
  }
  function retry(t){
    if(t.phase!=='retry')return false;
    t.run.end=null;t.run.started=false;t.phase='pack';return true;
  }
  function canAd(t,kind,s){
    if(s&&!J.remaining(s.meta,kind))return false;
    if(kind==='parcel')return !!s?.meta.offlineParcel.opened;
    if(kind==='journal')return !!s&&!s.meta.dailyJournal.extraTaskDone;
    if(!t)return false;
    switch(kind){
      case 'refresh':return t.phase==='shop'&&t.refreshes<2;
      case 'heart':return t.phase==='postcard'&&t.hearts===0&&!t.revived&&!t.closed;
      case 'express':return Boolean(t.date)&&!t.extra&&t.phase==='postcard'&&t.run.end?.stars>0;
      default:return false;
    }
  }
  function resumable(s,t){
    return !!t&&(t.phase!=='postcard'||t.run.awaitingResult||(!t.closed&&(t.receipt===undefined||canAd(t,'heart',s))));
  }
  function reward(s,t,kind){
    if(!canAd(t,kind,s))return t;
    apply(s,{type:'ad',kind});
    if(kind==='parcel')apply(s,{type:'gift',both:true});
    if(kind==='journal')apply(s,{type:'journalAd',first:s.first});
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
    if(t.run.starts[slot]!==id)t.run.sparkChanged=true;
    t.run.starts[slot]=id;return true;
  }
  function cardTotal(t){return t.total+(!t.run.end?.stars?(t.run.end?.score||0):0);}
  return {dateKey,dayNumber,fresh,restore,visit,startStory,openDaily,openLesson,levelOf,options,markStart,settle,choose,retry,
    J,apply,resumable,chooseGold,finishTrip,canAd,reward,selectStart,cardTotal};
});
