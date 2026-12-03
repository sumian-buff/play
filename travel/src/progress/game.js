(function(root,make){
  if(typeof module==='object')module.exports=make(require('../../data/cities'),require('../../data/economy'),require('../../data/stars'),require('../engine/rules'),require('./room'),require('./daily'));
  else root.TravelGame=make(root.TravelData,root.TravelMoney,root.TravelStars,root.TravelRules,root.TravelRoom,root.TravelDaily);
})(this,function(C,E,stars,R,room,Daily){
  'use strict';
  const hour=3600000;
  const economyStats={tripPausedMs:0,residencePausedMs:0,ticketSpend:0,lodgingSpend:0,residenceSpend:0,
    residences:0,summaries:0,souvenirs:0,goldStamps:0};
  function fresh(now){
    return {version:2,scene:'story',wallet:0,trip:null,box:null,collection:{},best:{},graduated:null,serial:0,
      residence:null,residenceReceipt:null,cityAwards:{},
      room:{wall:[],shelf:[],favorites:{wall:null,shelf:null}},sales:0,receipt:null,
      bank:{ms:0,earned:0},seen:now,stats:{id:'T'+now.toString(36).toUpperCase(),since:now,opens:0,playMs:0,
        firstBoxAt:null,firstBurstMs:null,trips:0,days:0,tidy:0,wages:0,ads:0,...economyStats}};
  }
  function cityLevels(city){
    return typeof C.cityLevels==='function'?C.cityLevels(city):C.levels.filter(l=>l.city===city);
  }
  function levelBest(s,id){
    const best=typeof C.levelBest==='function'?C.levelBest(s,id):s.best[id];
    return {stars:best?.stars||0,score:best?.score||0};
  }
  function cityScore(s,city){
    if(typeof C.cityScore==='function')return C.cityScore(s,city);
    return cityLevels(city).reduce((sum,l)=>sum+levelBest(s,l.id).score,0);
  }
  function cityProgress(s,city){
    const levels=cityLevels(city),a=s.cityAwards?.[city]||{};
    const best=levels.map(l=>levelBest(s,l.id)),total=levels.length;
    return {total,cleared:best.filter(b=>b.stars>=1).length,perfect:best.filter(b=>b.stars>=3).length,
      score:cityScore(s,city),summary:!!a.summary,souvenir:!!a.souvenir,gold:!!a.gold,
      residenceComplete:!!a.residenceComplete};
  }
  function prizePool(city){
    const configured=E.cities[city]?.permanent||[];
    const packed=cityLevels(city).flatMap(l=>l.pieces.map(p=>p.type));
    return [...new Set([...configured,...packed])];
  }
  function awards(s,city){return s.cityAwards[city]||(s.cityAwards[city]={});}
  function addMissing(s,id,items){
    if(id&&!s.collection[id]&&!s.trip?.loot[id]&&!items[id])items[id]=1;
  }
  function giveMilestones(s,city,items){
    const c=E.cities[city],p=cityProgress(s,city),prizes={summary:false,souvenir:false,gold:false};
    if(!c?.summary||!p.total||p.cleared!==p.total)return prizes;
    const a=awards(s,city);
    if(!a.summary){a.summary=prizes.summary=true;s.stats.summaries++;addMissing(s,c.summary,items);}
    if(p.perfect===p.total){
      for(const id of prizePool(city))addMissing(s,id,items);
      if(!a.souvenir){a.souvenir=prizes.souvenir=true;s.stats.souvenirs++;addMissing(s,c.souvenir,items);}
      if(!a.gold){a.gold=prizes.gold=true;s.stats.goldStamps++;}
    }
    return prizes;
  }
  function restoreFields(s){
    s.cityAwards||={};s.residence??=null;s.residenceReceipt??=null;
    for(const [key,value] of Object.entries(economyStats))s.stats[key]??=value;
    if(s.trip){
      s.trip.city||='suzhou';
      // 一期途中已留下的待卖件沿用当时的约定价格；新件按产地与当日报价锁价。
      s.trip.saleQuotes||=s.trip.sell.map(()=>E.legacySalePrice);
      s.trip.totalAds??=s.trip.ads;
    }
  }
  function migrateAwards(s){
    if(s.version>=2)return;
    for(const [city,config] of Object.entries(E.cities)){
      if(!config.summary)continue;
      const items={};giveMilestones(s,city,items);
      if(s.trip?.city===city)Object.assign(s.trip.loot,items);
      else room.add(s,items);
    }
    s.version=2;
  }
  function finishResidence(s){
    const stay=s.residence,c=E.cities[stay.city],a=awards(s,stay.city),items={},before=room.rate(s);
    for(const id of stay.prizes)addMissing(s,id,items);
    addMissing(s,c.souvenir,items);
    if(!a.souvenir){a.souvenir=true;s.stats.souvenirs++;}
    a.residenceComplete=true;
    // 补星只记在旅居清单，不写入手打最高星和最高分。
    a.residenceLevels=stay.levelIds;
    room.add(s,items);s.stats.residences++;
    s.residenceReceipt={city:stay.city,items,raise:room.rate(s)-before,endedAt:stay.endsAt};
    s.residence=null;
  }
  function advanceTime(s,now,offline){
    // 使用同一高水位处理系统时间倒退；恢复旧时间后不会再给一次相同区间的工资。
    const end=Math.max(s.seen,now),elapsed=end-s.seen;
    let homeMs=elapsed;
    if(s.trip){s.stats.tripPausedMs+=elapsed;homeMs=0;}
    if(s.residence){
      const off=Math.max(0,Math.min(end,s.residence.endsAt)-s.seen);
      s.stats.residencePausedMs+=off;homeMs=elapsed-off;
      if(end>=s.residence.endsAt)finishResidence(s);
    }
    if(offline&&homeMs){
      const ms=Math.min(homeMs,Math.max(0,E.offlineHours*hour-s.bank.ms));
      s.bank.ms+=ms;s.bank.earned+=ms*(s.version<2?E.legacyHourly(s):room.rate(s));
    }
    s.seen=end;return elapsed;
  }
  function online(s,now,newOpen){
    restoreFields(s);
    advanceTime(s,now,true);
    migrateAwards(s);
    if(newOpen)s.stats.opens++;
    if(s.scene==='dailyAd')Daily.cancelAd(s);
    if(s.scene==='show')settle(s);
    else if(s.box&&!s.box.result&&s.box.id==='s2'){
      const ids=new Set(C.levelFor(s.box.id,s.box.soup).pieces.map(it=>it.id));
      for(const id of Object.keys(s.box.placed))if(!ids.has(id))delete s.box.placed[id];
    }
  }
  function tick(s,ms,now,ready=true){
    const elapsed=Math.min(Math.max(0,ms),advanceTime(s,now,false));s.stats.playMs+=elapsed;
    if(!ready||!s.trip||s.scene!=='pack')return;
    const trip=s.trip,before=trip.remaining;
    trip.remaining=Math.max(0,before-elapsed);
    if(!trip.warned&&before>E.reminderMs&&trip.remaining<=E.reminderMs){
      trip.warned=true;trip.notice=trip.remaining>0;
    }
  }
  function claim(s){
    if(s.trip||s.residence)return 0;
    const cash=Math.floor(s.bank.earned/hour);
    if(!cash)return 0;
    Daily.qualifyOvertime(s,s.seen,s.bank.ms,cash);
    s.bank.earned-=cash*hour;s.bank.ms=0;
    s.wallet+=cash;s.stats.wages+=cash;return cash;
  }
  function canPlay(s,L){
    if(!L||L.city!==(s.trip?.city||'qingwan'))return false;
    const list=cityLevels(L.city),i=list.findIndex(l=>l.id===L.id);
    return i===0||(i>0&&levelBest(s,list[i-1].id).stars>0);
  }
  function buy(s,city='suzhou'){
    if(s.scene!=='ticket'||s.trip||s.residence||s.box||!E.cities[city]?.tier||
      !E.unlocked(s,city)||!cityLevels(city).length)return false;
    const {ticket}=E.cityPrices(city);
    if(s.wallet<ticket)return false;
    s.wallet-=ticket;s.stats.ticketSpend+=ticket;s.stats.trips++;s.stats.days++;
    s.trip={city,day:1,remaining:E.dayMs,ads:0,totalAds:0,warned:false,notice:false,loot:{},sell:[],saleQuotes:[],best:{}};
    s.scene='city';s.box=null;s.receipt=null;return true;
  }
  function startResidence(s,city,now=s.seen){
    const c=E.cities[city];
    if(!c?.summary||s.trip||s.residence||s.box)return false;
    const p=cityProgress(s,city);
    if(!p.summary||!p.total||p.cleared!==p.total||p.souvenir)return false;
    const prices=E.cityPrices(city);
    if(s.wallet<prices.residence)return false;
    advanceTime(s,now,false);
    s.wallet-=prices.residence;s.stats.residenceSpend+=prices.residence;
    s.residence={city,startedAt:s.seen,endsAt:s.seen+prices.residenceHours*hour,
      prizes:prizePool(city),levelIds:cityLevels(city).map(l=>l.id)};
    s.residenceReceipt=null;s.scene='residence';return true;
  }
  function openBox(s,id,soup){
    if(!canPlay(s,C.byId[id])||s.box||s.trip?.remaining===0)return false;
    if(id==='s2'&&!C.orderIds.includes(soup)){s.scene='order';return true;}
    const order=id==='s2'?soup:null,L=C.levelFor(id,order);
    if(id==='q1'&&s.stats.firstBoxAt==null)s.stats.firstBoxAt=s.stats.playMs;
    s.box={serial:++s.serial,id,soup:order,start:L.starter,placed:{...L.fixed,...L.initial},result:null};
    s.scene='pack';return true;
  }
  function close(s){
    if(s.scene!=='pack'||!s.box)return false;
    const b=s.box,L=C.levelFor(b.id,b.soup);
    if(!R.complete(L,b.placed,b.soup))return false;
    const result=R.evaluate(L,b.placed,b),key=b.soup?b.id+'-'+b.soup:b.id;
    b.result={...result,stars:stars.rows[key].targets.filter(n=>result.score>=n).length};
    s.scene='show';return true;
  }
  function settle(s){
    if(s.scene!=='show'||!s.box?.result)return false;
    const b=s.box;
    if(b.express)return Daily.settleExpress(s);
    const L=C.byId[b.id],r=b.result,trip=s.trip,items={},sell=[];
    const history=levelBest(s,b.id);
    s.best[b.id]={score:Math.max(history.score,r.score),stars:Math.max(history.stars,r.stars)};
    let saleBudget=trip?E.cityPrices(trip.city).saleBudget-trip.saleQuotes.reduce((sum,v)=>sum+v,0):0;
    // 取保存时的原箱及放置记录，已经合盖的一期点单可按原摆件兑现。
    for(const {id,type} of L.pieces){
      if(!b.placed[id])continue;
      const known=(s.collection[type]||0)+(trip?.loot[type]||0)+(items[type]||0);
      if(trip&&known&&trip.sell.length+sell.length<E.saleCap){
        const price=E.saleQuote(E.itemCity(type)||trip.city,type,s.seen);
        if(price>0&&price<=saleBudget){sell.push(type);trip.saleQuotes.push(price);saleBudget-=price;}
      }
      items[type]=(items[type]||0)+1;
    }
    let maple=false,graduation=0,replay=0,prizes={};
    if(trip){
      trip.best[b.id]=Math.max(trip.best[b.id]||0,r.score);
      const trigger=E.cities[trip.city].scorePrize;
      if(trigger&&!trip.loot[trigger.id]&&!s.collection[trigger.id]&&trigger.levels.every(id=>trip.best[id]>0)&&
        trigger.levels.reduce((sum,id)=>sum+trip.best[id],0)>=stars[trigger.threshold]){
        items[trigger.id]=1;maple=trigger.id==='maple';
      }
      prizes=giveMilestones(s,trip.city,items);
      for(const [id,n] of Object.entries(items))trip.loot[id]=(trip.loot[id]||0)+n;
      trip.sell.push(...sell);
    }else{
      room.add(s,items);
      if(history.stars>0&&r.stars>0)replay=Daily.awardReplay(s,b.id,s.seen);
      if(s.graduated===null&&cityLevels('qingwan').every(l=>levelBest(s,l.id).stars>0)){
        s.graduated=s.seen;s.wallet+=E.graduation;graduation=E.graduation;
      }
    }
    b.reward={items,sell,maple,graduation,replay,...prizes};s.scene='result';return true;
  }
  function dismiss(s){
    if(s.scene!=='result')return false;
    const express=s.box?.express;
    s.box=null;s.scene=express?'express':s.trip?.remaining===0?'night':'city';return true;
  }
  function canExtend(s){const t=s.trip;return !!t&&t.ads<E.adsPerDay&&t.totalAds<E.adsPerTrip;}
  function more(s,ad){
    const t=s.trip;
    if(!t||!(s.scene==='night'||(ad&&s.scene==='pause')))return false;
    if(ad){
      if(!canExtend(s))return false;
      t.ads++;t.totalAds++;s.stats.ads++;t.remaining+=E.adMs;
    }else{
      const {lodging}=E.cityPrices(t.city);
      if(t.remaining>0||s.wallet<lodging)return false;
      s.wallet-=lodging;s.stats.lodgingSpend+=lodging;s.stats.days++;t.day++;t.remaining=E.dayMs;
      t.warned=false;t.notice=false;t.ads=0;
    }
    s.scene=s.box?'pack':'city';return true;
  }
  function home(s){
    const t=s.trip;
    if(!t||s.scene==='show'||s.scene==='result')return false;
    const earned=t.saleQuotes.reduce((sum,v)=>sum+v,0),previousRate=room.rate(s);
    room.add(s,t.loot);s.wallet+=earned;s.sales+=earned;
    s.receipt={city:t.city,items:t.loot,sell:t.sell.slice(),earned,raise:room.rate(s)-previousRate,
      displayCount:Object.keys(t.loot).length,sellCount:t.sell.length};
    s.trip=null;s.box=null;s.scene='home';return true;
  }
  return {fresh,online,tick,claim,canPlay,buy,openBox,close,settle,dismiss,more,canExtend,home,hour,
    cityLevels,levelBest,cityScore,cityProgress,prizePool,startResidence,highestTier:E.highestTier};
});
