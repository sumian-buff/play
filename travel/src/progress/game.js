(function(root,make){
  if(typeof module==='object')module.exports=make(require('../../data/cities'),require('../../data/economy'),require('../../data/stars'),require('../engine/rules'),require('./room'));
  else root.TravelGame=make(root.TravelData,root.TravelMoney,root.TravelStars,root.TravelRules,root.TravelRoom);
})(this,function(C,E,stars,R,room){
  'use strict';
  const hour=3600000;
  function fresh(now){
    return {version:1,scene:'story',wallet:0,trip:null,box:null,collection:{},best:{},graduated:null,serial:0,
      room:{wall:[],shelf:[],favorites:{wall:null,shelf:null}},sales:0,receipt:null,
      bank:{ms:0,earned:0},seen:now,stats:{id:'T'+now.toString(36).toUpperCase(),since:now,opens:0,playMs:0,
        firstBoxAt:null,firstBurstMs:null,trips:0,days:0,tidy:0,wages:0,ads:0}};
  }
  function online(s,now,newOpen){
    if(!s.trip){
      const ms=Math.min(Math.max(0,now-s.seen),Math.max(0,E.offlineHours*hour-s.bank.ms));
      s.bank.ms+=ms;s.bank.earned+=ms*room.rate(s);
    }
    if(newOpen)s.stats.opens++;
    s.seen=now;
    // Keep the score and contents of a closed box. Update the tray of an unfinished order.
    if(s.scene==='show')settle(s);
    else if(s.box&&!s.box.result&&s.box.id==='s2'){
      const ids=new Set(C.levelFor(s.box.id,s.box.soup).pieces.map(it=>it.id));
      for(const id of Object.keys(s.box.placed))if(!ids.has(id))delete s.box.placed[id];
    }
  }
  function tick(s,ms,now,ready=true){
    s.seen=now;s.stats.playMs+=ms;
    if(!ready||!s.trip||s.scene!=='pack')return;
    const trip=s.trip, before=trip.remaining;
    trip.remaining=Math.max(0,before-ms);
    if(!trip.warned&&before>E.reminderMs&&trip.remaining<=E.reminderMs){
      trip.warned=true;trip.notice=trip.remaining>0;
    }
  }
  function claim(s){
    const cash=Math.floor(s.bank.earned/hour);
    if(!cash)return 0;
    s.bank.earned-=cash*hour;s.bank.ms=0;
    s.wallet+=cash;s.stats.wages+=cash;return cash;
  }
  function canPlay(s,L){
    if(!L||Boolean(s.trip)!==(L.city==='suzhou'))return false;
    const list=C.levels.filter(v=>v.city===L.city),i=list.indexOf(L);
    return i===0||s.best[list[i-1].id]?.stars>0;
  }
  function buy(s){
    if(s.scene!=='ticket'||s.trip||s.graduated===null||s.wallet<E.ticket)return false;
    s.wallet-=E.ticket;s.stats.trips++;s.stats.days++;
    s.trip={day:1,remaining:E.dayMs,ads:0,warned:false,notice:false,loot:{},sell:[],best:{}};
    s.scene='city';s.box=null;s.receipt=null;return true;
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
    const b=s.box,L=C.byId[b.id],r=b.result,trip=s.trip,items={};
    const history=s.best[b.id]||{score:0,stars:0};
    s.best[b.id]={score:Math.max(history.score,r.score),stars:Math.max(history.stars,r.stars)};
    const sell=[];
    for(const {id,type} of L.pieces){
      if(!b.placed[id])continue;
      const known=(s.collection[type]||0)+(trip?.loot[type]||0)+(items[type]||0);
      if(trip&&known&&trip.sell.length+sell.length<E.saleCap)sell.push(type);
      items[type]=(items[type]||0)+1;
    }
    let maple=false,graduation=0;
    if(trip){
      trip.best[b.id]=Math.max(trip.best[b.id]||0,r.score);
      if(!trip.loot.maple&&!s.collection.maple&&['s1','s2','s3'].every(id=>trip.best[id]>0)&&
        Object.values(trip.best).reduce((a,v)=>a+v,0)>=stars.maple){items.maple=1;maple=true;}
      for(const [id,n] of Object.entries(items))trip.loot[id]=(trip.loot[id]||0)+n;
      trip.sell.push(...sell);
    }else{
      room.add(s,items);
      if(s.graduated===null&&C.levels.filter(l=>l.city==='qingwan').every(l=>s.best[l.id]?.stars>0)){
        s.graduated=s.seen;s.wallet+=E.graduation;graduation=E.graduation;
      }
    }
    b.reward={items,sell,maple,graduation};s.scene='result';return true;
  }
  function dismiss(s){
    if(s.scene!=='result')return false;
    s.box=null;s.scene=s.trip?.remaining===0?'night':'city';return true;
  }
  function more(s,ad){
    const t=s.trip;
    if(!t||!(s.scene==='night'||(ad&&s.scene==='pause')))return false;
    if(ad){
      if(t.ads>=E.adsPerDay)return false;
      t.ads++;s.stats.ads++;t.remaining+=E.adMs;
    }else{
      if(t.remaining>0||s.wallet<E.lodging)return false;
      s.wallet-=E.lodging;s.stats.days++;t.day++;t.remaining=E.dayMs;
      t.warned=false;t.notice=false;t.ads=0;
    }
    s.scene=s.box?'pack':'city';return true;
  }
  function home(s){
    const t=s.trip;
    if(!t||s.scene==='show'||s.scene==='result')return false;
    const earned=t.sell.length*E.salePrice,previousRate=room.rate(s);
    room.add(s,t.loot);s.wallet+=earned;s.sales+=earned;
    s.receipt={items:t.loot,sell:t.sell.slice(),earned,raise:room.rate(s)-previousRate};
    s.trip=null;s.box=null;s.scene='home';return true;
  }
  return {fresh,online,tick,claim,canPlay,buy,openBox,close,settle,dismiss,more,home,hour};
});
