(function(root,make){
  if(typeof module==='object')module.exports=make(require('./content'),require('./journal'));
  else root.BagDesk=make(root.BagContent,root.BagJournal);
})(this,function(C,J){
  'use strict';
  function parcelTime(remainder){
    const total=Math.ceil((J.interval-remainder)/60000);
    const hours=Math.floor(total/60),minutes=total%60;
    const parts=[];
    if(hours)parts.push(hours+' 小时');
    if(minutes)parts.push(minutes+' 分钟');
    return parts.join(' ')+'后到';
  }
  function create(p){
    const {c,box,dot,path,polygon,label,star,dashBox,icon,button,ticket,sticker,grad,badge}=p;
    const ink='#51392f',muted='#866c52',green='#316e61',cream='#fff8e6';
    const center=(s,x,y,size,color=ink,w)=>label(s,x,y,size,color,'center',750,w);
    const art=(id,x,y,size,angle=0,scale=1)=>sticker('sticker_'+id,x,y,size,size,angle,scale);
    const cityOf=id=>C.cityById[id||'station'];
    function pin(x,y){dot(x+2,y+4,7,'#957047');dot(x,y,7,'#bb5951');dot(x-2,y-2,2,'#ffbb99');}
    function lidArt(id,x,y,size,scale=1){
      const lid=J.lids.find(it=>it[0]===id);
      art(lid[3],x,y,size,-.08,scale);
      if(['stationPass','surf','sun'].includes(id)){
        dot(x+size*.25,y+size*.23,size*.18,'#b9813a');star(x+size*.25,y+size*.23,size*.15,'#ffdd71');
      }
    }
    function caseLid(x,y,w,h){
      box(x+w*.34,y-h*.13,w*.32,h*.23,19,'#91643c','#735037',4);box(x+w*.39,y-h*.075,w*.22,h*.13,9,'#eed6a5');
      box(x+4,y+10,w,h,35,'#cbac7a');box(x,y,w,h,35,grad(y,h,['#ffe597','#ffce62','#eda746']),'#9f6736',5);
      dashBox(x+12,y+12,w-24,h-24,25,'#c68c42',[8,6]);
      for(const k of [.19,.80]){box(x+w*k-10,y+3,22,h-6,7,'#db9b4b');box(x+w*k-14,y+h*.75,30,28,6,'#f5cc71','#996e40');}
      box(x+w*.44,y+h*.84,w*.12,h*.11,7,'#e3b568','#986732',2);
    }
    function miniCard(card,x,y,w,h){
      box(x+2,y+4,w,h,5,'#b9956a');box(x,y,w,h,5,'#fffcf0','#c8ae86');
      if(card){
        const city=cityOf(card.cityId);box(x+5,y+6,w-10,h*.57,3,city.color);
        art(city.id,x+w*.5,y+h*.32,h*.66);
        center(card.score?card.score+' 分':city.name,x+w/2,y+h*.81,Math.min(21,w*.18),ink,w-9);
      }else{dashBox(x+8,y+8,w-16,h-16,3,'#d4bd96');center('待寄',x+w/2,y+h*.53,19,muted);}
      pin(x+w*.5,y+3);
    }
    function stampGrid(j,x,y,w,h,small=false){
      const dates=j.stampCount?j.stampedDates.slice(-j.stampCount):[];
      for(let i=0;i<7;i++){
        const cols=small?4:7,cw=w/cols,px=x+i%cols*cw,py=y+Math.floor(i/cols)*h;
        box(px+2,py+2,cw-5,h-6,6,dates[i]?'#e6edd6':'#f5e8ce','#c9b389');
        if(dates[i]){
          dot(px+cw/2,py+h*.40,small?9:19,['#79a896','#cf8770','#7d9db5'][i%3]);
          star(px+cw/2,py+h*.40,small?5:11,'#fff4ce',-.15);
          if(!small)center(dates[i].slice(5).replace('-','/'),px+cw/2,py+h*.78,17,green);
        }else center(String(i+1),px+cw/2,py+h*.50,small?16:23,muted);
      }
    }
    function desk(a){
      const m=a.save.meta,j=m.dailyJournal,city=cityOf(m.selectedCityId),next=C.cities.find(v=>!m.unlockedCities.includes(v.id));
      label('阳光旅行手账桌',46,79,46,ink,'left',900);
      icon('gear',668,77,35);a.hit('settings',622,32,86,86);
      box(43,145,664,126,23,'#f4e7c9','#c4aa80');
      label('环游里程',69,184,23,green);label(m.totalKm.toLocaleString()+' km',222,181,36,ink,'left',900);
      const goal=next?.km||(cityOf('market').km+(1+m.endlessMilestoneStep)*3000);
      const ready=next&&m.totalKm>=goal,bar=Math.min(1,m.totalKm/goal);
      box(72,227,378,13,7,'#d9c8a6');if(bar)box(72,227,378*bar,13,7,ready?'#dc9b32':green);
      center(ready?'可启封！':next?next.name:'环球荣誉',573,192,26,ready?'#af5138':green);
      if(ready)dot(659,171,7+2*Math.sin(a.t/310),'#cb644a');
      center(goal+' km',573,232,20,muted);a.hit('map',43,145,664,126);
      box(33,306,684,294,20,'#ad7b51');box(43,315,664,274,15,'#d1a675','#bd905e',3);
      for(let i=0;i<190;i++)dot(53+(i*139)%645,325+(i*i*17)%250,1.5,'#b88d62');
      label('高分明信片',67,355,29,ink,'left',850);label('七日集邮',499,355,27,ink);
      for(let i=0;i<3;i++)miniCard(m.topCards[i],65+i*134,394+(i%2)*8,119,128);
      label('翻开相册  ›',68,556,22,ink);a.hit('cards',47,322,423,256);
      m.topCards.forEach((card,i)=>a.hit('card:'+card.id,65+i*134,394+(i%2)*8,119,128));
      box(480,391,203,157,8,cream,'#c3a37b');stampGrid(j,490,404,182,44,true);
      center(j.stampCount+' / 7 枚',581,521,22,green);pin(579,390);a.hit('journal',475,326,218,244);
      box(0,635,750,456,1,grad(635,456,['#f7e8c8','#edcea0','#f6dfb5']));
      for(let i=0;i<14;i++)path([[0,654+i*32],[250,652+i*32],[510,657+i*32],[750,650+i*32]],'#e6c89d',1.5);
      caseLid(179,707,391,235);
      J.lids.forEach(([id],i)=>{
        const x=244+(i%4)*87,y=761+Math.floor(i/4)*81;
        if(m.boxStickers.equipped.includes(id)){
          const pulse=a.newLids?.includes(id)?Math.max(0,1-(a.t-a.lidAt)/650):0;
          lidArt(id,x,y,73,1+pulse*.48);
        }else{
          box(x-33,y-32,66,64,15,'rgba(255,248,216,.24)');
          dashBox(x-33,y-32,66,64,15,'rgba(135,90,44,.52)',[5,5]);
        }
      });
      center('已收集 '+m.boxStickers.unlocked.length+' / '+J.lids.length,375,892,19,ink);
      a.hit('lids',176,688,394,258);
      path([[426,687],[461,671],[469,686]],'#9d7748',3);
      box(453,662,172,49,9,cream,'#b99d71');dot(463,686,3,'#bc9a6b');center(city.name,539,687,24,green);a.hit('map',452,657,178,54);
      const parcel=m.offlineParcel,readyParcel=parcel.readyCount||parcel.opened;
      art('parcel',98,854,162,readyParcel?Math.sin(a.t/360)*.065:-.10);
      center(parcel.opened?'继续挑礼物':readyParcel?'来拆包 ×'+parcel.readyCount:'下个离线包裹',99,944,23,green,159);
      if(!readyParcel)center(parcelTime(parcel.remainder),100,979,19,muted,163);
      else center('箱里有悄悄话',99,980,19,muted);
      a.hit('parcel',8,760,166,249);
      box(578,800,149,148,9,cream,'#c6a976');box(578,800,149,33,7,'#c97460');center(j.date.slice(5),652,860,28);
      center('今日旅程',652,912,24,green);if(j.dailyComplete){c.save();c.translate(675,841);c.rotate(.15);center('已寄',0,0,20,'#b04736');c.restore();}
      a.hit('daily-open',576,798,153,156);
      if(parcel.activeGifts.length){
        path([[364,938],[345,980],[330,986]],'#9c805b',3);box(208,972,334,50,10,'#e3efda','#9ea980');dot(221,996,4,'#a5ac8a');
        center(parcel.activeGifts.map(id=>J.gifts[id]).join(' · '),383,997,22,green,298);
      }
      const t=a.resumeTrip();
      button(a,'depart',92,1060,566,95,t?'继续第 '+(t.index+1)+' 站':'出发装箱 · '+city.name,'gold','bag');
      [['map','环游地图','bag'],['album','反应图鉴','book'],['journal','每日手账','sun']].forEach(([id,name,ic],i)=>{
        button(a,id,39+226*i,1220,220,66,name,'paper',ic);
      });
    }
    function map(a){
      const m=a.save.meta;ticket(a,60,1205,'环游地图');
      label('已走过 '+m.totalKm+' km',92,217,27,green);
      const stops=C.cities.map((v,i)=>[i%2?186:145,335+i*182]);
      c.save();c.setLineDash([9,12]);path(stops,'#a28d69',5);c.restore();
      C.cities.forEach((city,i)=>{
        const [x,y]=stops[i],owned=m.unlockedCities.includes(city.id),next=C.cities.find(c=>!m.unlockedCities.includes(c.id)),ready=city===next&&m.totalKm>=city.km;
        dot(x,y,48,owned?city.color:'#e6dbc5');art(city.id,x,y,88);
        box(246,y-72,410,147,16,m.selectedCityId===city.id?'#e2efdf':'#fcf1db',m.selectedCityId===city.id?'#72a18b':'#d8c4a1');
        label(city.name,263,y-42,31,ink,'left',850);
        const rec=m.cityRecords[city.id];center(rec?.goldCleared?'金章':rec?.cleared?'银章':city.km+' km',591,y-41,21,green);
        sticker(city.item,286,y+3,42,41);label(city.rule,318,y+3,24,muted);
        label(city.detail,261,y+46,18,muted,'left',600,381);
        if(owned)a.hit('city:'+city.id,84,y-76,572,153);
        else if(ready){dot(x,y,50+3*Math.sin(a.t/300),'#b75442');center('启封新站！',x,y,22,'#fff3d4');a.hit('unlock:'+city.id,84,y-76,572,153);}
      });
      if(J.honors(m))button(a,'honor',134,1013,482,57,'开环球荣誉礼盒 ×'+J.honors(m),'gold');
      else center('荣誉星 '+m.endlessMilestoneStep+'   ·   金贴纸券 '+m.dailyJournal.goldTicketCount,375,1048,23,green);
      button(a,'depart',104,1120,542,76,'从'+cityOf(m.selectedCityId).name+'出发','green','bag');
    }
    function journal(a){
      const m=a.save.meta,j=m.dailyJournal;ticket(a,47,1240,'每日手账');
      label('七日旅行集邮册',92,208,32,green);label('累计 '+j.stampedDates.length+' 枚',648,208,24,muted,'right');
      stampGrid(j,89,253,570,84);
      center('第七格礼箱 · 800 km 和金贴纸券',375,373,24,muted);
      if(J.canStamp(m))button(a,'stamp',167,408,416,55,'盖下今日日戳','gold');
      else center(j.stampedDates.includes(j.date)?'今日已盖戳':'完成两条委托或今日旅程即可盖戳',375,439,23,green);
      label('今日委托',92,512,32,ink);label('今日 +'+(m.dailyTotals?.[j.date]||0)+' km · 查看记录 ›',655,511,22,green,'right');a.hit('history',338,477,324,65);
      j.tasks.forEach((task,i)=>{
        const y=558+i*103;
        box(89,y,571,88,12,'#f6ebd4');label((task.urgent?'加急 · ':'')+task.name,108,y+26,24,ink);
        box(110,y+58,234,8,4,'#d4c6a8');if(task.count)box(110,y+58,234*task.count/task.goal,8,4,'#679f86');
        label(task.count+'/'+task.goal,356,y+61,19,muted);
        if(task.count===task.goal&&!task.claimed)button(a,'claim:'+task.id,459,y+16,177,54,'领 '+(task.urgent?300:150)+' km','green');
        else center(task.claimed?'已领取':'+'+(task.urgent?300:150)+' km',552,y+44,24,muted);
      });
      const remain=J.remaining(m,'journal');
      if(remain&&!j.extraTaskDone){
        const missed=J.missingDate(a.save.first,j);
        button(a,'ad-journal',95,1003,560,62,(missed?'补盖 '+missed.slice(5)+' 纪念戳':'接加急委托 · 300 km')+'（余 '+remain+'）','paper','play');
      }
      button(a,'daily-open',115,1120,520,76,'打开今日旅程','green','sun');
    }
    function history(a){
      const m=a.save.meta,j=m.dailyJournal;ticket(a,166,1013,'每日累计');
      const today=Date.parse(j.date+'T00:00:00Z'),first=Date.parse(a.save.first+'T00:00:00Z');
      const rows=Math.floor((today-first)/86400000)+1,offset=a.historyPage*7;
      label('日期',100,330,24,muted);label('当天里程',386,330,24,muted,'right');label('集邮记录',642,330,24,muted,'right');
      for(let i=0;i<7&&i+offset<rows;i++){
        const date=new Date(today-(i+offset)*86400000).toISOString().slice(0,10),y=410+i*84;
        label(date,100,y,25,ink);label('+'+(m.dailyTotals?.[date]||0)+' km',395,y,26,green,'right');
        label(j.stampedDates.includes(date)?'已盖戳':'留白',644,y,24,muted,'right');path([[99,y+32],[649,y+32]],'#deceb1',2);
      }
      if(offset>0)button(a,'newer',103,1038,247,62,'近七天');
      if(rows>offset+7)button(a,'older',398,1038,247,62,'更早七天');
    }
    function parcel(a){
      const m=a.save.meta,opened=m.offlineParcel.opened;ticket(a,174,986,'活物小包裹');
      art('parcel',375,413,178,-.08);
      const text=opened.note;for(let i=0;i<Math.ceil(text.length/19);i++)center(text.slice(i*19,i*19+19),375,550+i*36,26,ink);
      center('已收到 +180 km',375,662,32,green);center('选一件挂上箱子，下趟旅行生效',375,726,25,muted);
      opened.choices.forEach((id,i)=>{
        const x=98+i*286;button(a,'gift:'+id,x,783,265,79,J.gifts[id],i?'paper':'gold');center(J.giftInfo[id],x+132,909,22,green,260);
      });
      const n=J.remaining(m,'parcel');if(n)button(a,'ad-parcel',100,998,550,63,'加小鱼干 · 两件全拿，再加 180 km（余 '+n+'）','paper','play');
    }
    function parcelWait(a){
      ticket(a,346,602,'驿站休息中');art('parcel',375,597,175);
      center('每离线满两小时，活物们就攒好一包。',375,753,26,ink,535);
      center('桌上最多存三包，第一趟旅行另送迎新包。',375,821,22,muted);
    }
    function lids(a){
      const m=a.save.meta,b=m.boxStickers;ticket(a,96,1140,'箱盖贴纸盒');
      label('已收集 '+b.unlocked.length+' / 8 · 点亮贴到箱盖',94,247,26,green);
      J.lids.forEach(([id,name,how],i)=>{
        const y=308+i*105,owned=b.unlocked.includes(id);
        c.save();if(!owned)c.globalAlpha*=.42;lidArt(id,135,y+36,72);c.restore();
        label(name,193,y+20,27,ink);label(how,193,y+56,21,muted);
        const target={ticket:800,shell:C.cityById.bay.km,flake:C.cityById.snow.km,lantern:C.cityById.market.km}[id];
        const progress=target?Math.min(target,m.totalKm)+'/'+target:id==='paw'?'×'+a.save.highest+' / 15':'未通关';
        label(owned?(b.equipped.includes(id)?'已贴上 ✓':'收在盒中'):progress,643,y+34,22,owned?green:muted,'right');
        if(owned)a.hit('lid:'+id,91,y-3,566,89);
      });
    }
    function cards(a){
      const all=a.save.meta.postcards.slice();if(a.cardOrder==='score')all.sort((a,b)=>b.score-a.score);
      ticket(a,99,1138,'明信片相册');
      button(a,'card-order',96,245,558,61,'排序 · '+(a.cardOrder==='time'?'最近寄出':'最高分'));
      if(!all.length)center('走完教学，收下第一封旅行记忆。',375,585,28,muted);
      all.slice(a.cardPage*4,a.cardPage*4+4).forEach((card,i)=>{
        const y=371+i*174;miniCard(card,99,y,145,120);
        label(card.title||cityOf(card.cityId).name,269,y+24,30,ink);label(card.date,270,y+65,23,muted);
        label(card.score+' 分 · ×'+card.maxCombo,270,y+101,24,green);a.hit('card:'+card.id,93,y-8,562,147);
      });
      if(all.length>4)button(a,'card-page',208,1111,335,61,(a.cardPage+1)+' / '+Math.ceil(all.length/4)+'　下一页');
    }
    function card(a){
      const m=a.save.meta,v=[...m.postcards,...m.topCards].find(v=>v.id===a.cardId);ticket(a,188,958,v.title||'旅行明信片');
      const city=cityOf(v.cityId);box(93,349,565,259,14,city.color);art(city.id,376,476,220,-.08);
      center(city.name+'  ·  '+v.date,375,672,28,green);center(v.score+' 分',375,765,65);
      center('到达第 '+v.stationsReached+' 站   ·   最高连爆 ×'+v.maxCombo,375,853,28,muted);
      center('新发现 '+v.newReactions.length+' 条   ·   行程贴纸 '+v.stickers.length+' 张',375,930,25,muted);
      v.stickers.forEach((id,i)=>badge(id,375+(i-(v.stickers.length-1)/2)*71,1022,23));
    }
    function rule(a){const city=cityOf(a.L.cityId);ticket(a,397,490,city.rule);art(city.id,375,624,121);center(city.detail,375,765,26,green,544);}
    function gold(a){
      ticket(a,243,816,'开局金贴纸券');center('免费选一张，随这一趟旅行生效',375,425,26,muted);
      a.trip.goldOffers.forEach((id,i)=>{const st=C.stickerById[id],y=490+i*154;
        button(a,'gold:'+id,105,y,540,76,st.name,'gold');center(st.desc,375,y+106,22,green,520);
      });
    }
    function ceremony(a){
      const e=a.ceremony,u=e.time,city=cityOf(e.city),m=a.save.meta;
      box(0,0,750,1334,0,grad(0,1334,['#fff5da','#f0ddb8','#efd3a6']));
      for(let i=0;i<46;i++){
        const ang=i*2.399,dist=100+(u*.13+i*15)%470;
        star(375+Math.cos(ang)*dist,615+Math.sin(ang)*dist,4+i%8,e.kind==='unlock'?city.color:'#d9a43a',ang+u*.001,4);
      }
      if(e.kind==='unlock'){
        center('环游手账 · 新站启封',375,182,37,green);
        if(u<600){
          const split=Math.max(0,(u-170)/430);
          for(const sign of [-1,1]){
            c.save();c.translate(375+sign*30*split,596+split*9);c.rotate(sign*split*.18);
            const outer=sign*150;c.beginPath();c.moveTo(0,-130);
            for(const [x,y] of [[-16,-51],[12,-11],[-10,48],[4,129],[outer,130],[outer,-130]])c.lineTo(x,y);
            c.closePath();c.clip();
            const wax=Array.from({length:40},(_,i)=>{const angle=i*Math.PI/20,r=109+4*Math.sin(i*2.05);
              return [r*Math.cos(angle),r*Math.sin(angle)];});
            polygon(wax,'#a34b40');dot(0,-3,95,'#c16950');dot(0,-3,78,'#b25443');
            art(city.id,0,-8,94);center('启封',0,56,24,cream);c.restore();
          }
        }else if(u<1600){
          const w=Math.min(540,60+(u-600)*.65);box(375-w/2,423,w,349,7,'#ffefd1','#bba17c');
          c.save();c.setLineDash([7,8]);path([[375-w*.4,666],[375,556],[375+w*.35,512]],green,4);c.restore();
          art(city.id,375+w*.26,531,137);center(city.name,375,833,53);center(city.detail,375,910,25,green,630);
        }else if(u<2800){
          const k=Math.min(1,(u-1600)/550);
          const shake=Math.sin(u/40)*8*(1-k);
          box(282+shake,688,186,104,10,'#c69157','#966c47',3);
          polygon([[282,688],[375,703],[350-44*k,684-33*k],[270-44*k,662-22*k]],'#e4b67b');
          polygon([[375,703],[468,688],[480+44*k,662-22*k],[404+44*k,684-33*k]],'#f3cc91');
          sticker(city.item,375,690-176*k-47*Math.sin(k*Math.PI),280,282,Math.sin(u/140)*.075,.22+k*.78);
          center(C.items[city.item].name,375,854,48);center(C.items[city.item].habit,375,933,27,green);
        }else{
          caseLid(213,581,324,200);
          const k=Math.min(1,(u-2800)/650);
          art(city.id,125+250*k,385+259*k-100*Math.sin(k*Math.PI),140-39*k,-.45+.35*k);
          center(city.name+'已启封',375,407,52);
        }
      }else{
        const chest=e.kind==='chest';center(chest?'七日周游大礼箱':'环球荣誉礼盒',375,240,49);
        if(chest)for(let i=0;i<7;i++){const on=u>=i*200,x=105+i*90;
          box(x-34,407,68,83,7,on?'#f9cf67':'#e3d5b9');star(x,449-(on?6*Math.sin(Math.max(0,1-(u-i*200)/240)*Math.PI):0),21,on?'#a87931':'#ab9c80');}
        const fall=Math.min(1,Math.max(0,(u-1280)/350));
        const burst=Math.min(1,Math.max(0,(u-1630)/510));
        for(const sign of [-1,1]){
          c.save();c.translate(375+sign*85*burst,728+64*burst);c.rotate(sign*.46*burst);
          c.beginPath();c.rect(sign<0?-135:0,-140,135,280);c.clip();art('parcel',0,0,258);c.restore();
        }
        if(fall>0)art('medal_gold',375,470+216*fall*fall-112*burst,125+47*fall);
        if(burst>0)for(let i=0;i<18;i++){
          const angle=i*2.399,dist=burst*(105+(i%5)*31);
          star(375+Math.cos(angle)*dist,721+Math.sin(angle)*dist,7+(i%3)*4,'#ffcf49',angle+burst);
        }
        if(u>=1800){center(chest?'+800 km  ·  金贴纸开局券 ×1':'荣誉星 +1  ·  金贴纸开局券 ×1',375,899,34,green,655);
          if(chest)center(m.dailyJournal.weeklyBoxCount===1?'环游猫爪金徽已贴上箱盖':'周游礼箱星标 ×'+m.dailyJournal.weeklyBoxCount,375,960,25,muted);}
      }
      const done=u>=(e.kind==='unlock'?3500:2500);
      if(done){if(e.kind==='unlock')button(a,'depart',103,1051,544,80,'马上装一箱去'+city.name,'gold');
        button(a,'desk',164,1174,422,64,'回到手账桌','green');}
      else{center('轻点快进',375,1199,24,muted);a.hit('skip',0,0,750,1334);}
    }
    return {desk,map,journal,history,parcel,parcelWait,lids,cards,card,rule,gold,ceremony};
  }
  return {create};
});
