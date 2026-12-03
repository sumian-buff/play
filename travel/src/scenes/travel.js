(function(root,make){
  if(typeof module==='object')module.exports=make(require('../../data/cities'),require('../../data/economy'),require('../../data/stars'),require('../progress/game'),require('../progress/room'));
  else root.TravelScenes=make(root.TravelData,root.TravelMoney,root.TravelStars,root.TravelGame,root.TravelRoom);
})(this,function(C,E,S,G,Room){
  const name=id=>C.items[id].name;
  function draw(d,s,ui,now){
    const {box,text,line,button,sprite,title,paragraph,landscape,leaf,green,red,ink}=d;
    const back=(label='返回小屋')=>button('back',label,45,1200,660,78,'paper');
    const wallet=()=>text('钱包  ¥'+s.wallet,704,54,23,ink,'right',true);
    const scene=s.scene;
    const city=s.trip?.city||s.residence?.city||s.destination||'suzhou';
    const prices=E.cityPrices(city),cityName=E.cities[city].name;
    if(scene==='story'){
      title('晴湾市  /  橘子巷 7 号','（暂名）旅行箱');
      box(46,251,658,593,'#d7c7ab',22);box(39,240,666,596,'#fffbec',20,'#c9b99f');
      landscape(62,266,620,325);sprite('cat',425,475,185,154);
      text('晴湾的傍晚',76,653,42,ink,'left',true);
      paragraph('在晴湾市好好上班，墙角那只箱子一直在等我。今天，先从楼下的零食铺出发吧。',76,723,585,29,43);
      button('start','拎起箱子',64,995,622,96);
      button('start','跳过故事',223,1127,304,71,'paper');return;
    }
    if(scene==='map'){
      const available=Object.keys(E.cities).filter(id=>id!=='qingwan'&&G.cityLevels(id).length);
      const page=Math.min(ui.mapPage||0,Math.max(0,available.length-1)),id=available[page];
      title('旅行手册  /  目的地','从晴湾出发','点一座城，看看这一趟能装些什么。');wallet();
      box(47,294,656,242,'#e2ddbd',14,'#c3b392');
      for(let i=0;i<6;i++)line(76+i*111,306,116+i*106,520,'#d2cbab',2);
      for(let i=0;i<3;i++)line(58,340+i*70,689,326+i*70,'#d2cbab',2);
      line(76,489,300,456,'#9dbbb2',15);line(300,456,505,504,'#9dbbb2',15);line(505,504,680,464,'#9dbbb2',15);
      line(137,433,372,361,green,4);line(372,361,592,416,'#a99e8c',4);
      const stops=[[137,433,'晴湾',green]];
      if(id)stops.push([372,361,E.cities[id].name,red]);
      if(available[page+1])stops.push([592,416,E.cities[available[page+1]].name,'#948c7f']);
      for(const [x,y,label,color] of stops){
        d.circle(x,y,12,'#fff9e6');d.circle(x,y,7,color);text(label,x,y-27,23,color,'center',true);
      }
      button('qingwan','晴湾市　·　免费逛',47,594,656,110,'green');
      if(id)button('ticket',E.cities[id].name+'　·　往返票　¥'+E.cityPrices(id).ticket,47,751,656,110,!E.unlocked(s,id)||s.residence?'off':'red',id);
      if(s.graduated===null)text('晴湾五关毕业后开放',375,902,24,red,'center');
      if(available.length>1){
        button('mapPage','上一座城',47,914,314,76,page?'paper':'off',page-1);
        button('mapPage','下一座城',387,914,316,76,page+1<available.length?'paper':'off',page+1);
      }
      button('express','今日特快箱',47,1045,314,80,'paper');
      button(s.residence?'viewResidence':'market',s.residence?'查看旅居':'明码直购摊',387,1045,316,80,'paper');back();return;
    }
    if(scene==='ticket'){
      title('晴湾客运站  /  往返票',cityName+'，出发前');wallet();
      landscape(50,278,650,280,true);box(50,583,650,380,'#fff9e7',20,'#bea383');
      text('晴湾　 →　 '+cityName,88,655,44,ink,'left',true);line(87,709,659,709,'#c9b692',2);
      text('往返票含首日',89,774,30);text('¥'+prices.ticket,655,767,54,red,'right',true);
      paragraph('前台装箱 '+E.dayMs/60000+' 分钟算一天，到点可玩完这一箱。续住 ¥'+prices.lodging+'，出门停薪，回家免费。',87,849,575,26,40);
      button('cityJournal','游览总结与旅居',50,939,650,65,'paper');
      button('buy','买票出发',50,1022,650,91,s.wallet>=prices.ticket&&!s.residence?'red':'off');back('返回地图');return;
    }
    if(scene==='city'){
      const su=!!s.trip,levels=G.cityLevels(su?city:'qingwan'),size=su?4:5;
      const pages=Math.ceil(levels.length/size),page=Math.min(ui.cityPage||0,Math.max(0,pages-1));
      title(su?'旅行手札  /  '+cityName:'本城漫游  /  晴湾市',su?cityName+' · '+levels.length+' 站':'晴湾的周末',
        su?'第 '+s.trip.day+' 天　·　可随时免费回家':'按顺序走完五站，领 ¥'+E.graduation+' 毕业旅费。');wallet();
      levels.slice(page*size,(page+1)*size).forEach((l,i)=>{
        const y=310+i*145,open=G.canPlay(s,l),n=G.levelBest(s,l.id).stars;
        box(44,y,662,119,open?'#fffaeb':'#e8e2d4',15,'#c9b99d');
        sprite(l.pieces[su?0:Math.min(2,i,l.pieces.length-1)].type,65,y+13,88,88);
        text(l.name,175,y+41,30,open?ink:'#827a70','left',true,490);
        text(open?(n?'★'.repeat(n)+'　可重玩':'打开箱子　→'):'过上一站后开放',175,y+84,23,open?green:'#8a8071');
        if(open)d.hit('level',44,y,662,119,l.id);
      });
      if(su){
        if(pages>1){
          button('cityPage','前一页',45,889,196,64,page?'paper':'off',page-1);
          text((page+1)+' / '+pages,375,922,23,ink,'center');
          button('cityPage','后一页',508,889,196,64,page+1<pages?'paper':'off',page+1);
        }
        text('城市积分 '+G.cityScore(s,city)+'　·　本趟 '+Object.values(s.trip.best).reduce((a,n)=>a+n,0)+' 分',375,993,25,green,'center');
        button('cityJournal','游览总结与旅居',45,1056,346,77,'paper');
        button('market','明码直购摊',408,1056,297,77,'paper');
      }
      button(su?'homeTrip':'home',su?'免费回家':'回到小屋',45,1196,660,85,'paper');return;
    }
    if(scene==='order'){
      const order=C.orders[ui.order];
      title('苏州  /  头汤面馆','今天吃哪碗？','「来碗爆鱼，面硬点，免葱。」街坊点面，顺口就这么说。');
      function choice(id,y,art){
        const selected=ui.order===id,option=C.orders[id];
        box(51,y,648,120,selected?'#f2e2b9':'#fff8e8',16,selected?green:'#c7b18f');
        sprite(art,64,y+14,93,91);
        text(option.label,177,y+31,32,selected?green:ink,'left',true);
        if(selected)text('✓',668,y+32,30,green,'center',true);
        paragraph(option.hint,177,y+68,485,24,30);
        d.hit('selectOrder',51,y,648,120,id);
      }
      text('汤面 · 选汤底',51,315,27,green,'left',true);
      choice('red',349,'pork');choice('white',486,'shrimp');
      text('拌面 · 选浇头',51,658,27,green,'left',true);
      choice('dry',692,'roe');
      box(51,840,648,167,'#f8eed8',16,'#d3bc96');
      sprite(ui.order==='dry'?'noodles-dry':'noodles',70,853,162,142);
      paragraph({red:'巷口小店多是红汤，面想硬点、烂点，顺口说一声。',white:'白汤清鲜，配手剥河虾仁。',dry:'秃黄油用小碟单上。面碗可以挨着茶杯。'}[ui.order],255,898,398,26,39,green);
      button('confirmOrder','下单 · '+order.label,51,1060,648,89,'green');
      back('回到苏州');return;
    }
    if(scene==='night'||scene==='pause'){
      const night=scene==='night';
      title(s.trip?cityName+'  /  城内小憩':'晴湾  /  休息片刻',night?'今天收箱了':'歇一会儿',night?'这一箱已经结好。想再住一天，还是带着收获回家？':'装箱计时已暂停。');wallet();
      landscape(47,285,656,254,!!s.trip);
      if(night){
        button('stay','再住一天　¥'+prices.lodging,50,604,650,86,s.wallet<prices.lodging?'off':'red');
        if(s.wallet<prices.lodging)text('旅费不足，可以免费回家。',375,737,24,red,'center');
      }else button('resume','继续这一箱',50,604,650,86);
      if(s.trip)button('ad','试玩广告　·　再逛 '+E.adMs/60000+' 分钟',50,796,650,87,G.canExtend(s)?'paper':'off');
      if(night)button('cityJournal','游览总结与旅居',50,931,650,76,'paper');
      if(!night)button('abandon','收起这一箱，返回选关',50,930,650,77,'paper');
      if(s.trip)button('homeTrip','免费回家',50,1068,650,87,night?'green':'paper');
      return;
    }
    if(scene==='result'){
      const b=s.box,r=b.result,g=b.reward,lines=Object.entries(g.items).map(([id,n])=>name(id)+(n>1?'×'+n:''));
      title('旅行手账  /  装箱结算',C.byId[b.id].name,C.orders[b.soup]?.label);
      text('★'.repeat(r.stars)+'☆'.repeat(3-r.stars),76,300,51,'#b87a30');
      text(r.score+' 分',669,300,55,ink,'right',true);
      text('最高 '+r.combo+' 连　·　'+(r.stars?'这一站已盖章':'再摆一次试试'),375,350,24,green,'center');
      box(45,812,660,264,'#fff8e8',18,'#cbbb9f');
      text(s.trip?'装进返程箱':'带回小屋',72,843,27,ink,'left',true);
      const list=lines.length>4?lines.slice(0,4).join('、')+' 等 '+lines.length+' 款':lines.join('、');
      const end=paragraph(list,73,881,604,22,28);
      text('可展示 '+lines.length+' 款　·　可卖重复件 '+g.sell.length+' 件',73,end+3,23,red);
      if(s.trip)text('本趟已留 '+s.trip.sell.length+' / '+E.saleCap+' 件，返程可领 ¥'+s.trip.saleQuotes.reduce((sum,n)=>sum+n,0)+'。',73,end+34,20);
      if(g.graduation)text('晴湾毕业礼　+¥'+g.graduation,73,end+42,27,green,'left',true);
      else if(g.replay)text('本城重玩零花钱　+¥'+g.replay,73,end+42,23,green);
      if(g.maple){
        sprite('maple',582,974,77,88);text('秋季限定入箱了',73,998,24,red,'left',true);
        paragraph(C.items.maple.story,73,1032,491,20,24);
      }
      button('dismiss',s.trip?.remaining===0?'收箱，看看今晚':'收好这一箱',47,1093,656,93);
      button('showInventory','逐件查看',47,1200,s.trip?240:656,70,'paper','box');
      if(s.trip)button('cityJournal',g.gold?'盖上巧手金戳':g.summary?'领取了游览总结':'查看城市手账',304,1200,399,70,'paper');return;
    }
    if(scene==='home'){
      title('晴湾市  /  橘子巷 7 号','我的小屋');wallet();
      box(45,244,660,618,'#ebd7b8',20,'#bea889');landscape(67,272,214,176);
      text('墙面',307,286,22,'#806952');line(310,312,670,312,'#bea584',2);
      const wall=s.room.wall,shelf=s.room.shelf;
      [489,358,613].forEach((x,i)=>{
        box(x-47,347,94,115,'#fbefd9',6,'#ae9678');if(wall[i])sprite(wall[i],x-41,355,82,96);
      });
      text('置物架',75,564,22,'#806952');line(165,565,662,565,'#bea584',2);
      [375,254,496,130,617].forEach((x,i)=>{
        const id=shelf[i],h=i===0?130:104;
        if(id)sprite(id,x-54,746-h,108,h);
      });
      box(73,749,604,19,'#aa7956',5);box(106,766,20,37,'#bd916c',4);box(621,766,20,37,'#bd916c',4);
      if(!wall.length&&!shelf.length)text('第一箱带回来的东西，会摆在这里。',375,677,24,'#866f59','center');
      if(s.receipt){
        text('查看返程清单　'+Object.keys(s.receipt.items).length+' 款　·　卖 '+s.receipt.sell.length+' 件 ¥'+s.receipt.earned+'　·　时薪 +¥'+s.receipt.raise,375,832,22,green,'center',false,620);
        d.hit('showInventory',48,800,652,62,'trip');
      }else if(s.residenceReceipt)button('residenceSlip','查看旅居结算',131,797,488,60,'paper');
      text('时薪  ¥'+Room.rate(s),52,914,31,green,'left',true);
      button('claim','存钱罐　¥'+Math.floor(s.bank.earned/G.hour)+'　领取',331,875,370,75,'paper');
      button('wall','墙面 · 整理',46,996,319,76,'paper');button('shelf','置物架 · 柜子',385,996,319,76,'paper');
      button(s.residence?'viewResidence':'map',s.residence?'查看旅居':'出发',46,1112,428,91);button('record','试玩记录',494,1112,210,91,'paper');
      button('market','明码直购摊',46,1221,209,68,'paper');
      button('express','今日特快箱',271,1221,208,68,'paper');
      button('overtime','加班津贴',495,1221,209,68,s.residence?'off':'paper');return;
    }
    if(scene==='room'){
      const f=ui.surface,display=s.room[f],stash=Room.cabinet(s,f),sel=ui.roomItem;
      title('我的小屋  /  陈列',f==='wall'?'墙面与柜子':'置物架与柜子','点一件展品可设最爱。点柜中物，再点展品就能互换。');
      function tiles(ids,y,cols){
        ids.forEach((id,i)=>{
          const x=47+(i%cols)*131,top=y+Math.floor(i/cols)*121;
          box(x,top,122,112,sel===id?'#ecd7a0':'#fff8e6',10,sel===id?red:'#c4b196');
          sprite(id,x+29,top+4,65,71);text(name(id),x+61,top+91,19,ink,'center',false,114);
          if(s.room.favorites[f]===id)text('♥',x+9,top+18,20,red);
          d.hit('roomItem',x,top,122,112,id);
        });
      }
      text('展出　·　第一位是 C 位',47,328,25,green);tiles(display,376,5);
      text('柜子　·　'+stash.length+' 款',47,553,25,green);tiles(stash,595,5);
      if(sel){
        text(name(sel)+'　收藏 '+s.collection[sel]+' 件',49,978,24);
        if(C.items[sel].story)paragraph(C.items[sel].story,49,1001,652,20,22,green);
      }
      button('fav','♥　最爱',46,1035,278,75,sel?'paper':'off');
      button('tidy','帮我摆好看',344,1035,358,75);back();return;
    }
    if(scene==='record'){
      const stats=s.stats, localDay=t=>{const a=new Date(t);return Date.UTC(a.getFullYear(),a.getMonth(),a.getDate())/86400000;};
      title('旅行手账  /  本机记录','试玩记录');
      const lines=[
        ['试玩编号',stats.id],['试玩天数 / 打开次数','第 '+(1+localDay(now)-localDay(stats.since))+' 天 / '+stats.opens+' 次'],
        ['累计在前台',Math.floor(stats.playMs/60000)+' 分 '+Math.floor(stats.playMs/1000)%60+' 秒'],
        ['首关第一次连爆',stats.firstBurstMs==null?'尚未看到':(stats.firstBurstMs/1000).toFixed(1)+' 秒'],
        ['晴湾毕业',s.graduated===null?'还在漫游':new Date(s.graduated).toLocaleString()],
        ['出行 / 城内日',stats.trips+' 趟 / '+stats.days+' 天'],
        [cityName+'手打总星数',G.cityLevels(city).reduce((n,l)=>n+G.levelBest(s,l.id).stars,0)+' / '+G.cityLevels(city).length*3],
        ['天平红枫标本',s.collection.maple||s.trip?.loot.maple?'已获得':'待收藏'],
        ['小屋展品 / 一键整理',(s.room.wall.length+s.room.shelf.length)+' 件 / '+stats.tidy+' 次'],
        ['累计领工资 / 当前时薪','¥'+stats.wages+' / ¥'+Room.rate(s)],['试玩广告',stats.ads+' 次']
      ];
      lines.forEach(([a,b],i)=>{const y=275+i*77;text(a,48,y,24);text(b,699,y,25,green,'right',true,388);line(48,y+37,700,y+37,'#d5c8ac',1);});
      button('economyRecord','查看经济与出行记录',45,1104,660,69,'paper');back();
    }
  }
  return {draw};
});
