(function(root,make){
  if(typeof module==='object')module.exports=make(require('../../data/cities'),require('../../data/economy'),require('../progress/game'));
  else root.TravelCityJournal=make(root.TravelData,root.TravelMoney,root.TravelGame);
})(this,function(C,E,G){
  'use strict';
  function destination(s){
    return s.trip?.city||s.residence?.city||s.destination||'suzhou';
  }
  function remaining(ms){
    const minutes=Math.ceil(Math.max(0,ms)/60000);
    return Math.floor(minutes/60)+' 小时 '+minutes%60+' 分钟';
  }
  function draw(d,s,ui,now){
    const scene=s.scene;
    if(!['cityJournal','residenceOffer','residence','residenceReceipt','inventorySlip','economyRecord'].includes(scene))return false;
    const {title,box,text,line,button,sprite,paragraph,ink,green,red}=d;
    const city=scene==='residenceReceipt'?s.residenceReceipt?.city||destination(s):destination(s);
    const cityName=E.cities[city].name,prices=E.cityPrices(city);
    const back=(label='返回')=>button('journalBack',label,45,1197,660,82,'paper');
    if(scene==='cityJournal'){
      const p=G.cityProgress(s,city);
      title(cityName+'  /  旅行手账',cityName+'游览总结',p.summary?'这张手绘游记已经收入收藏。':'每站至少留下一颗手打星，就能收下这张游记。');
      box(48,295,656,420,'#fff8e9',20,'#cdbb9b');
      sprite(E.cities[city].summary,94,314,238,234);
      text('盖章 '+p.cleared+' / '+p.total+' 站',359,367,32,green,'left',true);
      text('手打三星 '+p.perfect+' / '+p.total,359,435,26);
      text('城市积分 '+p.score,359,496,25);
      line(78,571,671,571,'#d8c6a8',2);
      text('城市纪念收藏品',78,620,26,ink,'left',true);
      text(p.souvenir?'已收藏':'待收藏',665,620,25,p.souvenir?green:red,'right');
      text('巧手金戳',78,675,26,ink,'left',true);
      text(p.gold?'已盖戳':'手打每站三星可得',665,675,23,p.gold?green:ink,'right');
      paragraph('手打全三星或旅居到期，都能收齐当季常设奖品。先办旅居，也可以再回来亲手补金戳。',54,781,640,26,42);
      if(s.residence)button('viewResidence','查看旅居行程',48,984,656,88);
      else if(p.summary&&p.cleared===p.total&&!p.souvenir)button(s.trip?'journalHome':'residenceOffer',s.trip?'免费回家，办理旅居':'查看旅居　¥'+prices.residence,48,984,656,88);
      else if(s.residenceReceipt?.city===city)button('residenceSlip','重看旅居结算',48,984,656,88,'paper');
      back();return true;
    }
    if(scene==='residenceOffer'){
      title(cityName+'  /  旅居登记','办理旅居','先看清行程，确认后才扣旅费。');
      box(48,299,655,555,'#fff9e9',20,'#c7b493');
      sprite(E.cities[city].souvenir,70,325,194,188);
      text(cityName+'旅居',285,382,38,ink,'left',true);
      text('¥'+prices.residence,286,460,44,red,'left',true);
      line(76,541,673,541,'#cbb795',2);
      paragraph('现实时间 '+prices.residenceHours+' 小时，离线也算。旅居期间停薪，可以免费玩晴湾和今日特快。',78,603,592,27,42);
      paragraph('到期自动回家，补齐当季常设奖品，收下城市纪念收藏品。',78,747,592,27,42,green);
      text('钱包 ¥'+s.wallet,375,919,29,ink,'center');
      button('buyResidence',s.wallet>=prices.residence?'支付 ¥'+prices.residence+'　开始旅居':'还差 ¥'+(prices.residence-s.wallet),47,1002,656,92,s.wallet>=prices.residence?'red':'off');
      back('返回游览总结');return true;
    }
    if(scene==='residence'){
      const r=s.residence;
      if(!r){back('返回小屋');return true;}
      title(cityName+'  /  旅居日历','旅居进行中','出门期间停薪，到期会自动收好奖品。');
      d.landscape(48,305,654,275,true);
      text('距离回家',375,662,27,green,'center');
      text(remaining(r.endsAt-now),375,744,50,ink,'center',true);
      text('已付 ¥'+prices.residence+'　·　回家免费',375,828,24,green,'center');
      button('express','今日特快箱',48,939,316,82);
      button('qingwan','免费逛晴湾',385,939,316,82,'paper');
      back('回到小屋');return true;
    }
    if(scene==='residenceReceipt'){
      const r=s.residenceReceipt;
      if(!r){back('回到小屋');return true;}
      title(cityName+'  /  旅居结算','旅居到期，回家啦','常设奖品已经入柜，晴湾从到期时恢复计薪。');
      sprite(E.cities[city].souvenir,210,284,330,325);
      text(cityName+'城市纪念收藏品',375,680,39,ink,'center',true);
      const ids=Object.keys(r.items);
      text('本次补齐 '+ids.length+' 款　·　时薪 +¥'+r.raise,375,754,28,green,'center');
      paragraph('手打星数和最高分都已保留。想拿巧手金戳，可以再出发挑战剩余的三星。',69,850,610,26,43);
      button('showInventory','查看本次入柜清单',50,1014,650,84,'paper','residence');
      back('收好，回到小屋');return true;
    }
    if(scene==='inventorySlip'){
      const kind=s.inventorySource;
      const receipt=kind==='residence'?s.residenceReceipt:kind==='box'?s.box?.reward:s.receipt;
      const entries=Object.entries(receipt?.items||{}),size=7;
      const page=Math.min(ui.slipPage||0,Math.max(0,Math.ceil(entries.length/size)-1));
      title('旅行手账  /  收获清单',kind==='box'?'这一箱带回了什么':'带回了什么',
        '可展示 '+entries.length+' 款，共 '+entries.reduce((n,[,v])=>n+v,0)+' 件　·　可卖 '+(receipt?.sell?.length||0)+' 件');
      entries.slice(page*size,(page+1)*size).forEach(([id,n],i)=>{
        const y=312+i*95;
        sprite(id,57,y-24,76,68);text(C.items[id]?.name||id,150,y+12,27);
        text('×'+n,674,y+12,26,green,'right',true);line(50,y+55,700,y+55,'#d8c9ac',1);
      });
      if((receipt?.earned||0)>0)text('卖出重复件已到账 ¥'+receipt.earned,375,990,26,red,'center');
      if(entries.length>size){
        button('slipPage','上一页',48,1061,200,66,page?'paper':'off',page-1);
        text((page+1)+' / '+Math.ceil(entries.length/size),375,1096,25,ink,'center');
        button('slipPage','下一页',500,1061,200,66,(page+1)*size<entries.length?'paper':'off',page+1);
      }
      back();return true;
    }
    const v=s.stats,z=v.daily||{},p=G.cityProgress(s,city);
    title('旅行手账  /  本机记录','经济与出行');
    const rows=[
      ['钱包 / 累计卖重复件','¥'+s.wallet+' / ¥'+s.sales],
      ['车票 / 续住开销','¥'+(v.ticketSpend||0)+' / ¥'+(v.lodgingSpend||0)],
      ['旅居费用 / 已完成','¥'+(v.residenceSpend||0)+' / '+(v.residences||0)+' 趟'],
      ['旅行停薪',remaining(v.tripPausedMs||0)],['旅居停薪',remaining(v.residencePausedMs||0)],
      [cityName+'积分 / 手打三星',p.score+' 分 / '+p.perfect+' 站'],
      ['总结 / 纪念品 / 金戳',[v.summaries||0,v.souvenirs||0,v.goldStamps||0].join(' / ')],
      ['市集购入 / 花费',(z.marketCount||0)+' 件 / ¥'+(z.marketSpent||0)],
      ['特快完成 / 旅费',(z.expressWins||0)+' 班 / ¥'+(z.expressEarned||0)],
      ['津贴点击 / 看完 / 金额',(z.adClicks?.overtime||0)+' / '+(z.adFinishes?.overtime||0)+' / ¥'+(z.overtimeEarned||0)],
      ['延时点击 / 看完',(z.adClicks?.extension||0)+' / '+(z.adFinishes?.extension||0)]
    ];
    rows.forEach(([key,value],i)=>{
      const y=282+i*75;text(key,48,y,24);text(value,700,y,25,green,'right',true,350);line(48,y+35,700,y+35,'#d5c8ac',1);
    });
    back('返回试玩记录');return true;
  }
  function action(s,id,arg,ui,now){
    switch(id){
      case 'cityJournal':
        s.journalOrigin=s.scene;s.scene='cityJournal';return true;
      case 'journalHome':
        if(G.home(s)){s.journalOrigin='home';s.scene='residenceOffer';}return true;
      case 'residenceOffer':case 'viewResidence':
        s.scene=id==='residenceOffer'?id:'residence';return true;
      case 'buyResidence':
        G.startResidence(s,destination(s),now);return true;
      case 'economyRecord':s.scene='economyRecord';return true;
      case 'residenceSlip':s.residenceSlipOrigin=s.scene;s.scene='residenceReceipt';return true;
      case 'showInventory':
        s.inventoryOrigin=s.scene;s.inventorySource=arg;ui.slipPage=0;s.scene='inventorySlip';return true;
      case 'slipPage':ui.slipPage=arg;return true;
      case 'journalBack':
        if(s.scene==='inventorySlip')s.scene=s.inventoryOrigin||'home';
        else if(s.scene==='residenceReceipt'){s.scene=s.residenceSlipOrigin||'home';delete s.residenceSlipOrigin;}
        else if(s.scene==='economyRecord')s.scene='record';
        else if(s.scene==='residenceOffer')s.scene='cityJournal';
        else if(s.scene==='cityJournal')s.scene=s.journalOrigin||(s.trip?'city':'ticket');
        else s.scene='home';
        return true;
      default:return false;
    }
  }
  return {destination,draw,action};
});
