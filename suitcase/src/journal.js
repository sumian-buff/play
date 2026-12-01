(function(root,make){
  if(typeof module==='object')module.exports=make(require('./content'));
  else root.BagJournal=make(root.BagContent);
})(this,function(C){
  'use strict';
  const interval=2*3600000;
  const adLimits={refresh:4,heart:2,express:1,parcel:2,journal:1};
  const lids=[
    ['ticket','启程车票','累计 800 km','station'],['stationPass','站台通关章','走完午后站台','station'],
    ['shell','浪花贝壳','启封浪花海湾','bay'],['surf','海湾冲浪金星','走完浪花海湾','bay'],
    ['flake','霜糖雪花','启封霜糖雪山','snow'],['sun','雪山暖阳金星','走完霜糖雪山','snow'],
    ['lantern','夜市红灯笼','启封灯笼夜市','market'],['paw','环游猫爪金徽','开周游礼箱或单箱 ×15','medal_gold']
  ];
  const gifts={fare:'顺风车票',heart:'软垫安检心',crystal:'冰镇开场礼',party:'气泡开场礼',candy:'幸运跳跳礼',battery:'起爆预热电池'};
  const giftInfo={fare:'本趟结算里程 +25%',heart:'带 3 颗安检心出发',crystal:'免费带双倍冰晶',party:'免费带气泡派对',candy:'免费带幸运跳跳糖',battery:'前三站起爆多 150 分'};
  const stories=[
    ['胖橘偷吃鱼干，被条纹袜缠住尾巴，滚出来一包好东西。'],['小冰块赢了半夜的斗嘴，得意地推出来一件冰凉的礼物。'],
    ['小苹果滚了三圈，从角落找到上趟落下的里程票。'],['橘子汽水偷偷晃了十下，差点把箱盖顶开，塞来一个赔礼。'],
    ['小榴莲觉得自己太香，只有条纹袜愿意帮它打这个麻绳结。'],['午夜茶话会投票决定，把最闪亮的小礼物留给你。'],
    ['胖橘枕着行李牌，梦里还在喊下一站有大鱼干！'],['小冰块捂住铃铛，给你省出一趟安静里程。'],
    ['小气球差点带箱子飞上天花板，还好胖橘一屁股坐住了。','bay'],['暖手宝哄得小冰块打起了呼噜，托我给你捎份礼。','snow'],
    ['小辣椒哼着夜市小调，烤得鱼干滋滋冒香。','market'],['箱子轻轻动了一下，大家都在排队往包裹里塞好运。'],
    ['条纹袜把这一趟的好梦织进了绳结。'],['小鱼干找到了自己的旧车票，在背面给你画了只猫。'],['叮铃钟把礼物包好了，轻轻摇了一声才敢叫醒你。']
  ];
  // All twelve commissions involve the base cast or actions available at the station.
  const tasks=[
    ['trip','完成一趟旅行',1],['daily','完成今日旅程',1],['chain','单箱连爆达到 ×6',1],
    ['stars','拿到一次三星',1],['feast','让胖橘吞下一条鱼干',1],['shield','封印榴莲或静音闹钟',1],
    ['fork','单箱触发两处分叉',1],['good','累计触发 15 次好反应',15],['shop','在小摊带走两张贴纸',2],
    ['parcel','拆开活物小包裹',1],['score','单箱超过 2500 分',1],['spark','换起爆点并合盖',1]
  ];
  function deal(date,cities){
    const pool=tasks.filter(t=>!t[3]||cities.includes(t[3]));
    return C.shuffle(pool,C.random(Number(date.replace(/-/g,'')))).map(([id,name,goal])=>({id,name,goal,count:0,claimed:false}));
  }
  function fresh(day){
    return {totalKm:0,dailyTotals:{},unlockedCities:['station'],pendingUnlockCities:[],selectedCityId:'station',cityRecords:{},endlessMilestoneStep:0,
      postcards:[],topCards:[],cardSerial:0,boxStickers:{unlocked:[],equipped:[],fresh:[]},
      dailyJournal:{date:day,activity:{},tasks:deal(day,['station']).slice(0,3),stampCount:0,stampedDates:[],weeklyBoxCount:0,goldTicketCount:0,extraTaskDone:false,dailyComplete:false},
      offlineParcel:{lastLeaveAt:null,remainder:0,readyCount:0,welcomeGiven:false,activeGifts:[],opened:null},dailyAdCounts:{date:day}};
  }
  function remaining(m,kind){return Math.max(0,adLimits[kind]-(m.dailyAdCounts[kind]||0));}
  function storyKm(score,cleared,gifts=[]){return Math.ceil((Math.ceil(score/10)+(cleared?300:0))*(gifts.includes('fare')?1.25:1));}
  function unlockLid(m,id){
    const b=m.boxStickers;if(!b.unlocked.includes(id)){b.unlocked.push(id);b.equipped.push(id);b.fresh.push(id);}
  }
  function credit(m,km){
    m.totalKm+=km;
    if(km){m.dailyTotals??={};const day=m.dailyJournal.date;m.dailyTotals[day]=(m.dailyTotals[day]||0)+km;}
    if(m.totalKm>=800)unlockLid(m,'ticket');
    m.pendingUnlockCities=C.cities.filter(c=>c.km<=m.totalKm&&!m.unlockedCities.includes(c.id)).map(c=>c.id);
  }
  function honors(m){
    return m.unlockedCities.length===4?Math.max(0,Math.floor((m.totalKm-C.cityById.market.km)/3000)-m.endlessMilestoneStep):0;
  }
  function archive(m,card){
    const cards=[card,...m.postcards.filter(c=>c.id!==card.id)],best=[];
    for(const city of C.cities){
      const high=cards.filter(c=>c.cityId===city.id).sort((a,b)=>b.score-a.score)[0];if(high)best.push(high);
    }
    const keep=new Set(best.map(c=>c.id));
    cards.filter(c=>!keep.has(c.id)).slice(0,8).forEach(c=>keep.add(c.id));
    m.postcards=cards.filter(c=>keep.has(c.id));
    m.topCards=[card,...m.topCards.filter(c=>c.id!==card.id)].sort((a,b)=>b.score-a.score).slice(0,3);
  }
  function note(m,events){
    const j=m.dailyJournal;j.activity??={};
    for(const [id,count] of Object.entries(events))j.activity[id]=(j.activity[id]||0)+count;
    for(const t of j.tasks)t.count=Math.min(t.goal,t.count+(events[t.id]||0));
  }
  function canStamp(m){
    const j=m.dailyJournal;
    return !j.stampedDates.includes(j.date)&&(j.dailyComplete||j.tasks.filter(t=>t.count>=t.goal).length>=2);
  }
  function missingDate(first,j){
    const seen=new Set(j.stampedDates);
    for(let n=Date.parse(j.date+'T00:00:00Z')-86400000;n>=Date.parse(first+'T00:00:00Z');n-=86400000){
      const date=new Date(n).toISOString().slice(0,10);if(!seen.has(date))return date;
    }
    return null;
  }
  function stamp(m,date){
    const j=m.dailyJournal;if(j.stampedDates.includes(date))return;
    j.stampedDates.push(date);j.stampCount++;
    if(j.stampCount===7){
      j.stampCount=0;j.weeklyBoxCount++;j.goldTicketCount++;credit(m,800);unlockLid(m,'paw');
    }
  }
  // A transition receives time, date and randomness from its caller. The input remains reusable.
  function update(meta,event){
    const m=JSON.parse(JSON.stringify(meta)),j=m.dailyJournal,p=m.offlineParcel;
    switch(event.type){
      case 'day':
        if(event.date!==j.date){
          j.date=event.date;j.activity={};j.tasks=deal(j.date,m.unlockedCities).slice(0,3);j.dailyComplete=false;j.extraTaskDone=false;
          m.dailyAdCounts={date:j.date};
        }
        break;
      case 'leave':if(p.lastLeaveAt===null)p.lastLeaveAt=event.now;break;
      case 'return':
        if(p.lastLeaveAt!==null){
          const elapsed=Math.max(0,event.now-p.lastLeaveAt)+p.remainder;
          p.readyCount=Math.min(3,p.readyCount+Math.floor(elapsed/interval));
          p.remainder=p.readyCount===3?0:elapsed%interval;p.lastLeaveAt=null;
        }
        break;
      case 'unlock':{
        const next=C.cities.find(c=>!m.unlockedCities.includes(c.id));
        if(next?.id===event.id&&m.pendingUnlockCities.includes(event.id)){
          m.unlockedCities.push(event.id);m.selectedCityId=event.id;
          unlockLid(m,{bay:'shell',snow:'flake',market:'lantern'}[event.id]);credit(m,0);
        }
        break;
      }
      case 'select':if(m.unlockedCities.includes(event.id))m.selectedCityId=event.id;break;
      case 'honor':if(honors(m)){m.endlessMilestoneStep++;j.goldTicketCount++;}break;
      case 'toggle':{
        const b=m.boxStickers;
        if(b.unlocked.includes(event.id))b.equipped=b.equipped.includes(event.id)?b.equipped.filter(id=>id!==event.id):[...b.equipped,event.id];
        break;
      }
      case 'seen':m.boxStickers.fresh=[];break;
      case 'lesson':case 'legacy':
        if(event.type==='legacy'){credit(m,event.km);unlockLid(m,'ticket');}
        archive(m,{id:++m.cardSerial,cityId:'station',date:j.date,score:event.score||0,maxCombo:event.combo||0,
          stationsReached:event.stations||0,stickers:[],newReactions:[],title:event.type==='lesson'?'新手纪念明信片':'老旅人纪念明信片'});
        break;
      case 'box':{
        const r=event.result;
        if(r.combo>=15)unlockLid(m,'paw');
        const forks=r.waves.reduce((n,w)=>{
          const parents=w.map(e=>e.from);return n+[...new Set(parents)].filter(id=>parents.filter(p=>p===id).length>=2).length;
        },0);
        note(m,{good:r.events.length,stars:Number(r.stars===3),chain:Number(r.combo>=6),score:Number(r.score>2500),
          feast:Number(r.discoveries.includes('feast')),shield:Number(r.guards.length>0||event.frostMuted),fork:Number(forks>=2),spark:Number(event.spark)});
        break;
      }
      case 'shop':note(m,{shop:1});break;
      case 'finish':{
        const {card,cleared,stars,km}=event;
        const id=event.cardId??++m.cardSerial;archive(m,{...card,id});credit(m,km);
        if(!event.cardId)note(m,{trip:1});
        const r=m.cityRecords[card.cityId]||{};
        m.cityRecords[card.cityId]={cleared:!!(r.cleared||cleared),goldCleared:!!(r.goldCleared||(cleared&&stars>=12)),
          bestScore:Math.max(r.bestScore||0,card.score),bestCombo:Math.max(r.bestCombo||0,card.maxCombo)};
        if(cleared&&card.cityId!=='market')unlockLid(m,{station:'stationPass',bay:'surf',snow:'sun'}[card.cityId]);
        if(!p.welcomeGiven){p.welcomeGiven=true;p.readyCount=Math.min(3,p.readyCount+1);}
        break;
      }
      case 'daily':credit(m,event.extra?300:400);if(!event.extra&&event.date===j.date){j.dailyComplete=true;note(m,{daily:1});}break;
      case 'claim':{
        const t=j.tasks.find(q=>q.id===event.id);
        if(t&&!t.claimed&&t.count===t.goal){t.claimed=true;credit(m,t.urgent?300:150);}
        break;
      }
      case 'stamp':if(canStamp(m))stamp(m,j.date);break;
      case 'journalAd':{
        if(j.extraTaskDone)break;
        const missed=missingDate(event.first,j);j.extraTaskDone=true;
        if(missed)stamp(m,missed);
        else{const task=deal(j.date,m.unlockedCities).find(q=>!j.tasks.some(t=>t.id===q.id));j.tasks.push({...task,count:Math.min(task.goal,j.activity?.[task.id]||0),urgent:true});}
        break;
      }
      case 'open':
        if(p.readyCount&&!p.opened){
          const pick=C.random(event.seed);
          const notes=stories.filter(([,city])=>!city||m.unlockedCities.includes(city));
          p.opened={note:notes[Math.floor(pick()*notes.length)][0],choices:C.shuffle(Object.keys(gifts),pick).slice(0,2)};
          p.readyCount--;credit(m,180);note(m,{parcel:1});
        }
        break;
      case 'gift':
        if(p.opened&&(event.both||p.opened.choices.includes(event.id))){
          p.activeGifts=event.both?p.opened.choices:[event.id];if(event.both)credit(m,180);p.opened=null;
        }
        break;
      case 'depart':p.activeGifts=[];break;
      case 'ticket':if(j.goldTicketCount)j.goldTicketCount--;break;
      case 'ad':if(remaining(m,event.kind))m.dailyAdCounts[event.kind]=(m.dailyAdCounts[event.kind]||0)+1;break;
    }
    return m;
  }
  return {interval,adLimits,lids,gifts,giftInfo,tasks,fresh,update,deal,remaining,storyKm,honors,canStamp,missingDate};
});
