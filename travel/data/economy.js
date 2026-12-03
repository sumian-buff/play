(function(root, make) {
  if (typeof module === 'object') module.exports=make(require('./cities'));
  else root.TravelMoney=make(root.TravelData);
})(this, function(C){
  'use strict';
  const tiers=[
    {ticket:0, factor:1, lodgingRatio:0, residenceHours:0},
    {ticket:400, factor:1, lodgingRatio:0.72, residenceHours:24},
    {ticket:4200, factor:3, lodgingRatio:0.65, residenceHours:36},
    {ticket:20000, factor:10, lodgingRatio:0.65, residenceHours:48},
    // 第四档预留：文档只定票房和旅居，零花/售卖沿用第三档系数。
    {ticket:90000, factor:10, lodgingRatio:0.65, residenceHours:60}
  ];
  function kinds(groups){
    return Object.fromEntries(Object.entries(groups).flatMap(([kind,ids])=>ids.map(id=>[id,kind])));
  }
  // order 是该档永久编号，登记顺序、游玩先后和摆放位置都不影响收录比例。
  const cities={
    qingwan:{name:'晴湾',tier:0,order:1,coefficient:1,kinds:kinds({
      ordinary:['ice','soda','fish','apple','sock','clock','durian','milk'],fine:['cat','console']
    })},
    suzhou:{name:'苏州',tier:1,order:1,coefficient:1,requires:'qingwan',
      overrides:{lodging:300},theme:'姑苏晚秋',
      // 红枫在本期固定秋季奖单内。后续返场与其他季节不作为毕业条件。
      kinds:kinds({ordinary:['tea','cake','seeds','noodles','pork','friedfish','shrimp','wine'],
        fine:['fan','umbrella','roe','crab'],node:['pipa'],season:['maple'],
        summary:['suzhou-summary'],souvenir:['suzhou-souvenir']}),
      permanent:['tea','cake','seeds','noodles','pork','friedfish','shrimp','wine','fan','umbrella','roe','crab','pipa','maple'],
      scorePrize:{id:'maple',levels:['s1','s2','s3'],threshold:'maple'},
      summary:'suzhou-summary',souvenir:'suzhou-souvenir',
      displays:{'suzhou-summary':{name:'苏州游览总结',surface:'wall',rank:21},
        'suzhou-souvenir':{name:'姑苏水巷 · 城市纪念收藏品',surface:'shelf',rank:25}}
    }
  };
  for(const city of Object.values(cities))for(const [id,item] of Object.entries(city.displays||{})){
    C.items[id]={id,shape:[[0,0]],...item};
  }
  const saleCap=3, fullRateCities=3, marginalPercent=35, rebatePercent=75;
  function spec(city){return typeof city==='string'?cities[city]:city;}
  // 票、房、旅居：四舍五入到百元；市集先将票价 40% 取到整数元，再翻倍。
  // 苏州房费显式定为 300；成都/京都样本按公式分别算 18,900 / 90,000，无口头特例。
  const roundHundred=n=>Math.round(n/100)*100;
  function cityPrices(city){
    const c=spec(city),tier=tiers[c.tier],o=c.overrides||{};
    const ticket=o.ticket??roundHundred(tier.ticket*(c.coefficient??1));
    const bag=Math.round(ticket*0.4);
    return {tier:c.tier,ticket,lodging:o.lodging??roundHundred(ticket*tier.lodgingRatio),
      residence:o.residence??roundHundred(ticket*4.5),residenceHours:o.residenceHours??tier.residenceHours,
      market:o.market??bag*2,saleBudget:Math.floor(ticket*rebatePercent/100)};
  }
  function collectionBonus(city,counts){
    const c=spec(city),v=key=>counts[key]||0;
    const multiplier=c.tier===0?0.5:3**(c.tier-1);
    // 三个节点按累计件数分摊整组 26；第三档三节点为234，当季每件108。
    const nodeTotal=Math.round(26*multiplier*Math.min(3,v('node'))/3);
    const full=(2*Math.min(8,v('ordinary'))+4*Math.min(4,v('fine'))+18*Math.min(1,v('summary'))+
      34*Math.min(1,v('souvenir'))+12*Math.min(4,v('season')))*multiplier+nodeTotal;
    return Math.floor(full*((c.order||1)<=fullRateCities?100:marginalPercent)/100);
  }
  function unlocked(s,id){
    const c=cities[id];
    if(!c)return false;
    if(!c.requires)return true;
    if(c.requires==='qingwan')return s.graduated!=null;
    return !!s.cityAwards?.[c.requires]?.summary;
  }
  function highestTier(s){
    return Math.max(0,...Object.keys(cities).filter(id=>unlocked(s,id)).map(id=>cities[id].tier));
  }
  function itemKind(city,id){return spec(city)?.kinds?.[id]||'ordinary';}
  function itemCity(id){
    return Object.keys(cities).find(city=>Object.hasOwn(cities[city].kinds,id))||
      C.levels.find(l=>l.pieces.some(p=>p.type===id))?.city;
  }
  function collectionPay(s){
    const grouped={};
    for(const [id,n] of Object.entries(s.collection)){
      if(!(n>0))continue;
      const city=itemCity(id);
      if(!city)continue;
      const g=grouped[city]||(grouped[city]={}),kind=itemKind(city,id);
      g[kind]=(g[kind]||0)+1;
    }
    return Object.entries(grouped).reduce((total,[city,counts])=>total+collectionBonus(city,counts),0);
  }
  // 一期存档升级时，只用旧时薪兑现上次离开至首次重开的离线段。
  function legacyHourly(s){
    return Object.keys(s.collection).reduce((rate,id)=>rate+(id==='maple'?12:itemCity(id)==='qingwan'?1:2),50);
  }
  function saleValue(city,kind,hot=false){
    const unit=kind==='ordinary'?60:kind==='fine'?120:0;
    return Math.floor(unit*tiers[spec(city).tier].factor*(hot?1.5:1));
  }
  function hotItems(city,now){
    const c=spec(city),date=new Date(now);
    const ids=Object.keys(c.kinds).filter(id=>['ordinary','fine'].includes(c.kinds[id])).sort();
    if(ids.length<=2)return ids;
    // 使用本地年月日的序号，两种热收都来自当城可出售列表。
    const day=Math.floor(Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000);
    const start=((day%ids.length)+ids.length)%ids.length;
    return [ids[start],ids[(start+Math.ceil(ids.length/2))%ids.length]];
  }
  function saleQuote(city,id,now){return saleValue(city,itemKind(city,id),hotItems(city,now).includes(id));}
  return {cities,tiers,cityPrices,collectionBonus,collectionPay,legacyHourly,unlocked,highestTier,itemKind,itemCity,saleQuote,saleValue,hotItems,
    fullRateCities,marginalPercent,baseHourly:50,offlineHours:8,graduation:400,
    dayMs:600000,reminderMs:60000,adMs:300000,adsPerDay:1,adsPerTrip:2,saleCap,legacySalePrice:20,
    // 一期调用方使用的苏州票、房兼容入口。
    ticket:cityPrices('suzhou').ticket,lodging:cityPrices('suzhou').lodging,
    mapleRatio:0.65,starRatios:[0.25,0.55,0.85],capacity:{wall:3,shelf:5}
  };
});
